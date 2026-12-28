import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { abrirRoteiros } from "../../../src/roteiro/roteiros.js";
import { versaoDoVideo } from "../../../src/tela/modelosDeVideo.js";
import { iniciar } from "../../../src/tela/servidor.js";
import { criarEstudio } from "../../../src/video/estudio.js";
import { abrirVideos, type Video } from "../../../src/video/videos.js";

const video: Video = {
  id: "v",
  roteiro: "r1",
  voz: "voz-a",
  pedidoEm: "2026-12-28T12:00:00.000Z",
  estado: "pronto",
  envios: [{ estado: "enviando" }],
};

describe("envio interrompido", () => {
  it("vira falha quando o sistema sobe", async () => {
    const pasta = mkdtempSync(join(tmpdir(), "subir-"));
    abrirVideos(pasta).enfileirar(video);
    const roteiros = abrirRoteiros(pasta);
    const estudio = criarEstudio({ roteiros, pasta, gerar: async () => {} });
    const servidor = await iniciar(roteiros, 0, () => {}, estudio);
    await new Promise((feito) => servidor.close(feito));
    expect(estudio.buscar("v").envios).toMatchObject([{ estado: "falhou" }]);
    rmSync(pasta, { recursive: true, force: true });
  });

  it("só o que foi enviado ganha link no Studio", () => {
    const envios: Video["envios"] = [
      { estado: "enviado", youtubeId: "a b" },
      { estado: "falhou", motivo: "cota" },
    ];
    expect(versaoDoVideo({ ...video, envios }, "T").noStudio).toEqual([
      "https://studio.youtube.com/video/a%20b/edit",
    ]);
  });
});
