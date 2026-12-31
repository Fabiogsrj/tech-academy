import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { abrirCanais, type Canais } from "../../../src/canal/canais.js";
import {
  assuntoValido,
  contraste,
  coresValidas,
  ErroDeCanal,
  temaValido,
  visualDe,
} from "../../../src/canal/visual.js";
import { estiloDe, TEMAS } from "../../../src/motor/tecnologia/temas.js";
import { visualDoFormulario } from "../../../src/tela/modelosDeVisual.js";

const ESCURAS = { fundo: "#000000", texto: "#ffffff", destaque: "#ffff00" };

describe("contraste e cores", () => {
  it("calcula o contraste da WCAG, em qualquer ordem", () => {
    expect(contraste("#ffffff", "#000000")).toBeCloseTo(21, 5);
    expect(contraste("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contraste("#ff0000", "#ffffff")).toBeCloseTo(3.998, 2);
    expect(contraste("#00ff00", "#ffffff")).toBeCloseTo(1.372, 2);
    expect(contraste("#0000ff", "#ffffff")).toBeCloseTo(8.592, 2);
    // Trecho escuro da curva, em que a conta é linear.
    expect(contraste("#0a0a0a", "#000000")).toBeCloseTo(1.0607, 3);
  });

  it("guarda em minúsculas e não guarda as originais", () => {
    expect(coresValidas("claro", { fundo: "#000000", texto: "#FFFFFF", destaque: "#FFFF00" })).toEqual(ESCURAS);
    expect(coresValidas("claro", TEMAS.claro.cores)).toBeUndefined();
    expect(coresValidas("claro", TEMAS.revista.cores)).toEqual(TEMAS.revista.cores);
    const quase = { ...TEMAS.claro.cores, destaque: "#000000" };
    expect(coresValidas("claro", quase)).toEqual(quase);
  });

  it("aceita as cores originais de todos os temas, também na caixa de código", () => {
    for (const { cores, caixa } of Object.values(TEMAS)) {
      for (const fundo of [cores.fundo, caixa]) {
        expect(contraste(cores.texto, fundo)).toBeGreaterThanOrEqual(4.5);
        expect(contraste(cores.destaque, fundo)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("recusa o que não é cor", () => {
    for (const ruim of ["", "red", "#fff", "#gggggg", "x#000000", "#0000000"]) {
      for (const campo of ["fundo", "texto", "destaque"]) {
        expect(() => coresValidas("claro", { ...ESCURAS, [campo]: ruim })).toThrow("#rrggbb");
      }
    }
  });

  it("diz qual cor ficou ilegível", () => {
    expect(() => coresValidas("claro", { ...ESCURAS, texto: "#111111" })).toThrow("cor do texto");
    expect(() => coresValidas("claro", { ...ESCURAS, destaque: "#111111" })).toThrow("cor do destaque");
  });

  it("recusa tema e assunto que não existem", () => {
    expect(temaValido("revista")).toBe("revista");
    expect(assuntoValido("historia")).toBe("historia");
    expect(() => temaValido("constructor")).toThrow("escolha um dos temas");
    expect(() => assuntoValido("toString")).toThrow("escolha um dos assuntos");
    expect(() => temaValido("")).toThrow(ErroDeCanal);
  });

  it("usa a caixa do tema com as cores originais e o fundo com as trocadas", () => {
    expect(estiloDe({ tema: "claro" })).toEqual({
      ...TEMAS.claro.cores,
      caixa: "#ffffff",
      fonte: TEMAS.claro.fonte,
      recorte: undefined,
    });
    expect(estiloDe({ tema: "claro", cores: ESCURAS }).caixa).toBe("#000000");
    expect(estiloDe({ tema: "revista" }).recorte).toBe("hidden");
  });
});

describe("visual do canal", () => {
  let pasta: string;
  let canais: Canais;
  beforeEach(() => {
    pasta = mkdtempSync(join(tmpdir(), "visual-u-"));
    canais = abrirCanais(pasta);
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  it("sem nada gravado, é Terminal e Computação", () => {
    expect(canais.visual("padrao")).toEqual({ tema: "terminal", assunto: "computacao" });
    expect(visualDe({})).toEqual({ tema: "terminal", assunto: "computacao" });
  });

  it("grava tema e assunto sem mexer nos outros canais", () => {
    const outro = canais.criarCanal("padrao", "Outro");
    canais.definirVisual(outro.id, "revista", "ciencia");
    expect(abrirCanais(pasta).visual(outro.id)).toEqual({ tema: "revista", assunto: "ciencia" });
    expect(canais.visual("padrao").tema).toBe("terminal");
  });

  it("não grava nada quando recusa", () => {
    expect(() => canais.definirVisual("padrao", "claro", "x")).toThrow("assuntos");
    expect(() => canais.definirCores("padrao", "x", ESCURAS)).toThrow("temas");
    expect(() => canais.restaurarCores("padrao", "x")).toThrow("temas");
    expect(() => canais.definirCores("x", "claro", ESCURAS)).toThrow("canal não encontrado");
    expect(canais.visual("padrao")).toEqual({ tema: "terminal", assunto: "computacao" });
  });

  it("guarda as cores de cada tema: trocar de tema não leva nem apaga as do outro", () => {
    canais.definirCores("padrao", "claro", ESCURAS);
    canais.definirCores("padrao", "revista", ESCURAS);
    expect(canais.visual("padrao").cores).toBeUndefined();
    canais.definirVisual("padrao", "claro", "computacao");
    expect(canais.visual("padrao").cores).toEqual(ESCURAS);
    canais.restaurarCores("padrao", "claro");
    expect(canais.visual("padrao").cores).toBeUndefined();
    canais.definirVisual("padrao", "revista", "computacao");
    expect(canais.visual("padrao").cores).toEqual(ESCURAS);
    canais.definirCores("padrao", "revista", TEMAS.revista.cores);
    expect(canais.visual("padrao").cores).toBeUndefined();
  });

  it("monta o formulário com o que o canal usa", () => {
    const novo = visualDoFormulario({});
    expect(novo).toMatchObject({
      tema: "terminal",
      assunto: "computacao",
      nomeDoTema: "Terminal",
      coresTrocadas: false,
    });
    expect(novo.temas.map((t) => [t.id, t.rotulo])).toEqual([
      ["terminal", "Terminal"],
      ["claro", "Claro"],
      ["quadro-negro", "Quadro-negro"],
      ["revista", "Revista"],
    ]);
    expect(novo.assuntos.map((a) => a.rotulo)).toEqual(["Computação", "Ciência", "História", "Finanças"]);
    expect(novo.cores).toEqual([
      { nome: "fundo", rotulo: "Cor do fundo", valor: "#0d1117" },
      { nome: "texto", rotulo: "Cor do texto", valor: "#e6edf3" },
      { nome: "destaque", rotulo: "Cor de destaque", valor: "#3fb950" },
    ]);
    const trocado = visualDoFormulario({ tema: "claro", cores: { claro: ESCURAS } });
    expect(trocado.coresTrocadas).toBe(true);
    expect(trocado.cores.map((c) => c.valor)).toEqual(["#000000", "#ffffff", "#ffff00"]);
  });
});
