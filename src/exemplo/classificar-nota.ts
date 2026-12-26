// Módulo de EXEMPLO, usado só para validar a fábrica. Pode ser removido
// quando o projeto real tiver código. Regras em specs/exemplo-classificar-nota.md.

export type Situacao = "aprovado" | "recuperacao" | "reprovado";

export function classificarNota(nota: number): Situacao {
  if (!Number.isFinite(nota) || nota < 0 || nota > 10) {
    throw new RangeError("nota deve estar entre 0 e 10");
  }
  if (nota >= 7) return "aprovado";
  if (nota >= 5) return "recuperacao";
  return "reprovado";
}
