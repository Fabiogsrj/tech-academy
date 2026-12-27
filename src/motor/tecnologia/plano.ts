import type { Narracao, Trecho } from "../../narracao/narrar.js";
import { codigosDe } from "../../roteiro/codigo.js";
import { ajustarCodigos, ajustarTexto, AREAS, type Ajuste } from "./layout.js";

export const LARGURA = 1080;
export const ALTURA = 1920;
export const QUADROS_POR_SEGUNDO = 30;
export const SEGUNDOS_DE_TITULO = 2;

// Algo na tela do quadro "de" até antes do quadro "ate".
export interface Momento extends Ajuste {
  de: number;
  ate: number;
}

export interface AudioDoPlano {
  origem: string;
  arquivo: string;
  de: number;
}

export const PLANO_VAZIO: Plano = {
  quadros: 1,
  titulo: { de: 0, ate: 0, tamanho: 1, blocos: [] },
  codigos: [],
  legendas: [],
  audios: [],
};

// "type" e não "interface": o Remotion exige props compatíveis com Record.
export type Plano = {
  quadros: number;
  titulo: Momento;
  codigos: Momento[];
  legendas: Momento[];
  audios: AudioDoPlano[];
};

const quadro = (segundos: number) => Math.round(segundos * QUADROS_POR_SEGUNDO);

// Para cima, para não cortar o áudio; a folga absorve o erro de ponto flutuante.
const totalDeQuadros = (segundos: number) =>
  Math.ceil(segundos * QUADROS_POR_SEGUNDO - 1e-6);

export function planejar(titulo: string, { duracao, trechos }: Narracao): Plano {
  const quadros = totalDeQuadros(duracao);
  return {
    quadros,
    titulo: {
      de: 0,
      ate: Math.min(quadro(SEGUNDOS_DE_TITULO), quadros),
      ...ajustarTexto(titulo, AREAS.titulo),
    },
    codigos: trechos.flatMap(codigosDoTrecho),
    legendas: trechos.flatMap(legendasDoTrecho),
    audios: trechos.map((trecho, indice) => ({
      origem: trecho.audio,
      arquivo: `frase-${indice + 1}.wav`,
      de: quadro(trecho.inicio),
    })),
  };
}

function codigosDoTrecho({ frase, inicio, duracao }: Trecho): Momento[] {
  const codigos = codigosDe(frase);
  if (codigos.length === 0) return [];
  return [{ de: quadro(inicio), ate: quadro(inicio + duracao), ...ajustarCodigos(codigos) }];
}

function legendasDoTrecho({ blocos }: Trecho): Momento[] {
  return blocos.map(({ texto, inicio, fim }) => ({
    de: quadro(inicio),
    ate: quadro(fim),
    ...ajustarTexto(texto, AREAS.legenda),
  }));
}
