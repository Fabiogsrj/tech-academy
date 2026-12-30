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

export function quebrarEmLinhas(texto: string, colunas: number): string[] {
  const linhas: string[] = [];
  // Por código Unicode: um emoji não pode ser partido ao meio.
  let resto = [...texto];
  while (resto.length > colunas) {
    const espaco = resto.lastIndexOf(" ", colunas);
    const corte = espaco > 0 ? espaco : colunas;
    linhas.push(resto.slice(0, corte).join("").trimEnd());
    resto = [...resto.slice(corte).join("").trimStart()];
  }
  linhas.push(resto.join(""));
  return linhas;
}

const colunasEm = (largura: number, tamanho: number) =>
  Math.floor(largura / (tamanho * LARGURA_DO_CARACTERE));

const maiorTrecho = (trechos: string[]) => Math.max(...trechos.map((t) => [...t].length));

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
export function ajustarItens(textos: string[], area: Area): Ajuste {
  const maiorPalavra = maiorTrecho(textos.flatMap((texto) => texto.split(" ")));
  return ajustar(
    area.tamanhoMaximo,
    (tamanho) => textos.map((texto) => quebrarEmLinhas(texto, colunasEm(area.largura, tamanho))),
    (ajuste) =>
      alturaDasLinhas(ajuste) <= area.altura &&
      (ajuste.tamanho <= MENOR_LETRA_SEM_CORTE ||
        maiorPalavra <= colunasEm(area.largura, ajuste.tamanho)),
  );
}

export const ajustarTexto = (texto: string, area: Area): Ajuste => ajustarItens([texto], area);

// O código só quebra depois de 60 caracteres; é a letra que se adapta à largura.
export function ajustarCodigos(codigos: string[]): Ajuste {
  const { largura, altura, tamanhoMaximo } = AREAS.codigo;
  const blocos = codigos.map((codigo) => quebrarEmLinhas(codigo, COLUNAS_DE_CODIGO));
  const colunas = maiorTrecho(blocos.flat());
  return ajustar(
    tamanhoMaximo,
    () => blocos,
    (ajuste) =>
      colunas <= colunasEm(largura - 2 * RECUO_DO_CODIGO, ajuste.tamanho) &&
      alturaDasLinhas(ajuste) + 2 * RECUO_DO_CODIGO <= altura,
  );
}
