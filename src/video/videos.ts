// Os pedidos de vídeo, na ordem pedida, em dados/videos.json. Cada um é uma
// versão: o MP4 dele fica em videos/<id>.mp4.
import { join } from "node:path";
import { gravarLista, lerLista } from "../arquivo/json.js";

export type EstadoDoVideo = "na fila" | "gerando" | "pronto" | "falhou";

// O título, o texto e a fonte com que o MP4 foi gerado.
export interface Conteudo {
  titulo: string;
  texto: string;
  fonte?: string;
}

// Cada vez que o vídeo foi mandado ao YouTube.
export interface Envio {
  estado: "enviando" | "enviado" | "falhou";
  youtubeId?: string;
  motivo?: string;
  // Falhou porque o Google recusou a autorização.
  reconectar?: boolean;
}

export interface Video {
  id: string;
  roteiro: string;
  voz: string;
  pedidoEm: string;
  estado: EstadoDoVideo;
  motivo?: string;
  conteudo?: Conteudo;
  // O canal com que foi gerado; é para ele que o vídeo é enviado.
  canal?: string;
  envios?: Envio[];
}

export class ErroDeVideo extends Error {}

export function abrirVideos(pasta = "dados") {
  const caminho = join(pasta, "videos.json");
  const listar = () => lerLista<Video>(caminho, "videos");
  const gravar = (videos: Video[]) => gravarLista(caminho, "videos", videos);
  const sem = (id: string) => listar().filter((v) => v.id !== id);

  return {
    listar,
    buscar(id: string): Video {
      const video = listar().find((v) => v.id === id);
      if (!video) throw new ErroDeVideo(`vídeo ${id} não encontrado`);
      return video;
    },
    // Entra (ou volta) para o fim da fila.
    enfileirar: (video: Video) => gravar([...sem(video.id), video]),
    atualizar: (video: Video) => gravar(listar().map((v) => (v.id === video.id ? video : v))),
    retirar: (id: string) => gravar(sem(id)),
  };
}
