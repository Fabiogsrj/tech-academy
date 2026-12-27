// "escrito → como falar"
export type Dicionario = Record<string, string>;

const LETRA_OU_NUMERO = "[\\p{L}\\p{M}\\p{N}]";

// Uma única passada: o que já foi trocado não é trocado de novo. As entradas
// mais longas vêm primeiro para "Node.js" ganhar de "Node".
export function aplicarPronuncia(texto: string, dicionario: Dicionario): string {
  const entradas = Object.entries(dicionario)
    .filter(([escrito]) => escrito !== "")
    .sort(([a], [b]) => b.length - a.length);
  if (entradas.length === 0) return texto;
  const opcoes = entradas.map(([escrito]) => `(${escapar(escrito)})`).join("|");
  const busca = new RegExp(`(?<!${LETRA_OU_NUMERO})(?:${opcoes})(?!${LETRA_OU_NUMERO})`, "giu");
  return texto.replace(busca, (achado: string, ...grupos: unknown[]) => {
    const indice = entradas.findIndex((_, i) => grupos[i] !== undefined);
    return entradas[indice]![1];
  });
}

function escapar(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
