import { describe, expect, it } from "vitest";
import {
  ajustarCodigos,
  ajustarTexto,
  AREAS,
  quebrarEmLinhas,
} from "../../../src/motor/tecnologia/layout.js";

const area = { x: 0, y: 0, largura: 610, altura: 270, tamanhoMaximo: 100 };

describe("quebra de linhas", () => {
  it("quebra nos espaços, sem passar das colunas", () => {
    expect(quebrarEmLinhas("aaa bbb ccc", 7)).toEqual(["aaa bbb", "ccc"]);
    expect(quebrarEmLinhas("aaa bbb ccc", 6)).toEqual(["aaa", "bbb", "ccc"]);
    expect(quebrarEmLinhas("aaa bbb", 7)).toEqual(["aaa bbb"]);
  });

  it("preserva espaços dentro da linha", () => {
    expect(quebrarEmLinhas("a    b", 10)).toEqual(["a    b"]);
    expect(quebrarEmLinhas("aa   bb", 4)).toEqual(["aa", "bb"]);
  });

  it("corta a palavra que não cabe numa linha", () => {
    expect(quebrarEmLinhas("abcdefg", 3)).toEqual(["abc", "def", "g"]);
  });

  it("conta um emoji como um caractere, sem parti-lo", () => {
    expect(quebrarEmLinhas("🚀🚀🚀", 2)).toEqual(["🚀🚀", "🚀"]);
  });
});

describe("ajuste de texto", () => {
  it("usa o tamanho máximo quando cabe", () => {
    expect(ajustarTexto("Oi", area)).toEqual({ tamanho: 100, blocos: [["Oi"]] });
  });

  it("diminui a letra para não cortar uma palavra", () => {
    // 12 letras em 610 px: 610 / (12 * 0,61) = 83,3.
    expect(ajustarTexto("abcdefghijkl", area)).toEqual({
      tamanho: 83,
      blocos: [["abcdefghijkl"]],
    });
  });

  it("diminui a letra até as linhas caberem na altura", () => {
    const palavras = Array(12).fill("abcdefgh").join(" ");
    const { tamanho, blocos } = ajustarTexto(palavras, area);
    expect(blocos[0]!.length * tamanho * 1.35).toBeLessThanOrEqual(area.altura);
    expect(tamanho).toBeLessThan(100);
    expect(blocos[0]!.join(" ")).toBe(palavras);
  });

  it("corta a palavra enorme em vez de encolher a letra demais", () => {
    const { tamanho, blocos } = ajustarTexto("a".repeat(100), area);
    expect(tamanho).toBe(40);
    expect(blocos[0]!.every((linha) => linha.length <= 25)).toBe(true);
    expect(blocos[0]!.join("")).toBe("a".repeat(100));
  });
});

describe("ajuste de código", () => {
  const { codigo } = AREAS;

  it("mantém 60 caracteres numa linha, com letra que cabe na largura", () => {
    const { tamanho, blocos } = ajustarCodigos(["x".repeat(60)]);
    expect(blocos).toEqual([["x".repeat(60)]]);
    expect(60 * tamanho * 0.61).toBeLessThanOrEqual(codigo.largura - 64);
    expect(60 * (tamanho + 1) * 0.61).toBeGreaterThan(codigo.largura - 64);
  });

  it("quebra o que passa de 60", () => {
    expect(ajustarCodigos(["x".repeat(61)]).blocos).toEqual([["x".repeat(60), "x"]]);
  });

  it("usa letra grande no código curto", () => {
    expect(ajustarCodigos(["npm ci"]).tamanho).toBe(codigo.tamanhoMaximo);
  });

  it("encolhe a letra para muitos blocos caberem na altura", () => {
    const { tamanho, blocos } = ajustarCodigos(Array(8).fill("npm ci"));
    expect(blocos).toHaveLength(8);
    // Uma caixa só: 64 px de respiro mais uma linha por código.
    expect(8 * tamanho * 1.35 + 64).toBeLessThanOrEqual(codigo.altura);
    expect(8 * (tamanho + 1) * 1.35 + 64).toBeGreaterThan(codigo.altura);
  });

  it("não entra em laço quando nada cabe", () => {
    expect(ajustarCodigos(Array(500).fill("ls")).tamanho).toBe(1);
  });
});

describe("áreas seguras", () => {
  it("ficam longe das bordas cobertas pelo YouTube e não se sobrepõem", () => {
    const areas = [AREAS.titulo, AREAS.codigo, AREAS.legenda];
    for (const { x, y, largura, altura } of areas) {
      expect(x).toBeGreaterThanOrEqual(80);
      expect(x + largura).toBeLessThanOrEqual(1080 - 180);
      expect(y).toBeGreaterThanOrEqual(220);
      expect(y + altura).toBeLessThanOrEqual(1920 - 400);
    }
    expect(AREAS.titulo.y + AREAS.titulo.altura).toBeLessThanOrEqual(AREAS.codigo.y);
    expect(AREAS.codigo.y + AREAS.codigo.altura).toBeLessThanOrEqual(AREAS.legenda.y);
  });
});
