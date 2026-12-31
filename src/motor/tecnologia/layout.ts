import { TEMAS, type Tema } from "./temas.js";

export interface Area {
  x: number;
  y: number;
  largura: number;
  altura: number;
  tamanhoMaximo: number;
}

// Sobram bordas maiores à direita e embaixo, onde ficam os botões e a descrição
// do YouTube Shorts.
export const AREAS = {
  titulo: { x: 80, y: 220, largura: 820, altura: 320, tamanhoMaximo: 96 },
  codigo: { x: 80, y: 560, largura: 820, altura: 500, tamanhoMaximo: 44 },
  legenda: { x: 80, y: 1100, largura: 820, altura: 260, tamanhoMaximo: 60 },
  // A tela final: no centro do vídeo.
  logo: { x: 140, y: 560, largura: 800, altura: 800, tamanhoMaximo: 0 },
} satisfies Record<string, Area>;

// O bloco visual (ícone em cima, texto embaixo) ocupa o mesmo lugar do código:
// entre o título e a legenda.
export const ICONE_SOZINHO = 360;
export const ICONE_COM_TEXTO = 180;
export const ESPACO_DO_BLOCO = 20;
export const ESPACO_ENTRE_LADOS = 60;
const TEXTO_DO_BLOCO = {
  ...AREAS.codigo,
  altura: AREAS.codigo.altura - ICONE_COM_TEXTO - ESPACO_DO_BLOCO,
};
export const TEXTOS_DO_BLOCO = {
  "lado a lado": {
    ...TEXTO_DO_BLOCO,
    largura: (TEXTO_DO_BLOCO.largura - ESPACO_ENTRE_LADOS) / 2,
    tamanhoMaximo: 72,
  },
  destaque: { ...TEXTO_DO_BLOCO, tamanhoMaximo: 120 },
  lista: { ...TEXTO_DO_BLOCO, tamanhoMaximo: 56 },
  nome: { ...TEXTO_DO_BLOCO, tamanhoMaximo: 80 },
} satisfies Record<string, Area>;

export const ALTURA_DA_LINHA = 1.35;
export const RECUO_DO_CODIGO = 32;

// Numa fonte monoespaçada todo caractere tem a mesma largura (0,602 do tamanho
// na DejaVu Sans Mono).
const LARGURA_DO_CARACTERE = 0.61;
const COLUNAS_DE_CODIGO = 60;
// Abaixo disso é melhor cortar uma palavra enorme do que encolher mais a letra.
const MENOR_LETRA_SEM_CORTE = 40;

export interface Ajuste {
  tamanho: number;
  blocos: string[][];
}

// Como se mede uma linha numa fonte: a largura de cada caractere e quanto cabe
// numa largura em pixels com a letra de um tamanho, na mesma unidade.
export interface Letra {
  larguraDe: (caractere: string) => number;
  limite: (largura: number, tamanho: number) => number;
}

const colunasEm = (largura: number, tamanho: number) =>
  Math.floor(largura / (tamanho * LARGURA_DO_CARACTERE));

// Conta em colunas: todo caractere vale 1.
export const MONOESPACADA: Letra = { larguraDe: () => 1, limite: colunasEm };

// Nas DejaVu com e sem serifa, em frações do tamanho da letra. São tetos por
// grupo, com folga para o negrito: errar para mais só diminui um pouco a letra.
const ESTREITOS = /[\p{Ll}\d .,;:!?'"()\[\]{}/\\|\-_*$`]/u;
const LARGOS = /[mwMW@%‰—…ÆŒæœ]/u;
const MEDIOS = /[\p{Script=Latin}#&+=<>^~–“”‘’]/u;
const LETRA_DE_OUTRO_ALFABETO = /[^\P{L}\p{Script=Latin}]/u;

function emDe(caractere: string): number {
  if (LETRA_DE_OUTRO_ALFABETO.test(caractere)) return 1.3;
  if (LARGOS.test(caractere)) return 1.15;
  if (ESTREITOS.test(caractere)) return 0.75;
  // O resto (emoji, outros alfabetos) pode ser mais largo que tudo.
  return MEDIOS.test(caractere) ? 0.95 : 1.3;
}

export const PROPORCIONAL: Letra = {
  larguraDe: emDe,
  limite: (largura, tamanho) => largura / tamanho,
};

export const letraDo = (tema: Tema): Letra =>
  TEMAS[tema].proporcional ? PROPORCIONAL : MONOESPACADA;

const medir = (texto: string, { larguraDe }: Letra) =>
  [...texto].reduce((soma, caractere) => soma + larguraDe(caractere), 0);

// Quantos caracteres do começo cabem no limite.
function quantosCabem(letras: string[], limite: number, { larguraDe }: Letra): number {
  let soma = 0;
  const sobra = letras.findIndex((caractere) => (soma += larguraDe(caractere)) > limite);
  return sobra < 0 ? letras.length : sobra;
}

export function quebrarEmLinhas(texto: string, limite: number, letra = MONOESPACADA): string[] {
  const linhas: string[] = [];
  // Por código Unicode: um emoji não pode ser partido ao meio.
  let resto = [...texto];
  for (let cabem = quantosCabem(resto, limite, letra); cabem < resto.length && resto.length > 1; ) {
    // Ao menos um caractere por linha, para sempre avançar.
    const maximo = Math.max(1, cabem);
    const espaco = resto.lastIndexOf(" ", maximo);
    const corte = espaco > 0 ? espaco : maximo;
    linhas.push(resto.slice(0, corte).join("").trimEnd());
    resto = [...resto.slice(corte).join("").trimStart()];
    cabem = quantosCabem(resto, limite, letra);
  }
  linhas.push(resto.join(""));
  return linhas;
}

const maiorTrecho = (trechos: string[], letra: Letra) =>
  Math.max(...trechos.map((trecho) => medir(trecho, letra)));

// Diminui a letra até o ajuste ser aceito.
function ajustar(
  maximo: number,
  quebrar: (tamanho: number) => string[][],
  cabe: (ajuste: Ajuste) => boolean,
): Ajuste {
  for (let tamanho = maximo; ; tamanho -= 1) {
    const ajuste = { tamanho, blocos: quebrar(tamanho) };
    if (tamanho === 1 || cabe(ajuste)) return ajuste;
  }
}

const alturaDasLinhas = ({ tamanho, blocos }: Ajuste) =>
  blocos.flat().length * tamanho * ALTURA_DA_LINHA;

// Vários textos, um embaixo do outro, todos com a mesma letra.
export function ajustarItens(textos: string[], area: Area, letra = MONOESPACADA): Ajuste {
  const maiorPalavra = maiorTrecho(textos.flatMap((texto) => texto.split(" ")), letra);
  const limite = (tamanho: number) => letra.limite(area.largura, tamanho);
  return ajustar(
    area.tamanhoMaximo,
    (tamanho) => textos.map((texto) => quebrarEmLinhas(texto, limite(tamanho), letra)),
    (ajuste) =>
      alturaDasLinhas(ajuste) <= area.altura &&
      (ajuste.tamanho <= MENOR_LETRA_SEM_CORTE || maiorPalavra <= limite(ajuste.tamanho)),
  );
}

export const ajustarTexto = (texto: string, area: Area, letra = MONOESPACADA): Ajuste =>
  ajustarItens([texto], area, letra);

// O código só quebra depois de 60 caracteres; é a letra que se adapta à largura.
export function ajustarCodigos(codigos: string[]): Ajuste {
  const { largura, altura, tamanhoMaximo } = AREAS.codigo;
  const blocos = codigos.map((codigo) => quebrarEmLinhas(codigo, COLUNAS_DE_CODIGO));
  // O código é monoespaçado em todos os temas.
  const colunas = maiorTrecho(blocos.flat(), MONOESPACADA);
  return ajustar(
    tamanhoMaximo,
    () => blocos,
    (ajuste) =>
      colunas <= colunasEm(largura - 2 * RECUO_DO_CODIGO, ajuste.tamanho) &&
      alturaDasLinhas(ajuste) + 2 * RECUO_DO_CODIGO <= altura,
  );
}
