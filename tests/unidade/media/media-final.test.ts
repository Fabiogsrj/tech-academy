import { describe, expect, it } from "vitest";
import { calcularMediaFinal } from "../../../src/media/media-final.js";

describe("calcularMediaFinal (unidade)", () => {
  it("informa o motivo ao recusar lista vazia", () => {
    expect(() => calcularMediaFinal([])).toThrow("informe pelo menos uma nota");
  });
  it("recusa nota negativa e NaN", () => {
    expect(() => calcularMediaFinal([10, -1])).toThrow("nota deve estar entre 0 e 10");
    expect(() => calcularMediaFinal([Number.NaN])).toThrow(RangeError);
  });
  it("não arredonda a média", () => {
    expect(calcularMediaFinal([7, 7, 6]).media).toBe(20 / 3);
  });
  it.each([
    { notas: [6.6, 9.7, 4.7], media: 7, situacao: "aprovado" },
    { notas: [0.2, 8.2, 6.6], media: 5, situacao: "recuperacao" },
  ])("não perde o limite por erro de ponto flutuante: $notas", ({ notas, media, situacao }) => {
    expect(calcularMediaFinal(notas)).toEqual({ media, situacao });
  });
  it("soma notas com casas diferentes, inclusive em notação exponencial", () => {
    expect(calcularMediaFinal([10, 0.25, 0]).media).toBe(10.25 / 3);
    expect(calcularMediaFinal([1e-7, 3e-7]).media).toBe(2e-7);
    expect(calcularMediaFinal([1.5e-7]).media).toBe(1.5e-7);
  });
});
