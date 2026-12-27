import { contarPalavras } from "../roteiro/texto.js";

export const PALAVRAS_POR_BLOCO = 5;

// Pontuação solta não conta como palavra (como no roteiro), mas continua na legenda.
export function emBlocos(frase: string): string[] {
  const blocos: string[] = [];
  let atual: string[] = [];
  let palavras = 0;
  for (const trecho of frase.split(/\s+/).filter(Boolean)) {
    const conta = contarPalavras(trecho);
    if (palavras + conta > PALAVRAS_POR_BLOCO) {
      blocos.push(atual.join(" "));
      atual = [];
      palavras = 0;
    }
    atual.push(trecho);
    palavras += conta;
  }
  if (atual.length > 0) blocos.push(atual.join(" "));
  return blocos;
}
