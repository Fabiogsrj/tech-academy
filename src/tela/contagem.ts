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
  return {
    rotulo: `${palavras} ${palavras === 1 ? "palavra" : "palavras"} · duração estimada: ${segundos} s`,
    classe: palavras > LIMITE_PALAVRAS ? "contador excedido" : "contador",
  };
}
