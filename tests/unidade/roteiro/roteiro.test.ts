import { describe, expect, it } from "vitest";
import {
  aprovarRoteiro,
  arquivarRoteiro,
  desarquivarRoteiro,
  editarRoteiro,
  ErroDeRoteiro,
  motivoParaNaoAprovar,
  novoRoteiro,
} from "../../../src/roteiro/roteiro.js";

const dados = { titulo: "Node 24", texto: "Saiu.", fonte: "https://nodejs.org" };
const rascunho = novoRoteiro("1", dados);
const aprovado = aprovarRoteiro(rascunho);
const arquivado = arquivarRoteiro(rascunho);

describe("novoRoteiro", () => {
  it("guarda os dados sem os espaços das pontas", () => {
    const roteiro = novoRoteiro("7", { titulo: " T ", texto: "\n Texto. \n", fonte: " http://x " });
    expect(roteiro).toEqual({
      id: "7",
      titulo: "T",
      texto: "Texto.",
      fonte: "http://x",
      estado: "rascunho",
    });
  });
  it("omite a fonte ausente ou em branco", () => {
    expect(novoRoteiro("1", { titulo: "T", texto: "x" })).not.toHaveProperty("fonte");
    expect(novoRoteiro("1", { titulo: "T", texto: "x", fonte: "  " })).not.toHaveProperty("fonte");
  });
  it("trata só espaços como ausente", () => {
    expect(() => novoRoteiro("1", { titulo: "   ", texto: "x" })).toThrow(ErroDeRoteiro);
    expect(() => novoRoteiro("1", { titulo: "T", texto: " \n " })).toThrow(ErroDeRoteiro);
  });
  it("aceita título de 100 caracteres, contando um emoji como um", () => {
    const titulo = "a".repeat(99) + "🚀";
    expect(novoRoteiro("1", { titulo, texto: "x" }).titulo).toBe(titulo);
  });
});

describe("editarRoteiro", () => {
  it.each([{ titulo: "Outro" }, { texto: "Outro." }])("volta a rascunho ao mudar %o", (mudanca) => {
    expect(editarRoteiro(aprovado, { ...dados, ...mudanca })).toEqual({
      ...rascunho,
      ...mudanca,
    });
  });
  it("mantém aprovado quando título e texto não mudam", () => {
    const editado = editarRoteiro(aprovado, { ...dados, fonte: "http://outra" });
    expect(editado).toEqual({ ...aprovado, fonte: "http://outra" });
  });
  it("remove a fonte quando ela é apagada", () => {
    const editado = editarRoteiro(aprovado, { titulo: dados.titulo, texto: dados.texto });
    expect(editado).not.toHaveProperty("fonte");
  });
  it("valida como na criação", () => {
    expect(() => editarRoteiro(rascunho, { ...dados, titulo: "" })).toThrow(ErroDeRoteiro);
  });
});

describe("mudanças de estado", () => {
  it("aprovar um aprovado não muda nada", () => {
    expect(aprovarRoteiro(aprovado)).toEqual(aprovado);
  });
  it("não arquiva o que já está arquivado", () => {
    expect(() => arquivarRoteiro(arquivado)).toThrow("já está arquivado");
  });
  it.each([rascunho, aprovado])("não desarquiva um $estado", (roteiro) => {
    expect(() => desarquivarRoteiro(roteiro)).toThrow("não está arquivado");
  });
});

describe("motivoParaNaoAprovar", () => {
  const roteiro = novoRoteiro("1", { titulo: "T", texto: "Texto." });

  it("não há motivo para um rascunho dentro do limite", () => {
    expect(motivoParaNaoAprovar(roteiro)).toBeUndefined();
  });

  it("explica o arquivado e o texto longo", () => {
    expect(motivoParaNaoAprovar(arquivarRoteiro(roteiro))).toContain("arquivado");
    const longo = { ...roteiro, texto: Array(151).fill("a").join(" ") };
    expect(motivoParaNaoAprovar(longo)).toBe("o texto tem 151 palavras; o limite é 150");
  });
});
