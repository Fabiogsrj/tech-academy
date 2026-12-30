import { describe, expect, it, vi } from "vitest";
import { ligarContador } from "../../../src/tela/cliente/contador.js";
import { contagem } from "../../../src/tela/contagem.js";

const palavras = (quantas: number) => Array(quantas).fill("a").join(" ");

describe("contagem", () => {
  it.each([
    ["", "0 palavras · duração estimada: 0 s", "contador"],
    ["Oi.", "1 palavra · duração estimada: 1 s", "contador"],
    [palavras(150), "150 palavras · duração estimada: 60 s", "contador"],
    [palavras(151), "151 palavras · duração estimada: 61 s · acima do limite de 150 palavras", "contador excedido"],
  ])("conta %#", (texto, rotulo, classe) => {
    expect(contagem(texto)).toEqual({ rotulo, classe });
  });
});

describe("ligarContador", () => {
  function paginaFalsa(valor: string) {
    let ouvir = () => {};
    const campo = {
      value: valor,
      addEventListener: vi.fn((_: "input", f: () => void) => (ouvir = f)),
    };
    const saida = { textContent: "", className: "" };
    const elementos: Record<string, unknown> = { texto: campo, contador: saida };
    return {
      campo,
      saida,
      elementos,
      getElementById: (id: string) => elementos[id] ?? null,
      digitar(novo: string) {
        campo.value = novo;
        ouvir();
      },
    };
  }

  it("mostra a contagem ao abrir e a cada digitação", () => {
    const pagina = paginaFalsa("Duas palavras");
    ligarContador(pagina);
    expect(pagina.campo.addEventListener).toHaveBeenCalledWith("input", expect.any(Function));
    expect(pagina.saida.textContent).toContain("2 palavras");
    expect(pagina.saida.className).toBe("contador");

    pagina.digitar(palavras(151));
    expect(pagina.saida.textContent).toContain("151 palavras");
    expect(pagina.saida.className).toBe("contador excedido");
  });

  it.each(["texto", "contador"])("não faz nada sem o elemento %s", (id) => {
    const pagina = paginaFalsa("Oi");
    delete pagina.elementos[id];
    expect(() => ligarContador(pagina)).not.toThrow();
    expect(pagina.campo.addEventListener).not.toHaveBeenCalled();
    expect(pagina.saida.textContent).toBe("");
  });
});
