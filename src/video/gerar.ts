// Um pedido vira um MP4: narra num diretório temporário e anima.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Motor } from "../motor/motor.js";
import { motorDeTecnologia } from "../motor/tecnologia/motor.js";
import { narrar } from "../narracao/narrar.js";
import type { Sintetizar } from "../narracao/piper.js";
import type { Dicionario } from "../narracao/pronuncia.js";
import type { Roteiro } from "../roteiro/roteiro.js";

export interface PedidoDeGeracao {
  roteiro: Roteiro;
  voz: string;
  destino: string;
  dicionario: Dicionario;
  pastaDeVozes: string;
}

export type Gerar = (pedido: PedidoDeGeracao) => Promise<void>;

export function gerador(motor: Motor = motorDeTecnologia(), sintetizar?: Sintetizar): Gerar {
  return async ({ roteiro, destino, ...pedido }) => {
    // Os áudios de cada frase só servem para montar este vídeo.
    const audios = mkdtempSync(join(tmpdir(), "narracao-"));
    try {
      const narracao = await narrar(roteiro, { ...pedido, destino: audios, sintetizar });
      await motor(roteiro, narracao, destino);
    } finally {
      rmSync(audios, { recursive: true, force: true });
    }
  };
}
