import { extname } from "node:path";
import type { Narracao, Trecho } from "../../narracao/narrar.js";
import { codigosDe, semCrases } from "../../roteiro/codigo.js";
import { ilustrar, type Ilustracao } from "./ilustracao.js";
import { ajustarCodigos, ajustarTexto, AREAS, type Ajuste } from "./layout.js";

export * from "./formato.js";
import { QUADROS_POR_SEGUNDO } from "./formato.js";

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

// A tela final: a partir do quadro "de", até o fim do vídeo.
export interface LogoDoPlano {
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
  logo?: LogoDoPlano;
};

const SEGUNDOS_DA_LOGO = 2;

const quadro = (segundos: number) => Math.round(segundos * QUADROS_POR_SEGUNDO);

// Para cima, para não cortar o áudio; a folga absorve o erro de ponto flutuante.
const totalDeQuadros = (segundos: number) =>
  Math.ceil(segundos * QUADROS_POR_SEGUNDO - 1e-6);

export function planejar(
  titulo: string,
  { duracao, trechos }: Narracao,
  logo?: string,
): Plano {
  // Os quadros da narração; a tela da logo vem depois deles.
  const quadros = totalDeQuadros(duracao);
  // Legenda, código e bloco visual são só do texto, nunca do título.
  const doTexto = trechos.filter((trecho) => !trecho.titulo);
  return {
    ...comTelaFinal(quadros, logo),
    titulo: {
      de: 0,
      ate: fimDoTitulo(trechos),
      ...ajustarTexto(semCrases(titulo), AREAS.titulo),
    },
    codigos: doTexto.flatMap(codigosDoTrecho),
    ilustracoes: doTexto.flatMap(ilustracaoDoTrecho),
    legendas: doTexto.flatMap((trecho) => legendasDoTrecho(trecho, duracao, quadros)),
    audios: trechos.map((trecho, indice) => ({
      origem: trecho.audio,
      arquivo: `frase-${indice + 1}.wav`,
      de: quadro(trecho.inicio),
    })),
  };
}

function comTelaFinal(narracao: number, logo?: string): Pick<Plano, "quadros" | "logo"> {
  if (!logo) return { quadros: narracao };
  return {
    quadros: narracao + SEGUNDOS_DA_LOGO * QUADROS_POR_SEGUNDO,
    logo: { origem: logo, arquivo: `logo${extname(logo)}`, de: narracao },
  };
}

// O título fica na tela pelo áudio dele inteiro, com o silêncio das pontas.
function fimDoTitulo(trechos: Trecho[]): number {
  const falado = trechos.find((trecho) => trecho.titulo);
  return falado ? quadro(falado.inicio + falado.duracao) : 0;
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
