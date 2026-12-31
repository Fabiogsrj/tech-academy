// Pedir, gerar em fila (um por vez), tentar de novo e apagar vídeos.
import { randomUUID } from "node:crypto";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { abrirCanais } from "../canal/canais.js";
import { abrirLogos } from "../canal/logos.js";
import { abrirDicionario } from "../narracao/dicionario.js";
import { listarVozes } from "../narracao/vozes.js";
import { canalDe } from "../roteiro/roteiro.js";
import type { Roteiros } from "../roteiro/roteiros.js";
import type { Gerar } from "./gerar.js";
import { abrirVideos, ErroDeVideo, type Video } from "./videos.js";

export type { Gerar };

export const REINICIADO = "o sistema foi reiniciado durante a geração";

export interface Opcoes {
  roteiros: Roteiros;
  gerar: Gerar;
  pasta?: string;
  pastaDeVideos?: string;
  pastaDeVozes?: string;
  agora?: () => Date;
  avisar?: (erro: unknown) => void;
}

export type Estudio = ReturnType<typeof criarEstudio>;

export function criarEstudio(opcoes: Opcoes) {
  const { roteiros, gerar, pasta = "dados", pastaDeVideos = "videos" } = opcoes;
  const { pastaDeVozes = "vozes", agora = () => new Date(), avisar = console.error } = opcoes;
  const videos = abrirVideos(pasta);
  const dicionario = abrirDicionario(pasta);
  const logos = abrirLogos(pasta);
  const canais = abrirCanais(pasta);
  const caminhoDe = (id: string) => join(pastaDeVideos, `${id}.mp4`);
  let trabalho: Promise<void> | undefined;

  function exigirAprovado(id: string): void {
    if (roteiros.buscar(id).estado !== "aprovado") {
      throw new ErroDeVideo("só dá para pedir vídeo de um roteiro aprovado");
    }
  }

  // O roteiro e o dicionário são lidos na hora de gerar, não na do pedido.
  async function produzir(video: Video): Promise<void> {
    videos.atualizar({ ...video, estado: "gerando" });
    try {
      const roteiro = roteiros.buscar(video.roteiro);
      const { titulo, texto, fonte } = roteiro;
      const canal = canalDe(roteiro);
      await gerar({
        roteiro,
        voz: video.voz,
        destino: caminhoDe(video.id),
        dicionario: dicionario.ler(),
        pastaDeVozes,
        logo: logos.de(canal),
        visual: canais.visual(canal),
      });
      const conteudo = { titulo, texto, fonte };
      videos.atualizar({ ...video, estado: "pronto", conteudo, canal });
    } catch (erro) {
      const motivo = erro instanceof Error ? erro.message : String(erro);
      videos.atualizar({ ...video, estado: "falhou", motivo });
    }
  }

  const proximo = () => videos.listar().find((v) => v.estado === "na fila");

  async function esvaziarFila(): Promise<void> {
    for (let video = proximo(); video; video = proximo()) await produzir(video);
  }

  // Só há um trabalho por vez: quem já está andando pega os pedidos novos.
  function andar(): void {
    trabalho ??= esvaziarFila()
      .catch(avisar)
      .finally(() => (trabalho = undefined));
  }

  function enfileirar(video: Video): Video {
    videos.enfileirar(video);
    andar();
    return video;
  }

  return {
    pasta,
    dicionario,
    caminhoDe,
    listar: videos.listar,
    buscar: videos.buscar,
    vozes: () => listarVozes(pastaDeVozes),
    // Resolve quando não há nada sendo gerado.
    parado: async (): Promise<void> => trabalho,
    pedir(roteiro: string, voz: string): Video {
      exigirAprovado(roteiro);
      if (!listarVozes(pastaDeVozes).includes(voz)) {
        throw new ErroDeVideo(`a voz "${voz}" não está instalada`);
      }
      const pedidoEm = agora().toISOString();
      return enfileirar({ id: randomUUID(), roteiro, voz, pedidoEm, estado: "na fila" });
    },
    tentarDeNovo(id: string): Video {
      const { motivo: _, ...video } = videos.buscar(id);
      if (video.estado !== "falhou") {
        throw new ErroDeVideo("só um vídeo que falhou pode ser tentado de novo");
      }
      exigirAprovado(video.roteiro);
      return enfileirar({ ...video, estado: "na fila" });
    },
    apagar(id: string): void {
      const { estado, envios } = videos.buscar(id);
      if (envios?.some((e) => e.estado === "enviando")) {
        throw new ErroDeVideo("não dá para apagar um vídeo sendo enviado ao YouTube");
      }
      if (estado === "na fila" || estado === "gerando") {
        throw new ErroDeVideo("não dá para apagar um vídeo na fila ou sendo gerado");
      }
      // O arquivo primeiro: se falhar, a versão continua listada.
      rmSync(caminhoDe(id), { force: true });
      videos.retirar(id);
    },
    // Chamado uma vez, quando o sistema sobe.
    retomar(): void {
      for (const video of videos.listar().filter((v) => v.estado === "gerando")) {
        videos.atualizar({ ...video, estado: "falhou", motivo: REINICIADO });
      }
      andar();
    },
  };
}
