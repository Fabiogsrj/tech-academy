import type { Narracao, Trecho } from "../../narracao/narrar.js";
import { codigosDe, semCrases } from "../../roteiro/codigo.js";
import { ilustrar, type Ilustracao } from "./ilustracao.js";
import { ajustarCodigos, ajustarTexto, AREAS, type Ajuste } from "./layout.js";

export * from "./formato.js";
import { QUADROS_POR_SEGUNDO } from "./formato.js";

export const SEGUNDOS_DE_TITULO = 2;

// Algo na tela do quadro "de" até antes do quadro "ate".
export interface Momento extends Ajuste {
  de: number;
  ate: number;
  // Digitado no ritmo da fala, completo no quadro anterior a este.
  digitadoAte?: number;
}

export interface AudioDoPlano {
  origem: string;
  arquivo: string;
  de: number;
}

// "type" e não "interface": o Remotion exige props compatíveis com Record.
export type Plano = {
  quadros: number;
  titulo: Momento;
  codigos: Momento[];
  ilustracoes: Ilustracao[];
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
    ilustracoes: trechos.flatMap(ilustracaoDoTrecho),
    legendas: trechos.flatMap((trecho) => legendasDoTrecho(trecho, duracao, quadros)),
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

// Frase com código mostra só o código.
function ilustracaoDoTrecho({ frase, inicio, duracao }: Trecho): Ilustracao[] {
  if (codigosDe(frase).length > 0) return [];
  return [ilustrar(semCrases(frase), quadro(inicio), quadro(inicio + duracao))];
}

function legendasDoTrecho({ blocos }: Trecho, duracao: number, quadros: number): Momento[] {
  return blocos.map(({ texto, inicio, fim, fimDaFala = fim }) => ({
    de: quadro(inicio),
    // O que vai até o fim da narração vai até o último quadro do vídeo.
    ate: fim >= duracao ? quadros : quadro(fim),
    digitadoAte: quadro(fimDaFala),
    ...ajustarTexto(texto, AREAS.legenda),
  }));
}
