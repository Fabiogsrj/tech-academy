import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { arquivoDeVideo, trechoPedido } from "../../../src/tela/arquivoDeVideo.js";

describe("trecho pedido pelo player", () => {
  it.each([
    ["bytes=0-", [0, 9]],
    ["bytes=2-4", [2, 4]],
    ["bytes=2-99", [2, 9]],
    ["bytes=-3", [7, 9]],
    ["bytes=-99", [0, 9]],
    ["bytes=12-", [12, 9]],
  ])("%s", (intervalo, esperado) => {
    expect(trechoPedido(intervalo, 10)).toEqual(esperado);
  });

  it.each([undefined, "", "bytes=-", "bytes=1-2,4-5", "itens=1-2", "xbytes=1-2", "bytes=1-2x"])(
    "ignora %j",
    (intervalo) => {
      expect(trechoPedido(intervalo, 10)).toBeUndefined();
    },
  );
});

describe("entrega do MP4", () => {
  let pasta: string;
  let caminho: string;
  beforeEach(() => {
    pasta = mkdtempSync(join(tmpdir(), "mp4-"));
    caminho = join(pasta, "v.mp4");
    writeFileSync(caminho, "0123456789");
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  const pedir = (intervalo?: string) => {
    const resposta = arquivoDeVideo(caminho, intervalo)!;
    return { ...resposta, corpo: resposta.corpo.toString() };
  };

  it("entrega inteiro e avisa que aceita trechos", () => {
    expect(pedir()).toEqual({
      status: 200,
      corpo: "0123456789",
      tipo: "video/mp4",
      cabecalhos: { "accept-ranges": "bytes" },
    });
  });

  it("entrega só o trecho", () => {
    expect(pedir("bytes=2-4")).toEqual({
      status: 206,
      corpo: "234",
      tipo: "video/mp4",
      cabecalhos: { "accept-ranges": "bytes", "content-range": "bytes 2-4/10" },
    });
    expect(pedir("bytes=9-9")).toMatchObject({ status: 206, corpo: "9" });
  });

  it("recusa um trecho fora do arquivo", () => {
    expect(pedir("bytes=10-")).toMatchObject({
      status: 416,
      corpo: "",
      cabecalhos: { "accept-ranges": "bytes", "content-range": "bytes */10" },
    });
  });

  it("não devolve nada quando o arquivo não existe", () => {
    expect(arquivoDeVideo(join(pasta, "outro.mp4"))).toBeUndefined();
  });

  it("não esconde outros erros de leitura", () => {
    expect(() => arquivoDeVideo(pasta)).toThrow("EISDIR");
  });
});
