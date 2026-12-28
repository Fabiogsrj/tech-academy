import { describe, expect, it } from "vitest";
import { formasDe, iconeDa, TABELA } from "../../../src/motor/tecnologia/icones.js";

describe("escolha do ícone", () => {
  it("vale a primeira palavra da frase que está na tabela, sem diferenciar maiúsculas", () => {
    expect(iconeDa("Agora a LISTA e a pilha.")).toBe(TABELA.lista);
    expect(iconeDa("NÚMERO!")).toBe(TABELA["número"]);
  });

  it("só casa palavra inteira", () => {
    expect(iconeDa("Listagem, sub-rede e redex.")).toBe("terminal");
  });

  it("não confunde palavra com propriedade de objeto", () => {
    expect(iconeDa("O constructor.")).toBe("terminal");
  });

  it("lê os traços do ícone instalado, na ordem", () => {
    expect(formasDe("terminal")).toEqual([
      { forma: "path", atributos: { d: "M12 19h8" } },
      { forma: "path", atributos: { d: "m4 17 6-6-6-6" } },
    ]);
  });

  it("lê os vários atributos de um elemento", () => {
    expect(formasDe("palette")[1]).toEqual({
      forma: "circle",
      atributos: { cx: "13.5", cy: "6.5", r: ".5", fill: "currentColor" },
    });
  });
});
