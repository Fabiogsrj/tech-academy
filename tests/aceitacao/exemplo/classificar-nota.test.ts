// Testes de aceitação da spec specs/exemplo-classificar-nota.md.
// Protegido: só muda com aprovação humana (CODEOWNERS).
import { describe, expect, it } from "vitest";
import { classificarNota } from "../../../src/exemplo/classificar-nota.js";

describe("Classificar nota (aceitação)", () => {
  it("R1. QUANDO a nota é 7, DEVE aprovar", () => {
    expect(classificarNota(7)).toBe("aprovado");
  });
  it("R2. QUANDO a nota é 5, DEVE ir para recuperação", () => {
    expect(classificarNota(5)).toBe("recuperacao");
  });
  it("R2. QUANDO a nota é 6.9, DEVE ir para recuperação", () => {
    expect(classificarNota(6.9)).toBe("recuperacao");
  });
  it("R3. QUANDO a nota é 4.9, DEVE reprovar", () => {
    expect(classificarNota(4.9)).toBe("reprovado");
  });
  it("R4. QUANDO a nota é maior que 10, DEVE recusar", () => {
    expect(() => classificarNota(10.1)).toThrow(RangeError);
  });
  it("R4. QUANDO a nota é negativa, DEVE recusar", () => {
    expect(() => classificarNota(-0.1)).toThrow(RangeError);
  });
  it("R5. QUANDO a nota é recusada, DEVE informar o intervalo válido", () => {
    expect(() => classificarNota(11)).toThrow("nota deve estar entre 0 e 10");
  });
});
