import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { abrirDicionario, ErroDeDicionario } from "../../../src/narracao/dicionario.js";

describe("dicionário de pronúncia gravado", () => {
  let pasta: string;
  beforeEach(() => (pasta = mkdtempSync(join(tmpdir(), "dicionario-"))));
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  const abrir = () => abrirDicionario(pasta);

  it("começa vazio", () => {
    expect(abrir().listar()).toEqual([]);
    expect(abrir().ler()).toEqual({});
  });

  it("guarda as entradas sem os espaços das pontas, em ordem alfabética", () => {
    abrir().cadastrar(" npm ", " ene pê eme ");
    abrir().cadastrar("API", "a pê i");
    expect(abrir().listar()).toEqual([
      { escrito: "API", falar: "a pê i" },
      { escrito: "npm", falar: "ene pê eme" },
    ]);
    expect(abrir().ler()).toEqual({ API: "a pê i", npm: "ene pê eme" });
    expect(JSON.parse(readFileSync(join(pasta, "pronuncia.json"), "utf8"))).toMatchObject({
      versao: 1,
    });
  });

  it("substitui a entrada que só difere em maiúsculas", () => {
    abrir().cadastrar("API", "um");
    abrir().cadastrar("Git", "guit");
    abrir().cadastrar("api", "dois");
    expect(abrir().ler()).toEqual({ api: "dois", Git: "guit" });
  });

  it("remove só a entrada pedida, sem diferenciar maiúsculas", () => {
    abrir().cadastrar("API", "um");
    abrir().cadastrar("Git", "guit");
    abrir().remover("api");
    expect(abrir().ler()).toEqual({ Git: "guit" });
  });

  it.each([
    ["", "a"],
    ["  ", "a"],
    ["a", ""],
    ["a", "  "],
  ])("recusa campo vazio (%j, %j)", (escrito, falar) => {
    expect(() => abrir().cadastrar(escrito, falar)).toThrow(ErroDeDicionario);
    expect(() => abrir().cadastrar(escrito, falar)).toThrow("preencha");
    expect(abrir().listar()).toEqual([]);
  });

  it('aceita "__proto__" como palavra comum', () => {
    abrir().cadastrar("__proto__", "proto");
    expect(Object.entries(abrir().ler())).toEqual([["__proto__", "proto"]]);
  });

  it("recusa um arquivo de formato desconhecido", () => {
    writeFileSync(join(pasta, "pronuncia.json"), '{"versao":2,"entradas":[]}');
    expect(() => abrir().listar()).toThrow("formato desconhecido");
  });
});
