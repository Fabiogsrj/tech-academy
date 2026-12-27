export const PALAVRAS_POR_MINUTO = 150;

export function dividirFrases(texto: string): string[] {
  return texto
    .split(/\n|(?<=[.!?])\s+/)
    .map((frase) => frase.trim())
    .filter((frase) => frase !== "");
}

// Pontuação solta (um travessão, "...") não é falada, então não conta.
export function contarPalavras(texto: string): number {
  return texto.split(/\s+/).filter((trecho) => /[\p{L}\p{N}]/u.test(trecho)).length;
}

export function estimarDuracaoSegundos(texto: string): number {
  return (contarPalavras(texto) * 60) / PALAVRAS_POR_MINUTO;
}
