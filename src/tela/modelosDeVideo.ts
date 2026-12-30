// O que as páginas de vídeo mostram.
import { canalDe, type Roteiro } from "../roteiro/roteiro.js";
import type { Envio, Video } from "../video/videos.js";

// Intervalo para a tela acompanhar a fila sem a pessoa recarregar.
const SEGUNDOS_ENTRE_ATUALIZACOES = 5;

export interface Versao {
  id: string;
  roteiro: string;
  titulo: string;
  voz: string;
  data: string;
  estado: string;
  motivo?: string;
  pronto: boolean;
  falhou: boolean;
  apagavel: boolean;
  youtube?: Envio;
  // Onde conectar o canal do vídeo.
  conexao: string;
  // Um link por cópia já enviada.
  noStudio: string[];
}

export function versaoDoVideo(video: Video, titulo: string): Versao {
  const { id, roteiro, voz, estado, motivo, pedidoEm } = video;
  const pronto = estado === "pronto";
  const falhou = estado === "falhou";
  const envios = video.envios ?? [];
  const youtube = envios.at(-1);
  return {
    id,
    roteiro,
    titulo,
    voz,
    estado,
    motivo,
    pronto,
    falhou,
    apagavel: (pronto || falhou) && youtube?.estado !== "enviando",
    youtube,
    conexao: `/youtube?canal=${canalDe(video)}`,
    noStudio: envios
      .filter((e) => e.estado === "enviado")
      .map((e) => `https://studio.youtube.com/video/${encodeURIComponent(e.youtubeId!)}/edit`),
    data: new Date(pedidoEm).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "medium" }),
  };
}

export function listaDeVideos(videos: Video[], roteiros: Roteiro[]) {
  const titulos = new Map(roteiros.map((r) => [r.id, r.titulo]));
  const andando = videos.some(
    (v) =>
      v.estado === "na fila" ||
      v.estado === "gerando" ||
      v.envios?.some((e) => e.estado === "enviando"),
  );
  return {
    versoes: videos.map((v) => versaoDoVideo(v, titulos.get(v.roteiro) ?? v.roteiro)),
    atualizarEm: andando ? SEGUNDOS_ENTRE_ATUALIZACOES : undefined,
  };
}

// Nome do arquivo baixado: o título sem acentos, mais o começo do id, para duas
// versões não terem o mesmo nome.
export function nomeDoArquivo(titulo: string, id: string): string {
  const base = titulo
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .join("-");
  return `${base || "video"}-${id.slice(0, 8)}.mp4`;
}
