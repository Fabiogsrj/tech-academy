import { describe, expect, it } from "vitest";
import { codigosDe, semCrases } from "../../../src/roteiro/codigo.js";

describe("código entre crases", () => {
  it("tira só as crases em par", () => {
    expect(semCrases("`a` e `b c` e ` d")).toBe("a e b c e ` d");
    expect(semCrases("sem código")).toBe("sem código");
    expect(semCrases("vazio `` aqui")).toBe("vazio `` aqui");
  });

  it("lista os códigos na ordem, sem espaços nas pontas", () => {
    expect(codigosDe("Rode `npm ci` e ` npm test `.")).toEqual(["npm ci", "npm test"]);
    expect(codigosDe("Só ` uma crase.")).toEqual([]);
    expect(codigosDe("Em branco: `  `.")).toEqual([]);
  });
});
