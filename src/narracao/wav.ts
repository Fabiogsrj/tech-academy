import { readFileSync } from "node:fs";

// Silêncio é o que fica abaixo de 2% do maior valor de uma amostra de 16 bits.
const LIMIAR_DE_SILENCIO = 0.02 * 32768;

export interface Audio {
  bytes: number;
  bytesPorSegundo: number;
  // Do primeiro ao último som, em bytes a partir do começo do áudio.
  fala: { de: number; ate: number };
}

// Lê só o necessário do WAV PCM de 16 bits (o que o Piper grava): quanto tempo o
// áudio dura e onde há som. O arquivo não é alterado.
export function lerAudio(caminho: string): Audio {
  const arquivo = readFileSync(caminho);
  const tipo = (inicio: number) => arquivo.toString("latin1", inicio, inicio + 4);
  let bytesPorSegundo = 0;
  if (tipo(0) === "RIFF" && tipo(8) === "WAVE") {
    let posicao = 12;
    while (posicao + 8 <= arquivo.length) {
      const tamanho = arquivo.readUInt32LE(posicao + 4);
      // Só amostras de 16 bits: com outro tamanho o limiar de silêncio não vale.
      if (tipo(posicao) === "fmt " && arquivo.readUInt16LE(posicao + 22) === 16) {
        bytesPorSegundo = arquivo.readUInt32LE(posicao + 16);
      }
      if (tipo(posicao) === "data" && bytesPorSegundo > 0) {
        const amostras = arquivo.subarray(posicao + 8, posicao + 8 + tamanho);
        return { bytes: tamanho, bytesPorSegundo, fala: trechoFalado(amostras, tamanho) };
      }
      // Blocos de tamanho ímpar têm um byte de preenchimento.
      posicao += 8 + tamanho + (tamanho % 2);
    }
  }
  throw new Error(`WAV inválido: ${caminho}`);
}

// Pausas no meio ficam dentro. Áudio todo em silêncio conta inteiro.
function trechoFalado(amostras: Buffer, tamanho: number): Audio["fala"] {
  let de: number | undefined;
  let ate = tamanho;
  for (let posicao = 0; posicao + 2 <= amostras.length; posicao += 2) {
    if (Math.abs(amostras.readInt16LE(posicao)) >= LIMIAR_DE_SILENCIO) {
      de ??= posicao;
      ate = posicao + 2;
    }
  }
  return { de: de ?? 0, ate };
}
