import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { gerador } from "../../../src/video/gerar.js";
import { wav } from "../../apoio/wav.js";

describe("gerador de um vídeo", () => {
  let pasta: string;
  let audios: string;
  beforeEach(() => {
    pasta = mkdtempSync(join(tmpdir(), "gerar-"));
    writeFileSync(join(pasta, "v.onnx"), "");
    writeFileSync(join(pasta, "v.onnx.json"), "{}");
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  const pedido = () => ({
    roteiro: { id: "1", titulo: "T", texto: "Um.", estado: "aprovado" as const },
    voz: "v",
    destino: join(pasta, "videos", "a.mp4"),
    dicionario: {},
    pastaDeVozes: pasta,
  });
  const gerar = (falha?: Error) =>
    gerador(
      async (_roteiro, narracao, destino) => {
        expect(existsSync(narracao.trechos[0]!.audio)).toBe(true);
        audios = dirname(narracao.trechos[0]!.audio);
        if (falha) throw falha;
        return destino;
      },
      async (_modelo, _frase, arquivo) => writeFileSync(arquivo, wav(1)),
    );

  it("apaga os áudios temporários depois de animar", async () => {
    await gerar()(pedido());
    expect(existsSync(audios)).toBe(false);
  });

  it("anima com uma cópia da logo, que sobrevive à remoção da original", async () => {
    const logo = join(pasta, "padrao.png");
    writeFileSync(logo, "imagem");
    let recebida = "";
    const gerarComLogo = gerador(
      async (_roteiro, _narracao, destino, copia) => {
        recebida = copia!;
        expect(copia).not.toBe(logo);
        expect(readFileSync(copia!, "utf8")).toBe("imagem");
        return destino;
      },
      // A logo é removida pela tela durante a narração.
      async (_modelo, _frase, arquivo) => {
        rmSync(logo, { force: true });
        writeFileSync(arquivo, wav(1));
      },
    );
    await gerarComLogo({ ...pedido(), logo });
    expect(basename(recebida)).toBe("padrao.png");
    expect(existsSync(recebida)).toBe(false);
  });

  it("apaga os áudios temporários também quando a animação falha", async () => {
    await expect(gerar(new Error("sem navegador"))(pedido())).rejects.toThrow("sem navegador");
    expect(existsSync(audios)).toBe(false);
  });
});
