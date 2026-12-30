import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { responderYouTube } from "../../../src/tela/rotasDoYouTube.js";
import { abrirRoteiros } from "../../../src/roteiro/roteiros.js";
import { criarEstudio } from "../../../src/video/estudio.js";
import { criarYouTube, type YouTube } from "../../../src/youtube/youtube.js";

describe("rotas do YouTube", () => {
  let pasta: string;
  let youtube: YouTube;
  beforeEach(() => {
    pasta = mkdtempSync(join(tmpdir(), "rotas-yt-"));
    const roteiros = abrirRoteiros(pasta);
    const estudio = criarEstudio({ roteiros, pasta, gerar: async () => {} });
    youtube = criarYouTube({ estudio });
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  const pedir = (metodo: string, caminho: string) => {
    const vazio = new URLSearchParams();
    const campos = new URLSearchParams({ canal: "padrao" });
    const pedido = { youtube, campos, consulta: vazio, origem: "http://127.0.0.1:1" };
    return responderYouTube(pedido, metodo, caminho);
  };

  it.each([
    ["GET", "/videos"],
    ["GET", "/videos/v"],
    ["GET", "/videos/v/youtube/x"],
    ["GET", "/x/videos/v/youtube"],
    ["PUT", "/videos/v/youtube"],
  ])("não responde por %s %s", (metodo, caminho) => {
    expect(pedir(metodo, caminho)).toBeUndefined();
  });

  it.each([
    ["GET", "/videos/v/youtube", "vídeo v não encontrado"],
    ["POST", "/youtube/conectar", "dados/youtube/cliente.json"],
  ])("%s %s mostra o motivo", async (metodo, caminho, motivo) => {
    const resposta = await pedir(metodo, caminho)!;
    expect(resposta.status).toBe(409);
    expect(resposta.corpo).toContain(motivo);
  });

  it("erro que não é de regra sobe para o servidor", () => {
    youtube = { paraEnviar: () => { throw new Error("disco"); } } as unknown as YouTube;
    expect(() => pedir("GET", "/videos/v/youtube")).toThrow("disco");
  });
});
