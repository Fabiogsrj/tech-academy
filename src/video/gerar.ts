// Um pedido vira um MP4: narra num diretório temporário e anima.
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import type { Visual } from "../canal/visual.js";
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
  // A logo do canal, se ele tiver.
  logo?: string;
  // O tema, as cores e o assunto do canal.
  visual?: Visual;
}

export type Gerar = (pedido: PedidoDeGeracao) => Promise<void>;

export function gerador(motor: Motor = motorDeTecnologia(), sintetizar?: Sintetizar): Gerar {
  return async ({ roteiro, destino, logo, visual, ...pedido }) => {
    // Os áudios de cada frase e a cópia da logo só servem para montar este vídeo.
    const audios = mkdtempSync(join(tmpdir(), "narracao-"));
    try {
      // Copiada antes de narrar: trocar ou remover a logo não afeta este vídeo.
      const copia = logo && join(audios, basename(logo));
      if (copia) copyFileSync(logo, copia);
      const narracao = await narrar(roteiro, { ...pedido, destino: audios, sintetizar });
      await motor(roteiro, narracao, destino, copia, visual);
    } finally {
      rmSync(audios, { recursive: true, force: true });
    }
  };
}
