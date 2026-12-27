// Os pedidos de vídeo, na ordem pedida, em dados/videos.json. Cada um é uma
// versão: o MP4 dele fica em videos/<id>.mp4.
import { join } from "node:path";
import { gravarLista, lerLista } from "../arquivo/json.js";

export type EstadoDoVideo = "na fila" | "gerando" | "pronto" | "falhou";

export interface Video {
  id: string;
  roteiro: string;
  voz: string;
  pedidoEm: string;
  estado: EstadoDoVideo;
  motivo?: string;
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
