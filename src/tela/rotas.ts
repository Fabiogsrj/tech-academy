import type { Canais } from "../canal/canais.js";
import type { Logos } from "../canal/logos.js";
import { canalDe, ErroDeRoteiro, type DadosRoteiro, type Roteiro } from "../roteiro/roteiro.js";
import type { Roteiros } from "../roteiro/roteiros.js";
import type { Estudio } from "../video/estudio.js";
import { cartaoDoRoteiro } from "./cartoes.js";
import { contagem } from "./contagem.js";
import {
  aprovarRevisado,
  dadosDoFormulario,
  filtroDaLista,
  listaDeRoteiros,
  opcoesDeCanal,
  revisaoDe,
  rotuloDoCanal,
  type RoteiroListado,
} from "./modelos.js";
import {
  PaginaArquivado,
  PaginaArquivados,
  PaginaFormulario,
  PaginaInicial,
  PaginaRevisao,
} from "./paginas.js";
import { naoEncontrada, pagina, redirecionar, type Resposta } from "./respostas.js";
import { responderTenants } from "./rotasDeTenants.js";
import { pedirVideo, responderVideo, videosDoRoteiro } from "./rotasDeVideo.js";

export interface Pedido {
  roteiros: Roteiros;
  estudio: Estudio;
  canais: Canais;
  logos: Logos;
  consulta: URLSearchParams;
  campos: URLSearchParams;
  intervalo?: string;
  // O arquivo enviado no formulário da logo.
  logo?: Buffer;
}

// Só erros de regra viram mensagem na tela; o resto (disco, arquivo corrompido)
// sobe para o servidor.
function tentar(acao: () => Resposta, recusar: (erro: string) => Resposta): Resposta {
  try {
    return acao();
  } catch (erro) {
    if (!(erro instanceof ErroDeRoteiro)) throw erro;
    return recusar(erro.message);
  }
}

// Os cartões, com o filtro do endereço, e as opções do filtro.
function listados({ roteiros, canais, estudio, consulta }: Pedido) {
  const escolhido = { tenant: consulta.get("tenant") ?? "", canal: consulta.get("canal") ?? "" };
  const todos = canais.todos();
  const lista = listaDeRoteiros(roteiros.listar(), todos, escolhido);
  const videos = estudio.listar();
  const cartoes = (deles: RoteiroListado[]) => deles.map((r) => cartaoDoRoteiro(r, videos));
  return {
    rascunhos: cartoes(lista.rascunhos),
    aprovados: cartoes(lista.aprovados),
    arquivados: cartoes(lista.arquivados),
    filtro: filtroDaLista(canais.listar(), todos, escolhido),
  };
}

function inicial(pedido: Pedido, erro?: string, status?: number): Resposta {
  return pagina(PaginaInicial, { ...listados(pedido), erro }, status);
}

function formulario(
  { canais }: Pedido,
  valores: DadosRoteiro,
  salvo?: Roteiro,
  erro?: string,
): Resposta {
  const props = {
    titulo: salvo ? "Editar roteiro" : "Novo roteiro",
    secao: salvo ? ("/" as const) : ("/roteiros/novo" as const),
    acao: salvo ? `/roteiros/${salvo.id}` : "/roteiros",
    canais: opcoesDeCanal(canais.todos()),
    valores,
    contagem: contagem(valores.texto),
    salvo,
    erro,
  };
  return pagina(PaginaFormulario, props, erro ? 422 : 200);
}

function salvar(pedido: Pedido, salvo?: Roteiro): Resposta {
  const dados = dadosDoFormulario(pedido.campos);
  return tentar(
    () => {
      const { id } = salvo
        ? pedido.roteiros.editar(salvo.id, dados)
        : pedido.roteiros.criar(dados);
      return redirecionar(`/roteiros/${id}`);
    },
    (erro) => formulario(pedido, dados, salvo, erro),
  );
}

function revisao({ canais }: Pedido, roteiro: Roteiro, erro?: string): Resposta {
  const canal = rotuloDoCanal(canais.buscar(canalDe(roteiro)));
  return pagina(PaginaRevisao, { ...revisaoDe(roteiro), canal, erro }, erro ? 409 : 200);
}

function aprovar(pedido: Pedido, { id }: Roteiro): Resposta {
  const { roteiros, campos } = pedido;
  return tentar(
    () => {
      aprovarRevisado(roteiros, id, campos.get("versao") ?? "");
      return redirecionar("/");
    },
    (erro) => revisao(pedido, roteiros.buscar(id), erro),
  );
}

function mudarEstado(pedido: Pedido, acao: () => Roteiro, destino: string): Resposta {
  return tentar(
    () => {
      acao();
      return redirecionar(destino);
    },
    (erro) => inicial(pedido, erro, 409),
  );
}

const GERAIS: Partial<Record<string, (pedido: Pedido) => Resposta>> = {
  "GET /": (pedido) => inicial(pedido),
  "GET /arquivados": (pedido) => pagina(PaginaArquivados, listados(pedido)),
  "GET /roteiros/novo": (pedido) => formulario(pedido, { titulo: "", texto: "" }),
  "POST /roteiros": (pedido) => salvar(pedido),
};

// Chave: método e o que vem depois de /roteiros/<id>.
const DE_UM_ROTEIRO: Partial<Record<string, (pedido: Pedido, roteiro: Roteiro) => Resposta>> = {
  "GET ": (pedido, roteiro) =>
    roteiro.estado === "arquivado"
      ? pagina(PaginaArquivado, { roteiro })
      : formulario(pedido, { ...roteiro, canal: canalDe(roteiro) }, roteiro),
  "POST ": salvar,
  "GET /revisao": (pedido, roteiro) => revisao(pedido, roteiro),
  "POST /aprovar": aprovar,
  "POST /arquivar": (pedido, { id }) =>
    mudarEstado(pedido, () => pedido.roteiros.arquivar(id), "/"),
  "POST /desarquivar": (pedido, { id }) =>
    mudarEstado(pedido, () => pedido.roteiros.desarquivar(id), "/"),
  "GET /videos": (pedido, roteiro) => videosDoRoteiro(pedido, roteiro),
  "POST /videos": pedirVideo,
};

export function responder(pedido: Pedido, metodo: string, caminho: string): Resposta {
  const geral = GERAIS[`${metodo} ${caminho}`];
  if (geral) return geral(pedido);
  const deOutraArea =
    responderVideo(pedido, metodo, caminho) ?? responderTenants(pedido, metodo, caminho);
  if (deOutraArea) return deOutraArea;

  const partes = /^\/roteiros\/([^/]+)(\/[a-z]+)?$/.exec(caminho);
  if (!partes) return naoEncontrada();
  const [, id, resto = ""] = partes;
  const rota = DE_UM_ROTEIRO[`${metodo} ${resto}`];
  const roteiro = pedido.roteiros.listar().find((r) => r.id === id);
  return rota && roteiro ? rota(pedido, roteiro) : naoEncontrada();
}
