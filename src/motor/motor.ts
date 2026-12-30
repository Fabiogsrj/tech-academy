import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { Narracao } from "../narracao/narrar.js";
import { ErroDeRoteiro, type Roteiro } from "../roteiro/roteiro.js";

// Todo motor recebe o mesmo e devolve o caminho do MP4: um motor novo não mexe
// em roteiro nem em narração. A logo é o caminho da imagem da tela final.
export type Motor = (
  roteiro: Roteiro,
  narracao: Narracao,
  destino: string,
  logo?: string,
) => Promise<string>;

export type Animar = (
  roteiro: Roteiro,
  narracao: Narracao,
  destino: string,
  logo?: string,
) => Promise<void>;

export function criarMotor(animar: Animar): Motor {
  return async (roteiro, narracao, destino, logo) => {
    if (roteiro.estado !== "aprovado") {
      throw new ErroDeRoteiro("só um roteiro aprovado pode virar vídeo");
    }
    mkdirSync(dirname(destino), { recursive: true });
    await animar(roteiro, narracao, destino, logo);
    return destino;
  };
}
