import { readFileSync } from "node:fs";

export interface Audio {
  bytes: number;
  bytesPorSegundo: number;
}

// Lê só o necessário do cabeçalho WAV para saber quanto tempo o áudio dura.
export function lerAudio(caminho: string): Audio {
  const arquivo = readFileSync(caminho);
  const tipo = (inicio: number) => arquivo.toString("latin1", inicio, inicio + 4);
  let bytesPorSegundo = 0;
  if (tipo(0) === "RIFF" && tipo(8) === "WAVE") {
    let posicao = 12;
    while (posicao + 8 <= arquivo.length) {
      const tamanho = arquivo.readUInt32LE(posicao + 4);
      if (tipo(posicao) === "fmt ") bytesPorSegundo = arquivo.readUInt32LE(posicao + 16);
      if (tipo(posicao) === "data" && bytesPorSegundo > 0) {
        return { bytes: tamanho, bytesPorSegundo };
      }
      // Blocos de tamanho ímpar têm um byte de preenchimento.
      posicao += 8 + tamanho + (tamanho % 2);
    }
  }
  throw new Error(`WAV inválido: ${caminho}`);
}
