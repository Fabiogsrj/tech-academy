import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { abrirLogos, LIMITE_LOGO, type Logos } from "../../../src/canal/logos.js";

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 7]);
const JPG = Buffer.from([0xff, 0xd8, 0xff, 7]);
const pngDe = (bytes: number) => Buffer.concat([PNG, Buffer.alloc(bytes - PNG.length)]);

describe("logos dos canais", () => {
  let pasta: string;
  let logos: Logos;
  beforeEach(() => {
    pasta = mkdtempSync(join(tmpdir(), "logos-"));
    logos = abrirLogos(pasta);
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  const guardadas = () => readdirSync(join(pasta, "logos")).sort();

  it("guarda com a extensão do conteúdo, uma por canal, sem deixar temporário", () => {
    expect(logos.de("a")).toBeUndefined();
    logos.guardar("a", PNG);
    logos.guardar("b", JPG);
    expect(guardadas()).toEqual(["a.png", "b.jpg"]);
    expect(logos.de("a")).toBe(join(pasta, "logos", "a.png"));
    expect(readFileSync(logos.de("b")!)).toEqual(JPG);

    logos.guardar("a", JPG);
    expect(guardadas()).toEqual(["a.jpg", "b.jpg"]);
    logos.guardar("a", PNG);
    expect(guardadas()).toEqual(["a.png", "b.jpg"]);
  });

  it("remove só a do canal pedido, mesmo que ele não tenha logo", () => {
    logos.guardar("a", PNG);
    logos.guardar("b", JPG);
    logos.remover("b");
    logos.remover("c");
    expect(guardadas()).toEqual(["a.png"]);
    logos.remover("a");
    expect(logos.de("a")).toBeUndefined();
  });

  it.each([
    ["vazio", Buffer.alloc(0), "escolha o arquivo da logo"],
    ["de outro formato", Buffer.from("GIF89a"), "a logo tem de ser um arquivo PNG ou JPG"],
    ["com a assinatura pela metade", PNG.subarray(0, 4), "a logo tem de ser um arquivo PNG ou JPG"],
    ["maior que o limite", pngDe(LIMITE_LOGO + 1), "a logo passa de 2 MB"],
  ])("recusa o arquivo %s sem gravar nem apagar a anterior", (_caso, conteudo, mensagem) => {
    logos.guardar("a", JPG);
    expect(() => logos.guardar("a", conteudo)).toThrow(mensagem);
    expect(guardadas()).toEqual(["a.jpg"]);
  });

  it("aceita o arquivo no limite exato", () => {
    expect(LIMITE_LOGO).toBe(2_000_000);
    logos.guardar("a", pngDe(LIMITE_LOGO));
    expect(existsSync(join(pasta, "logos", "a.png"))).toBe(true);
  });
});
