export const PALAVRAS_POR_MINUTO = 150;

// Código colado nas crases; uma crase solta, seguida de espaço, não abre código.
const CODIGO_NA_LINHA = /`(?!\s)[^`\n]*(?<!\s)`/g;
// Marca provisória dos espaços do código, para a frase não ser cortada neles.
const GUARDADO = "\0";

export function dividirFrases(texto: string): string[] {
  return texto
    .replace(CODIGO_NA_LINHA, (codigo) => codigo.replace(/\s/g, GUARDADO))
    .split(/\n|(?<=[.!?])\s+/)
    .map((frase) => frase.replaceAll(GUARDADO, " ").trim())
    .filter((frase) => frase !== "");
}

// Pontuação solta (um travessão, "...") não é falada, então não conta.
export function contarPalavras(texto: string): number {
  return texto.split(/\s+/).filter((trecho) => /[\p{L}\p{N}]/u.test(trecho)).length;
}

export function estimarDuracaoSegundos(texto: string): number {
  return (contarPalavras(texto) * 60) / PALAVRAS_POR_MINUTO;
}
