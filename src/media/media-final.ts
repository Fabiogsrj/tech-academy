import { classificarNota, type Situacao } from "../exemplo/classificar-nota.js";

export interface MediaFinal {
  media: number;
  situacao: Situacao;
}

export function calcularMediaFinal(notas: readonly number[]): MediaFinal {
  if (notas.length === 0) {
    throw new RangeError("informe pelo menos uma nota");
  }
  // Recusa qualquer nota fora de 0 a 10 antes de calcular a média.
  for (const nota of notas) classificarNota(nota);

  const media = somaDecimal(notas) / notas.length;
  return { media, situacao: classificarNota(media) };
}

// Soma em decimal: em ponto flutuante, 6.6 + 9.7 + 4.7 dá 20.999999999999996,
// e uma média exatamente 7 deixaria de aprovar.
function somaDecimal(notas: readonly number[]): number {
  const parcelas = notas.map(decompor);
  const casas = Math.max(...parcelas.map((p) => p.casas));
  const soma = parcelas.reduce(
    (total, p) => total + p.digitos * 10n ** BigInt(casas - p.casas),
    0n,
  );
  return Number(`${soma}e-${casas}`);
}

// Ex.: 6.6 -> 66 com 1 casa; 1.5e-7 -> 15 com 8 casas.
function decompor(nota: number): { digitos: bigint; casas: number } {
  const [mantissa, expoente = "0"] = String(nota).split("e");
  const [inteiro, fracao = ""] = mantissa!.split(".");
  return { digitos: BigInt(inteiro + fracao), casas: fracao.length - Number(expoente) };
}
