// Os temas de vídeo (spec 15). Também roda no navegador de renderização: nada de
// Node aqui. As fontes são as DejaVu que a imagem de geração já tem.

export interface Cores {
  fundo: string;
  texto: string;
  destaque: string;
}

// Como o texto entra na tela.
export type Entrada = "digitar" | "escrever" | "surgir" | "deslizar";

export interface DefinicaoDoTema {
  nome: string;
  cores: Cores;
  // O fundo da caixa de código, quando o canal usa as cores originais.
  caixa: string;
  fonte: string;
  // Fonte em que cada letra tem a sua largura; muda a conta das linhas.
  proporcional: boolean;
  entrada: Entrada;
  // O ícone se desenha traço a traço.
  desenhaIcones: boolean;
}

export const FONTE_DE_CODIGO = "'DejaVu Sans Mono', monospace";
const SEM_SERIFA = "'DejaVu Sans', sans-serif";
const COM_SERIFA = "'DejaVu Serif', serif";

export const TEMAS = {
  terminal: {
    nome: "Terminal",
    cores: { fundo: "#0d1117", texto: "#e6edf3", destaque: "#3fb950" },
    caixa: "#161b22",
    fonte: FONTE_DE_CODIGO,
    proporcional: false,
    entrada: "digitar",
    desenhaIcones: true,
  },
  claro: {
    nome: "Claro",
    cores: { fundo: "#f6f8fa", texto: "#1f2328", destaque: "#0757b8" },
    caixa: "#ffffff",
    fonte: SEM_SERIFA,
    proporcional: true,
    entrada: "surgir",
    desenhaIcones: false,
  },
  "quadro-negro": {
    nome: "Quadro-negro",
    cores: { fundo: "#1f3d2b", texto: "#f2f2ea", destaque: "#ffe08a" },
    caixa: "#193324",
    fonte: SEM_SERIFA,
    proporcional: true,
    entrada: "escrever",
    desenhaIcones: true,
  },
  revista: {
    nome: "Revista",
    cores: { fundo: "#faf5ea", texto: "#222222", destaque: "#a61b29" },
    caixa: "#ffffff",
    fonte: COM_SERIFA,
    proporcional: true,
    entrada: "deslizar",
    desenhaIcones: false,
  },
} satisfies Record<string, DefinicaoDoTema>;

export type Tema = keyof typeof TEMAS;

export const TEMA_PADRAO: Tema = "terminal";

// O que o vídeo precisa saber do visual. Sem cores, valem as do tema.
export type VisualDoPlano = { tema: Tema; cores?: Cores };

export interface Estilo extends Cores {
  caixa: string;
  fonte: string;
  // Esconde o que ainda está fora da área enquanto desliza.
  recorte?: "hidden";
}

export function estiloDe({ tema, cores }: VisualDoPlano): Estilo {
  const { fonte, caixa, entrada, cores: originais }: DefinicaoDoTema = TEMAS[tema];
  return {
    ...(cores ?? originais),
    // Com cores trocadas, o código fica sobre o fundo, onde o contraste foi conferido.
    caixa: cores ? cores.fundo : caixa,
    fonte,
    recorte: entrada === "deslizar" ? "hidden" : undefined,
  };
}
