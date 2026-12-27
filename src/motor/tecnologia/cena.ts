import { ALTURA, LARGURA, QUADROS_POR_SEGUNDO, type Momento, type Plano } from "./plano.js";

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

export interface Cena {
  titulo?: Elemento;
  codigo?: Elemento;
  legenda?: Elemento;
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
  const visivel = (momentos: Momento[]) => {
    const momento = momentos.find((m) => quadro >= m.de && quadro < m.ate);
    return momento && digitar(momento, quadro);
  };
  return {
    titulo: visivel([plano.titulo]),
    codigo: visivel(plano.codigos),
    legenda: visivel(plano.legendas),
  };
}

// Digita tudo em até 1 s, ou na primeira metade do tempo se for mais curto.
function digitar({ de, ate, tamanho, blocos }: Momento, quadro: number): Elemento {
  const janela = Math.max(1, Math.min(Math.floor((ate - de) / 2), QUADROS_DE_DIGITACAO));
  const total = [...blocos.flat().join("")].length;
  let faltam = Math.ceil((total * Math.min(quadro - de + 1, janela)) / janela);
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
