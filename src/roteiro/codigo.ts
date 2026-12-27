// Um par de crases com algo no meio marca código. Crase sem par é texto comum.
const ENTRE_CRASES = /`([^`]+)`/g;

export function semCrases(frase: string): string {
  return frase.replace(ENTRE_CRASES, "$1");
}

export function codigosDe(frase: string): string[] {
  return [...frase.matchAll(ENTRE_CRASES)]
    .map((achado) => achado[1]!.trim())
    .filter((codigo) => codigo !== "");
}
