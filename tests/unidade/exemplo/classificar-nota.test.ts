import { describe, expect, it } from "vitest";
import { classificarNota } from "../../../src/exemplo/classificar-nota.js";

describe("classificarNota (unidade)", () => {
  it("aceita os extremos 0 e 10", () => {
    expect(classificarNota(0)).toBe("reprovado");
    expect(classificarNota(10)).toBe("aprovado");
  });
  it("recusa NaN e infinito", () => {
    expect(() => classificarNota(Number.NaN)).toThrow("nota deve estar entre 0 e 10");
    expect(() => classificarNota(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});
