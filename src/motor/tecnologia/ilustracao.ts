// O bloco visual de uma frase sem código (spec 7): ícone e, conforme a frase, texto.
import type { Assunto } from "../../canal/visual.js";
import { destaqueDe, type Destaque } from "./destaque.js";
import { formasDe, iconeDa, type Forma } from "./icones.js";
import {
  ajustarItens,
  ajustarTexto,
  ICONE_COM_TEXTO,
  ICONE_SOZINHO,
  MONOESPACADA,
  TEXTOS_DO_BLOCO,
  type Ajuste,
  type Letra,
} from "./layout.js";

export type Disposicao = NonNullable<Destaque>["tipo"];

// "type" e não "interface", como o resto do plano.
export type Ilustracao = {
  de: number;
  ate: number;
  icone: Forma[];
  ladoDoIcone: number;
  disposicao?: Disposicao;
  // Cada texto com o quadro em que entra.
  textos: (Ajuste & { de: number; ate: number })[];
};

function ajustes({ tipo, textos }: NonNullable<Destaque>, letra: Letra): Ajuste[] {
  const area = TEXTOS_DO_BLOCO[tipo];
  if (tipo === "lista") {
    const { tamanho, blocos } = ajustarItens(textos, area, letra);
    return blocos.map((linhas) => ({ tamanho, blocos: [linhas] }));
  }
  const separados = textos.map((texto) => ajustarTexto(texto, area, letra));
  // Os dois lados de uma comparação têm a mesma letra.
  const tamanho = Math.min(...separados.map((ajuste) => ajuste.tamanho));
  return separados.map(({ blocos }) => ({ tamanho, blocos }));
}

export function ilustrar(
  frase: string,
  de: number,
  ate: number,
  assunto?: Assunto,
  letra: Letra = MONOESPACADA,
): Ilustracao {
  const destaque = destaqueDe(frase);
  const textos = destaque ? ajustes(destaque, letra) : [];
  // Os itens de uma lista entram um de cada vez, repartindo o tempo da frase.
  const passo = destaque?.tipo === "lista" ? (ate - de) / textos.length : 0;
  return {
    de,
    ate,
    icone: formasDe(iconeDa(frase, assunto)),
    ladoDoIcone: destaque ? ICONE_COM_TEXTO : ICONE_SOZINHO,
    disposicao: destaque?.tipo,
    textos: textos.map((ajuste, i) => ({ ...ajuste, de: de + Math.floor(i * passo), ate })),
  };
}
