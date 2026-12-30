// Usado no servidor e no navegador: não importe nada do Node aqui.
import { LIMITE_PALAVRAS } from "../roteiro/roteiro.js";
import { contarPalavras, estimarDuracaoSegundos } from "../roteiro/texto.js";

export interface Contagem {
  rotulo: string;
  classe: string;
}

export function contagem(texto: string): Contagem {
  const palavras = contarPalavras(texto);
  // Arredonda para cima: acima do limite nunca aparece como "60 s".
  const segundos = Math.ceil(estimarDuracaoSegundos(texto));
  const excedido = palavras > LIMITE_PALAVRAS;
  // Escrito, e não só pela cor.
  const aviso = excedido ? ` · acima do limite de ${LIMITE_PALAVRAS} palavras` : "";
  return {
    rotulo: `${palavras} ${palavras === 1 ? "palavra" : "palavras"} · duração estimada: ${segundos} s${aviso}`,
    classe: excedido ? "contador excedido" : "contador",
  };
}
