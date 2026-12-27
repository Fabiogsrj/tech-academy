import { describe, expect, it } from "vitest";
import { contarPalavras, dividirFrases, estimarDuracaoSegundos } from "../../../src/roteiro/texto.js";

describe("dividirFrases", () => {
  it("corta em cada quebra de linha, mesmo sem pontuação", () => {
    expect(dividirFrases("um\ndois\r\ntrês")).toEqual(["um", "dois", "três"]);
  });
  it("ignora frases vazias e espaços sobrando", () => {
    expect(dividirFrases("  Um.   Dois.  \n\n \n")).toEqual(["Um.", "Dois."]);
    expect(dividirFrases("")).toEqual([]);
  });
  it("mantém a pontuação repetida na própria frase", () => {
    expect(dividirFrases("Sério?! Sim... claro.")).toEqual(["Sério?!", "Sim...", "claro."]);
  });
  it("não corta em pontuação sem espaço depois", () => {
    expect(dividirFrases("Use Node.js agora")).toEqual(["Use Node.js agora"]);
  });
  it("não corta dentro de um código entre crases", () => {
    expect(dividirFrases("Rode `cd . && ls`. Pronto.")).toEqual(["Rode `cd . && ls`.", "Pronto."]);
    expect(dividirFrases("`echo Oi! Tchau? Fim`? Viu?")).toEqual(["`echo Oi! Tchau? Fim`?", "Viu?"]);
  });
  it("corta normalmente perto de crases sem par", () => {
    expect(dividirFrases("Use a ` crase. Rode `ls`.")).toEqual(["Use a ` crase.", "Rode `ls`."]);
    expect(dividirFrases("A crase é `. Outra é ` também.")).toEqual(["A crase é `.", "Outra é ` também."]);
    expect(dividirFrases("abre `a.\nb` fecha")).toEqual(["abre `a.", "b` fecha"]);
  });
});

describe("contarPalavras", () => {
  it("conta trechos separados por espaço ou quebra de linha", () => {
    expect(contarPalavras("  Node 24\nsaiu,   é LTS? ")).toBe(5);
  });
  it("não conta pontuação solta", () => {
    expect(contarPalavras("Sim — claro ...")).toBe(2);
    expect(contarPalavras("")).toBe(0);
  });
});

describe("estimarDuracaoSegundos", () => {
  it("usa 150 palavras por 60 segundos", () => {
    expect(estimarDuracaoSegundos("um dois três quatro cinco")).toBe(2);
  });
});
