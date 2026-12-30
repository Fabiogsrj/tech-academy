import { describe, expect, it } from "vitest";
import { novoRoteiro, editarRoteiro, aprovarRoteiro } from "../../../src/roteiro/roteiro.js";
import { filtroDaLista, listaDeRoteiros, versaoDe } from "../../../src/tela/modelos.js";

const canais = [
  { id: "padrao", nome: "Padrão", tenantId: "padrao", tenant: "Padrão" },
  { id: "c1", nome: "Um", tenantId: "t", tenant: "Acme" },
  { id: "c2", nome: "Dois", tenantId: "t", tenant: "Acme" },
];
const dados = { titulo: "T", texto: "Um." };
const antigo = novoRoteiro("1", dados);
const primeiro = novoRoteiro("2", { ...dados, canal: "c1" });
const segundo = novoRoteiro("3", { ...dados, canal: "c2" });
const ids = (tenant: string, canal: string) =>
  listaDeRoteiros([antigo, primeiro, segundo], canais, { tenant, canal }).rascunhos.map((r) => r.id);

describe("lista por tenant e canal", () => {
  it.each([
    ["", "", ["1", "2", "3"]],
    ["t", "", ["2", "3"]],
    ["", "c2", ["3"]],
    ["padrao", "", ["1"]],
    ["padrao", "c1", []],
  ])("tenant %j e canal %j", (tenant, canal, esperados) => {
    expect(ids(tenant, canal)).toEqual(esperados);
  });

  it("monta as opções do filtro e mantém o escolhido", () => {
    const tenants = [{ id: "t", nome: "Acme", canais: [] }];
    expect(filtroDaLista(tenants, canais.slice(1, 2), { tenant: "t", canal: "" })).toEqual({
      tenant: "t",
      canal: "",
      tenants: [{ id: "t", rotulo: "Acme" }],
      canais: [{ id: "c1", rotulo: "Acme / Um" }],
    });
  });
});

describe("canal do roteiro", () => {
  it("sem o campo na edição, mantém o canal e a aprovação", () => {
    const aprovado = aprovarRoteiro(primeiro);
    expect(editarRoteiro(aprovado, dados)).toEqual(aprovado);
  });

  it("antigo salvo no Padrão continua aprovado", () => {
    const aprovado = aprovarRoteiro(antigo);
    expect(editarRoteiro(aprovado, { ...dados, canal: "padrao" }).estado).toBe("aprovado");
  });

  it("escolha vazia é recusada", () => {
    expect(() => novoRoteiro("1", { ...dados, canal: "" })).toThrow("escolha o canal");
  });

  it("a revisão vale para o canal que foi visto", () => {
    expect(versaoDe(primeiro)).not.toBe(versaoDe(segundo));
    expect(versaoDe(antigo)).toBe(versaoDe({ ...antigo, canal: "padrao" }));
  });
});
