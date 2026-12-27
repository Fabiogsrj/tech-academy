import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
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

  it("apaga os áudios temporários também quando a animação falha", async () => {
    await expect(gerar(new Error("sem navegador"))(pedido())).rejects.toThrow("sem navegador");
    expect(existsSync(audios)).toBe(false);
  });
});
