import { ErroDeRoteiro, type DadosRoteiro, type Roteiro } from "../roteiro/roteiro.js";
import type { Roteiros } from "../roteiro/roteiros.js";
import type { Estudio } from "../video/estudio.js";
import { contagem } from "./contagem.js";
import {
  aprovarRevisado,
  dadosDoFormulario,
  revisaoDe,
  separarPorEstado,
} from "./modelos.js";
import {
  PaginaArquivado,
  PaginaArquivados,
  PaginaFormulario,
  PaginaInicial,
  PaginaRevisao,
} from "./paginas.js";
import { naoEncontrada, pagina, redirecionar, type Resposta } from "./respostas.js";
import { pedirVideo, responderVideo, videosDoRoteiro } from "./rotasDeVideo.js";

export interface Pedido {
  roteiros: Roteiros;
  estudio: Estudio;
  campos: URLSearchParams;
  intervalo?: string;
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

function inicial({ roteiros }: Pedido, erro?: string, status?: number): Resposta {
  return pagina(PaginaInicial, { ...separarPorEstado(roteiros.listar()), erro }, status);
}

function formulario(valores: DadosRoteiro, salvo?: Roteiro, erro?: string): Resposta {
  const props = {
    titulo: salvo ? "Editar roteiro" : "Novo roteiro",
    acao: salvo ? `/roteiros/${salvo.id}` : "/roteiros",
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
    (erro) => formulario(dados, salvo, erro),
  );
}

function revisao(roteiro: Roteiro, erro?: string): Resposta {
  return pagina(PaginaRevisao, { ...revisaoDe(roteiro), erro }, erro ? 409 : 200);
}

function aprovar({ roteiros, campos }: Pedido, { id }: Roteiro): Resposta {
  return tentar(
    () => {
      aprovarRevisado(roteiros, id, campos.get("versao") ?? "");
      return redirecionar("/");
    },
    (erro) => revisao(roteiros.buscar(id), erro),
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
  "GET /arquivados": ({ roteiros }) =>
    pagina(PaginaArquivados, separarPorEstado(roteiros.listar())),
  "GET /roteiros/novo": () => formulario({ titulo: "", texto: "" }),
  "POST /roteiros": (pedido) => salvar(pedido),
};

// Chave: método e o que vem depois de /roteiros/<id>.
const DE_UM_ROTEIRO: Partial<Record<string, (pedido: Pedido, roteiro: Roteiro) => Resposta>> = {
  "GET ": (_, roteiro) =>
    roteiro.estado === "arquivado"
      ? pagina(PaginaArquivado, { roteiro })
      : formulario(roteiro, roteiro),
  "POST ": salvar,
  "GET /revisao": (_, roteiro) => revisao(roteiro),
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
  const deVideo = responderVideo(pedido, metodo, caminho);
  if (deVideo) return deVideo;

  const partes = /^\/roteiros\/([^/]+)(\/[a-z]+)?$/.exec(caminho);
  if (!partes) return naoEncontrada();
  const [, id, resto = ""] = partes;
  const rota = DE_UM_ROTEIRO[`${metodo} ${resto}`];
  const roteiro = pedido.roteiros.listar().find((r) => r.id === id);
  return rota && roteiro ? rota(pedido, roteiro) : naoEncontrada();
}
