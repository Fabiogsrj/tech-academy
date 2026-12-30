import type { Forma } from "./icones.js";
import type { Disposicao, Ilustracao } from "./ilustracao.js";
import { ALTURA, LARGURA, QUADROS_POR_SEGUNDO } from "./formato.js";
import type { Momento, Plano } from "./plano.js";

const QUADROS_DE_DIGITACAO = 30;

export interface Linha {
  digitado: string;
  // Ocupa o lugar sem aparecer, para o texto não se mexer enquanto é digitado.
  resto: string;
  cursor: boolean;
}

export interface Elemento {
  tamanho: number;
  blocos: Linha[][];
}

export interface Traco extends Forma {
  // Quanto do traço já foi desenhado, de 0 a 1.
  desenhado: number;
}

export interface Bloco {
  icone: Traco[];
  ladoDoIcone: number;
  disposicao?: Disposicao;
  textos: Elemento[];
}

export interface Cena {
  titulo?: Elemento;
  codigo?: Elemento;
  bloco?: Bloco;
  legenda?: Elemento;
  // O arquivo da logo, na tela final.
  logo?: string;
}

export function metadados({ quadros }: Plano) {
  return {
    durationInFrames: quadros,
    fps: QUADROS_POR_SEGUNDO,
    width: LARGURA,
    height: ALTURA,
  };
}

export function cenaNo(plano: Plano, quadro: number): Cena {
  const atual = <T extends { de: number; ate: number }>(momentos: T[]) =>
    momentos.find((m) => quadro >= m.de && quadro < m.ate);
  const visivel = (momentos: Momento[]) => {
    const momento = atual(momentos);
    return momento && digitar(momento, quadro);
  };
  const ilustracao = atual(plano.ilustracoes);
  return {
    titulo: visivel([plano.titulo]),
    codigo: visivel(plano.codigos),
    bloco: ilustracao && desenhar(ilustracao, quadro),
    legenda: visivel(plano.legendas),
    logo: logoNo(plano, quadro),
  };
}

function logoNo({ logo }: Plano, quadro: number): string | undefined {
  return logo && quadro >= logo.de ? logo.arquivo : undefined;
}

// Fração já feita no quadro: tudo em até 1 s, ou na primeira metade do tempo se
// for mais curto. Antes da hora, nada.
function feito({ de, ate }: { de: number; ate: number }, quadro: number): number {
  const janela = Math.max(1, Math.min(Math.floor((ate - de) / 2), QUADROS_DE_DIGITACAO));
  return Math.max(0, Math.min(quadro - de + 1, janela)) / janela;
}

// Letras já digitadas de um texto que acompanha a fala: a primeira aparece junto
// com o bloco e a última quando ele termina de ser falado.
function noRitmoDaFala(total: number, de: number, ate: number, quadro: number): number {
  const janela = Math.max(1, ate - de);
  const passados = Math.min(quadro - de + 1, janela);
  return 1 + Math.floor(((total - 1) * passados) / janela);
}

// O ícone se desenha um traço depois do outro.
function desenhar(ilustracao: Ilustracao, quadro: number): Bloco {
  const { icone, ladoDoIcone, disposicao, textos } = ilustracao;
  const tracos = feito(ilustracao, quadro) * icone.length;
  return {
    icone: icone.map((forma, i) => ({ ...forma, desenhado: Math.max(0, Math.min(tracos - i, 1)) })),
    ladoDoIcone,
    disposicao,
    textos: textos.map((texto) => digitar(texto, quadro)),
  };
}

function digitar(momento: Momento, quadro: number): Elemento {
  const { tamanho, blocos } = momento;
  const total = [...blocos.flat().join("")].length;
  const { de, digitadoAte } = momento;
  let faltam =
    digitadoAte === undefined
      ? Math.ceil(total * feito(momento, quadro))
      : noRitmoDaFala(total, de, digitadoAte, quadro);
  let comCursor: Linha | undefined;

  const digitados = blocos.map((linhas) =>
    linhas.map((texto) => {
      const letras = [...texto];
      const linha = {
        digitado: letras.slice(0, faltam).join(""),
        resto: letras.slice(faltam).join(""),
        cursor: false,
      };
      // O cursor fica na última linha que já começou a ser digitada.
      if (faltam > 0) comCursor = linha;
      faltam = Math.max(0, faltam - letras.length);
      return linha;
    }),
  );
  if (comCursor) comCursor.cursor = true;
  return { tamanho, blocos: digitados };
}
