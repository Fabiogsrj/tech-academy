// Testes de aceitação da spec specs/media-final.md.
// Protegido: só muda com aprovação humana (CODEOWNERS).
import { describe, expect, it } from "vitest";
import { calcularMediaFinal } from "../../src/media/media-final.js";

describe("Média final do aluno (aceitação)", () => {
  it("R1. QUANDO as notas são 8 e 6, DEVE devolver média 7", () => {
    expect(calcularMediaFinal([8, 6]).media).toBe(7);
  });
  it('R2. QUANDO as notas são 8 e 6, DEVE devolver a situação "aprovado"', () => {
    expect(calcularMediaFinal([8, 6]).situacao).toBe("aprovado");
  });
  it('R2. QUANDO as notas são 4 e 5, DEVE devolver média 4.5 e "reprovado"', () => {
    expect(calcularMediaFinal([4, 5])).toEqual({ media: 4.5, situacao: "reprovado" });
  });
  it("R3. QUANDO a lista de notas está vazia, DEVE recusar", () => {
    expect(() => calcularMediaFinal([])).toThrow(RangeError);
  });
  it("R4. QUANDO as notas são 8 e 11, DEVE recusar, mesmo que a média seja menor que 10", () => {
    expect(() => calcularMediaFinal([8, 11])).toThrow(RangeError);
  });
});
