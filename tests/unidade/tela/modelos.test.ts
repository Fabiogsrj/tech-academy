import { describe, expect, it } from "vitest";
import { aprovarRoteiro, arquivarRoteiro, novoRoteiro } from "../../../src/roteiro/roteiro.js";
import { dadosDoFormulario, revisaoDe, versaoDe } from "../../../src/tela/modelos.js";

const rascunho = novoRoteiro("1", { titulo: "T", texto: "Um. Dois.", fonte: "f" });

describe("versaoDe", () => {
  it("é a mesma para o mesmo conteúdo, em qualquer estado", () => {
    expect(versaoDe(aprovarRoteiro(rascunho))).toBe(versaoDe(rascunho));
    expect(versaoDe(rascunho)).toMatch(/^[0-9a-f]{64}$/);
  });

  it.each([{ titulo: "Outro" }, { texto: "Outro." }, { fonte: "outra" }, { fonte: undefined }])(
    "muda quando muda %o",
    (mudanca) => {
      expect(versaoDe({ ...rascunho, ...mudanca })).not.toBe(versaoDe(rascunho));
    },
  );
});

describe("revisaoDe", () => {
  it("não tem impedimento num rascunho dentro do limite", () => {
    expect(revisaoDe(rascunho)).toEqual({
      roteiro: rascunho,
      frases: ["Um.", "Dois."],
      versao: versaoDe(rascunho),
      impedimento: undefined,
    });
  });

  it("impede aprovar de novo ou aprovar um arquivado", () => {
    expect(revisaoDe(aprovarRoteiro(rascunho)).impedimento).toBe("este roteiro já está aprovado");
    expect(revisaoDe(arquivarRoteiro(rascunho)).impedimento).toContain("arquivado");
  });
});

describe("dadosDoFormulario", () => {
  it("troca \\r\\n por \\n no texto", () => {
    const campos = new URLSearchParams({ titulo: "T", texto: "a\r\nb\r\nc", fonte: "f", canal: "c" });
    expect(dadosDoFormulario(campos)).toEqual({
      titulo: "T",
      texto: "a\nb\nc",
      fonte: "f",
      canal: "c",
    });
  });

  it("trata campo ausente como vazio", () => {
    expect(dadosDoFormulario(new URLSearchParams())).toEqual({
      titulo: "",
      texto: "",
      fonte: "",
      canal: "",
    });
  });
});
