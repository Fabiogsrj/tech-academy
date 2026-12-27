import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { abrirRoteiros } from "../../../src/roteiro/roteiros.js";

const dados = { titulo: "T", texto: "Texto." };

describe("abrirRoteiros", () => {
  let base: string;
  let pasta: string;

  beforeEach(() => {
    base = mkdtempSync(join(tmpdir(), "roteiros-"));
    pasta = join(base, "dados");
  });
  afterEach(() => rmSync(base, { recursive: true, force: true }));

  const arquivo = () => join(pasta, "roteiros.json");

  it("começa vazio sem criar nada em disco", () => {
    expect(abrirRoteiros(pasta).listar()).toEqual([]);
    expect(existsSync(pasta)).toBe(false);
  });

  it("grava no formato versionado, sem deixar arquivo temporário", () => {
    const roteiro = abrirRoteiros(pasta).criar(dados);
    expect(JSON.parse(readFileSync(arquivo(), "utf8"))).toEqual({
      versao: 1,
      roteiros: [roteiro],
    });
    expect(readdirSync(pasta)).toEqual(["roteiros.json"]);
  });

  it("dá um id diferente a cada roteiro e altera só o pedido", () => {
    const roteiros = abrirRoteiros(pasta);
    const primeiro = roteiros.criar(dados);
    const segundo = roteiros.criar(dados);
    expect(primeiro.id).not.toBe(segundo.id);
    const aprovado = roteiros.aprovar(segundo.id);
    expect(roteiros.listar()).toEqual([primeiro, aprovado]);
  });

  it("recusa um id que não existe", () => {
    const roteiros = abrirRoteiros(pasta);
    roteiros.criar(dados);
    expect(() => roteiros.buscar("nada")).toThrow("não encontrado");
    expect(() => roteiros.aprovar("nada")).toThrow("não encontrado");
  });

  it.each(["{quebrado", '{"versao":2,"roteiros":[]}', '{"versao":1}'])(
    "não sobrescreve um arquivo que não entende: %s",
    (conteudo) => {
      abrirRoteiros(pasta).criar(dados);
      writeFileSync(arquivo(), conteudo);
      expect(() => abrirRoteiros(pasta).criar(dados)).toThrow();
      expect(readFileSync(arquivo(), "utf8")).toBe(conteudo);
    },
  );

  it("não trata erro de leitura como lista vazia", () => {
    writeFileSync(pasta, "um arquivo onde deveria haver uma pasta");
    expect(() => abrirRoteiros(pasta).listar()).toThrow("ENOTDIR");
  });
});
