import { AutorizacaoRecusada, ErroDoYouTube } from "../youtube/erros.js";
import { paraOYouTube } from "../youtube/conteudo.js";
import { jaEnviado, type YouTube } from "../youtube/youtube.js";
import { ErroDeVideo } from "../video/videos.js";
import { PaginaConfirmarEnvio, PaginaYouTube } from "./paginasDoYouTube.js";
import { pagina, redirecionar, type Resposta } from "./respostas.js";

export interface PedidoDoYouTube {
  youtube: YouTube;
  campos: URLSearchParams;
  consulta: URLSearchParams;
  // O endereço da própria tela, para onde o Google devolve a pessoa.
  origem: string;
}

function canal({ youtube }: PedidoDoYouTube, erro?: string, autorizar?: string): Resposta {
  const props = { conectado: youtube.conectado(), autorizar, erro };
  return pagina(PaginaYouTube, props, erro ? 409 : 200);
}

// Sem autorização, a pessoa vai conectar; as outras recusas viram mensagem.
function recusar(pedido: PedidoDoYouTube, erro: unknown): Resposta {
  if (erro instanceof AutorizacaoRecusada) return redirecionar("/youtube");
  if (!(erro instanceof ErroDoYouTube || erro instanceof ErroDeVideo)) throw erro;
  return canal(pedido, erro.message);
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
  if (!pedido.youtube.conectado()) return redirecionar("/youtube");
  const props = {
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
  "GET /youtube": (pedido) => canal(pedido),
  "GET /youtube/retorno": retorno,
  // Mostra um link em vez de redirecionar: a política da tela (form-action)
  // não deixa um formulário levar a outro site.
  "POST /youtube/conectar": (pedido) =>
    tentar(pedido, () => {
      const autorizar = pedido.youtube.conectar(`${pedido.origem}/youtube/retorno`);
      return canal(pedido, undefined, autorizar);
    }),
  "POST /youtube/desconectar": ({ youtube }) => {
    youtube.desconectar();
    return redirecionar("/youtube");
  },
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
