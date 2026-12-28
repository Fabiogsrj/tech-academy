import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { cenaNo } from "../../../src/motor/tecnologia/cena.js";
import { PLANO_VAZIO } from "../../../src/motor/tecnologia/formato.js";
import { ilustrar } from "../../../src/motor/tecnologia/ilustracao.js";
import {
  AREAS,
  ICONE_COM_TEXTO,
  ICONE_SOZINHO,
  TEXTOS_DO_BLOCO,
} from "../../../src/motor/tecnologia/layout.js";

const blocoNo = (frase: string, quadro: number, de = 0, ate = 90) =>
  cenaNo({ ...PLANO_VAZIO, ilustracoes: [ilustrar(frase, de, ate)] }, quadro).bloco;

const digitados = (frase: string, quadro: number) =>
  blocoNo(frase, quadro)!.textos.map((t) => t.blocos.flat().map((l) => l.digitado).join(" "));

describe("ilustração", () => {
  it("usa ícone grande quando está sozinho e menor quando há texto", () => {
    expect(ilustrar("Funciona.", 0, 90)).toMatchObject({
      ladoDoIcone: ICONE_SOZINHO,
      disposicao: undefined,
      textos: [],
    });
    expect(ilustrar("São 10.", 0, 90).ladoDoIcone).toBe(ICONE_COM_TEXTO);
  });

  it("dá a mesma letra aos dois lados de uma comparação", () => {
    const { textos } = ilustrar("Fila versus encapsulamento.", 0, 90);
    expect(textos[0]!.tamanho).toBe(textos[1]!.tamanho);
    expect(textos[0]!.tamanho).toBeLessThan(TEXTOS_DO_BLOCO["lado a lado"].tamanhoMaximo);
    expect(textos.map((t) => t.blocos)).toEqual([[["Fila"]], [["encapsulamento"]]]);
  });

  it("faz uma lista comprida caber, com a mesma letra em todos os itens", () => {
    const lista = ilustrar("Lê, grava, apaga, copia, move, abre, fecha, envia.", 0, 90).textos;
    expect(new Set(lista.map((t) => t.tamanho)).size).toBe(1);
    expect(lista.length * lista[0]!.tamanho * 1.35).toBeLessThanOrEqual(
      TEXTOS_DO_BLOCO.lista.altura,
    );
    expect(lista).toHaveLength(8);
  });

  it("põe os itens da lista um de cada vez", () => {
    const { textos } = ilustrar("Lê, grava e apaga.", 30, 120);
    expect(textos.map((t) => [t.de, t.ate])).toEqual([
      [30, 120],
      [60, 120],
      [90, 120],
    ]);
    expect(digitados("Lê, grava e apaga.", 29)).toEqual(["Lê", "", ""]);
    expect(digitados("Lê, grava e apaga.", 30)).toEqual(["Lê", "g", ""]);
    expect(digitados("Lê, grava e apaga.", 89)).toEqual(["Lê", "grava", "apaga"]);
  });

  it("mostra os dois lados de uma comparação ao mesmo tempo", () => {
    expect(ilustrar("A1 versus B2.", 30, 90).textos.map((t) => t.de)).toEqual([30, 30]);
  });

  it("some fora dos quadros da frase", () => {
    expect(blocoNo("Oi.", 29, 30, 90)).toBeUndefined();
    expect(blocoNo("Oi.", 30, 30, 90)).toBeDefined();
    expect(blocoNo("Oi.", 90, 30, 90)).toBeUndefined();
  });

  it("desenha o ícone um traço depois do outro", () => {
    // O terminal tem 2 traços, desenhados em 30 quadros: 15 para cada um.
    const desenhado = (quadro: number) => blocoNo("Oi.", quadro)!.icone.map((t) => t.desenhado);
    expect(desenhado(0)).toEqual([expect.closeTo(1 / 15), 0]);
    expect(desenhado(14)).toEqual([1, 0]);
    expect(desenhado(22)).toEqual([1, expect.closeTo(8 / 15)]);
    expect(desenhado(29)).toEqual([1, 1]);
    expect(desenhado(89)).toEqual([1, 1]);
  });

  it("cabe no lugar do código, entre o título e a legenda", () => {
    expect(ICONE_SOZINHO).toBeLessThanOrEqual(AREAS.codigo.altura);
    for (const area of Object.values(TEXTOS_DO_BLOCO)) {
      expect(area.altura + ICONE_COM_TEXTO + 20).toBeLessThanOrEqual(AREAS.codigo.altura);
      expect(area.largura).toBeLessThanOrEqual(AREAS.codigo.largura);
    }
    expect(2 * TEXTOS_DO_BLOCO["lado a lado"].largura + 60).toBeLessThanOrEqual(
      AREAS.codigo.largura,
    );
  });
});

describe("código que roda no navegador de renderização", () => {
  // Segue os imports de verdade (os de tipo somem na compilação).
  function importados(arquivo: string, vistos = new Set<string>()): Set<string> {
    const texto = readFileSync(arquivo, "utf8");
    for (const [, , alvo] of texto.matchAll(/^(import|export)(?! type)[^;]*?from "([^"]+)";/gm)) {
      if (!alvo!.startsWith(".")) {
        vistos.add(alvo!);
        continue;
      }
      const base = resolve(dirname(arquivo), alvo!.replace(/\.js$/, ""));
      const caminho = [`${base}.ts`, `${base}.tsx`].find(existsSync)!;
      if (!vistos.has(caminho)) importados(caminho, vistos.add(caminho));
    }
    return vistos;
  }

  it("não depende de nada do Node", () => {
    const todos = [...importados("src/motor/tecnologia/video/entrada.tsx")];
    expect(todos.some((i) => i.endsWith("cena.ts"))).toBe(true);
    expect(todos.filter((i) => i.startsWith("node:"))).toEqual([]);
  });
});
