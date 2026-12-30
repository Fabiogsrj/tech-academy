import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { abrirCanais, ErroDeCanal, type Canais } from "../../../src/canal/canais.js";
import { ErroDeRoteiro } from "../../../src/roteiro/roteiro.js";
import { abrirRoteiros } from "../../../src/roteiro/roteiros.js";

describe("abrirCanais", () => {
  let pasta: string;
  let canais: Canais;
  beforeEach(() => {
    pasta = mkdtempSync(join(tmpdir(), "canais-u-"));
    canais = abrirCanais(pasta);
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  const PADRAO = { id: "padrao", nome: "Padrão" };

  it("sem arquivo, há só o Padrão", () => {
    expect(canais.listar()).toEqual([{ ...PADRAO, canais: [PADRAO] }]);
    expect(canais.todos()).toEqual([{ ...PADRAO, tenantId: "padrao", tenant: "Padrão" }]);
  });

  it("grava o que cria e renomeia, mantendo o resto", () => {
    const acme = canais.criarTenant(" Acme ", " Dev ");
    const outro = canais.criarCanal(acme.id, " Ops ");
    canais.renomearTenant("padrao", " Casa ");
    canais.renomearCanal(outro.id, " Infra ");
    expect(abrirCanais(pasta).listar()).toEqual([
      { id: "padrao", nome: "Casa", canais: [PADRAO] },
      {
        id: acme.id,
        nome: "Acme",
        canais: [{ id: acme.canais[0]!.id, nome: "Dev" }, { id: outro.id, nome: "Infra" }],
      },
    ]);
    expect(canais.buscar(outro.id)).toEqual({
      id: outro.id,
      nome: "Infra",
      tenantId: acme.id,
      tenant: "Acme",
    });
  });

  it("deixa trocar só as maiúsculas do próprio nome", () => {
    canais.renomearTenant("padrao", "PADRÃO");
    canais.renomearCanal("padrao", "padrão");
    expect(canais.buscar("padrao")).toMatchObject({ tenant: "PADRÃO", nome: "padrão" });
  });

  it("trata acento composto e decomposto como o mesmo nome", () => {
    expect(() => canais.criarTenant("Padrão".normalize("NFD"), "C")).toThrow("já existe");
  });

  it("conta um emoji como um caractere", () => {
    expect(canais.criarTenant("😀".repeat(60), "C").nome).toBe("😀".repeat(60));
    expect(() => canais.criarTenant("😀".repeat(61), "C")).toThrow("60 caracteres");
  });

  it("diz o que há de errado com o nome", () => {
    expect(() => canais.criarTenant(" ", "C")).toThrow("o nome é obrigatório");
    expect(() => canais.criarCanal("padrao", "PADRÃO")).toThrow('já existe o nome "PADRÃO"');
  });

  it("recusa o que não existe, como erro de regra", () => {
    expect(() => canais.buscar("x")).toThrow(ErroDeCanal);
    expect(() => canais.buscar("x")).toThrow(ErroDeRoteiro);
    expect(() => canais.buscar("x")).toThrow("canal não encontrado");
    expect(() => canais.renomearCanal("x", "N")).toThrow("canal não encontrado");
    expect(() => canais.renomearTenant("x", "N")).toThrow("tenant não encontrado");
    expect(() => canais.criarCanal("x", "N")).toThrow("tenant não encontrado");
  });

  it("não sobrescreve um arquivo de formato desconhecido", () => {
    writeFileSync(join(pasta, "tenants.json"), "{}");
    expect(() => canais.criarTenant("A", "B")).toThrow("formato desconhecido");
  });
});

describe("roteiro e canal", () => {
  it("recusa editar para um canal que não existe, sem gravar", () => {
    const pasta = mkdtempSync(join(tmpdir(), "canais-r-"));
    const roteiros = abrirRoteiros(pasta);
    const roteiro = roteiros.criar({ titulo: "T", texto: "Um." });
    expect(() => roteiros.editar(roteiro.id, { ...roteiro, canal: "x" })).toThrow(
      "canal não encontrado",
    );
    expect(roteiros.listar()).toEqual([roteiro]);
    rmSync(pasta, { recursive: true, force: true });
  });
});
