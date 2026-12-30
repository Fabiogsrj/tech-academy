import { ErroDeCanal } from "../canal/canais.js";
import { canalDe } from "../roteiro/roteiro.js";
import { AutorizacaoRecusada, ErroDoYouTube } from "../youtube/erros.js";
import { paraOYouTube } from "../youtube/conteudo.js";
import { jaEnviado, type YouTube } from "../youtube/youtube.js";
import { ErroDeVideo } from "../video/videos.js";
import { PaginaConfirmarEnvio, PaginaYouTube } from "./paginasDoYouTube.js";
import { rotuloDoCanal } from "./modelos.js";
import { pagina, redirecionar, type Resposta } from "./respostas.js";

export interface PedidoDoYouTube {
  youtube: YouTube;
  campos: URLSearchParams;
  consulta: URLSearchParams;
  // O endereço da própria tela, para onde o Google devolve a pessoa.
  origem: string;
}

interface Tela {
  erro?: string;
  // O link para o Google e o canal que ele vai conectar.
  autorizar?: { canal: string; link: string };
}

const conexao = (canal?: string) => (canal ? `/youtube?canal=${canal}` : "/youtube");

// O canal pedido no endereço, se ainda não está conectado.
function aviso({ youtube, consulta }: PedidoDoYouTube): string | undefined {
  const pedido = youtube.canais().find((c) => c.id === consulta.get("canal"));
  if (!pedido || pedido.conectado) return undefined;
  return `Conecte o canal ${rotuloDoCanal(pedido)} para enviar o vídeo.`;
}

function conexoes(pedido: PedidoDoYouTube, { erro, autorizar }: Tela = {}): Resposta {
  const canais = pedido.youtube.canais().map((c) => ({
    id: c.id,
    rotulo: rotuloDoCanal(c),
    conectado: c.conectado,
    autorizar: autorizar?.canal === c.id ? autorizar.link : undefined,
  }));
  const props = { canais, aviso: aviso(pedido), erro };
  return pagina(PaginaYouTube, props, erro ? 409 : 200);
}

// Sem autorização, a pessoa vai conectar; as outras recusas viram mensagem.
function recusar(pedido: PedidoDoYouTube, erro: unknown): Resposta {
  if (erro instanceof AutorizacaoRecusada) return redirecionar(conexao(erro.canal));
  const deRegra = [ErroDoYouTube, ErroDeVideo, ErroDeCanal].some((t) => erro instanceof t);
  if (!deRegra) throw erro;
  return conexoes(pedido, { erro: (erro as Error).message });
}

function tentar(pedido: PedidoDoYouTube, acao: () => Resposta): Resposta {
  try {
    return acao();
  } catch (erro) {
    return recusar(pedido, erro);
  }
}

function confirmar(pedido: PedidoDoYouTube, id: string): Resposta {
  const video = pedido.youtube.paraEnviar(id);
  const canal = canalDe(video);
  if (!pedido.youtube.conectado(canal)) return redirecionar(conexao(canal));
  const { tenant, nome } = pedido.youtube.canal(canal);
  const props = {
    tenant,
    canal: nome,
    ...paraOYouTube(video.conteudo!),
    id,
    roteiro: video.roteiro,
    jaEnviado: jaEnviado(video),
  };
  return pagina(PaginaConfirmarEnvio, props);
}

function enviar({ youtube, campos }: PedidoDoYouTube, id: string): Resposta {
  const { roteiro } = youtube.enviar(id, campos.get("copia") === "sim");
  return redirecionar(`/roteiros/${roteiro}/videos`);
}

async function retorno(pedido: PedidoDoYouTube): Promise<Resposta> {
  try {
    await pedido.youtube.concluir(pedido.consulta);
    // Tira o código de autorização da barra de endereço.
    return redirecionar("/youtube");
  } catch (erro) {
    return recusar(pedido, erro);
  }
}

type Rota = (pedido: PedidoDoYouTube) => Resposta | Promise<Resposta>;

const GERAIS: Partial<Record<string, Rota>> = {
  "GET /youtube": (pedido) => conexoes(pedido),
  "GET /youtube/retorno": retorno,
  // Mostra um link em vez de redirecionar: a política da tela (form-action)
  // não deixa um formulário levar a outro site.
  "POST /youtube/conectar": (pedido) =>
    tentar(pedido, () => {
      const canal = pedido.campos.get("canal") ?? "";
      const link = pedido.youtube.conectar(canal, `${pedido.origem}/youtube/retorno`);
      return conexoes(pedido, { autorizar: { canal, link } });
    }),
  "POST /youtube/desconectar": (pedido) =>
    tentar(pedido, () => {
      pedido.youtube.desconectar(pedido.campos.get("canal") ?? "");
      return redirecionar("/youtube");
    }),
};

const DE_UM_VIDEO: Partial<Record<string, typeof confirmar>> = {
  GET: confirmar,
  POST: enviar,
};

// Devolve undefined quando o caminho não é do YouTube.
export function responderYouTube(
  pedido: PedidoDoYouTube,
  metodo: string,
  caminho: string,
): Resposta | Promise<Resposta> | undefined {
  const geral = GERAIS[`${metodo} ${caminho}`];
  if (geral) return geral(pedido);
  const id = /^\/videos\/([^/]+)\/youtube$/.exec(caminho)?.[1];
  const rota = DE_UM_VIDEO[metodo];
  if (!id || !rota) return undefined;
  return tentar(pedido, () => rota(pedido, id));
}
