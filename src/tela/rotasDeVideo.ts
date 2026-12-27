import { ErroDeDicionario } from "../narracao/dicionario.js";
import { ErroDeRoteiro, type Roteiro } from "../roteiro/roteiro.js";
import { ErroDeVideo, type Video } from "../video/videos.js";
import { arquivoDeVideo } from "./arquivoDeVideo.js";
import { listaDeVideos, nomeDoArquivo, versaoDoVideo } from "./modelosDeVideo.js";
import {
  PaginaApagar,
  PaginaAssistir,
  PaginaPronuncia,
  PaginaVideos,
  PaginaVideosDoRoteiro,
} from "./paginasDeVideo.js";
import { naoEncontrada, pagina, redirecionar, type Resposta } from "./respostas.js";
import type { Pedido } from "./rotas.js";

// Só erros de regra viram mensagem na tela; o resto sobe para o servidor.
function tentar(acao: () => Resposta, recusar: (erro: string) => Resposta): Resposta {
  try {
    return acao();
  } catch (erro) {
    const deRegra = [ErroDeRoteiro, ErroDeVideo, ErroDeDicionario].some((t) => erro instanceof t);
    if (!deRegra) throw erro;
    return recusar((erro as Error).message);
  }
}

export function videosDoRoteiro(
  { roteiros, estudio }: Pedido,
  roteiro: Roteiro,
  erro?: string,
): Resposta {
  const videos = estudio.listar().filter((v) => v.roteiro === roteiro.id);
  const props = {
    ...listaDeVideos(videos, roteiros.listar()),
    roteiro,
    podePedir: roteiro.estado === "aprovado",
    vozes: estudio.vozes(),
    erro,
  };
  return pagina(PaginaVideosDoRoteiro, props, erro ? 409 : 200);
}

export function pedirVideo(pedido: Pedido, roteiro: Roteiro): Resposta {
  return tentar(
    () => {
      pedido.estudio.pedir(roteiro.id, pedido.campos.get("voz") ?? "");
      return redirecionar(`/roteiros/${roteiro.id}/videos`);
    },
    (erro) => videosDoRoteiro(pedido, roteiro, erro),
  );
}

function todos({ roteiros, estudio }: Pedido, erro?: string): Resposta {
  const lista = listaDeVideos(estudio.listar(), roteiros.listar());
  // Esta página de erro responde a um envio; recarregar sozinha buscaria o
  // endereço do envio, que não é uma página.
  const props = { ...lista, atualizarEm: erro ? undefined : lista.atualizarEm, erro };
  return pagina(PaginaVideos, props, erro ? 409 : 200);
}

const tituloDe = ({ roteiros }: Pedido, video: Video) => roteiros.buscar(video.roteiro).titulo;

const versao = (pedido: Pedido, video: Video) => ({
  versao: versaoDoVideo(video, tituloDe(pedido, video)),
});

// O MP4 só existe para quem está pronto: o de uma falha pode estar pela metade.
function arquivo({ estudio, intervalo }: Pedido, { id, estado }: Video): Resposta | undefined {
  return estado === "pronto" ? arquivoDeVideo(estudio.caminhoDe(id), intervalo) : undefined;
}

function baixar(pedido: Pedido, video: Video): Resposta {
  const resposta = arquivo({ ...pedido, intervalo: undefined }, video);
  if (!resposta) return naoEncontrada();
  const nome = nomeDoArquivo(tituloDe(pedido, video), video.id);
  const cabecalhos = { "content-disposition": `attachment; filename="${nome}"` };
  return { ...resposta, cabecalhos };
}

function mudarVideo(pedido: Pedido, acao: () => void, roteiro: string): Resposta {
  return tentar(
    () => {
      acao();
      return redirecionar(`/roteiros/${roteiro}/videos`);
    },
    (erro) => todos(pedido, erro),
  );
}

// Chave: método e o que vem depois de /videos/<id>.
const DE_UM_VIDEO: Partial<Record<string, (pedido: Pedido, video: Video) => Resposta>> = {
  "GET ": (pedido, video) =>
    video.estado === "pronto"
      ? pagina(PaginaAssistir, versao(pedido, video))
      : naoEncontrada(),
  "GET /arquivo": (pedido, video) => arquivo(pedido, video) ?? naoEncontrada(),
  "GET /baixar": baixar,
  "GET /apagar": (pedido, video) => pagina(PaginaApagar, versao(pedido, video)),
  "POST /apagar": (pedido, { id, roteiro }) =>
    mudarVideo(pedido, () => pedido.estudio.apagar(id), roteiro),
  "POST /tentar": (pedido, { id, roteiro }) =>
    mudarVideo(pedido, () => pedido.estudio.tentarDeNovo(id), roteiro),
};

function pronuncia({ estudio }: Pedido, erro?: string): Resposta {
  const props = { entradas: estudio.dicionario.listar(), erro };
  return pagina(PaginaPronuncia, props, erro ? 422 : 200);
}

function mudarDicionario(pedido: Pedido, acao: () => void): Resposta {
  return tentar(
    () => {
      acao();
      return redirecionar("/pronuncia");
    },
    (erro) => pronuncia(pedido, erro),
  );
}

const GERAIS: Partial<Record<string, (pedido: Pedido) => Resposta>> = {
  "GET /videos": (pedido) => todos(pedido),
  "GET /pronuncia": (pedido) => pronuncia(pedido),
  "POST /pronuncia": (pedido) => {
    const campo = (nome: string) => pedido.campos.get(nome) ?? "";
    return mudarDicionario(pedido, () =>
      pedido.estudio.dicionario.cadastrar(campo("escrito"), campo("falar")),
    );
  },
  "POST /pronuncia/remover": (pedido) =>
    mudarDicionario(pedido, () =>
      pedido.estudio.dicionario.remover(pedido.campos.get("escrito") ?? ""),
    ),
};

// Devolve undefined quando o caminho não é de vídeo nem de pronúncia.
export function responderVideo(
  pedido: Pedido,
  metodo: string,
  caminho: string,
): Resposta | undefined {
  const geral = GERAIS[`${metodo} ${caminho}`];
  if (geral) return geral(pedido);

  const partes = /^\/videos\/([^/]+)(\/[a-z]+)?$/.exec(caminho);
  if (!partes) return undefined;
  const [, id, resto = ""] = partes;
  const rota = DE_UM_VIDEO[`${metodo} ${resto}`];
  const video = pedido.estudio.listar().find((v) => v.id === id);
  return rota && video ? rota(pedido, video) : undefined;
}
