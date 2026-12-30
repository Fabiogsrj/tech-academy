import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { abrirLogos } from "../../../src/canal/logos.js";
import { abrirCanais } from "../../../src/canal/canais.js";
import { abrirRoteiros, type Roteiros } from "../../../src/roteiro/roteiros.js";
import type { Pedido } from "../../../src/tela/rotas.js";
import { responder } from "../../../src/tela/rotas.js";
import { criarEstudio, type Estudio, type Gerar } from "../../../src/video/estudio.js";

describe("rotas de vídeo e pronúncia", () => {
  let pasta: string;
  let roteiros: Roteiros;
  let estudio: Estudio;
  let falhar: boolean;
  let parar: boolean;

  beforeEach(() => {
    pasta = mkdtempSync(join(tmpdir(), "rotas-"));
    roteiros = abrirRoteiros(pasta);
    falhar = false;
    parar = false;
    const gerar: Gerar = async ({ destino }) => {
      if (parar) await new Promise(() => {});
      writeFileSync(destino, "meio mp4");
      if (falhar) throw new Error("quebrou");
    };
    const pastas = { pasta, pastaDeVideos: pasta, pastaDeVozes: pasta };
    estudio = criarEstudio({ roteiros, gerar, ...pastas });
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  const pedir = (chave: string, campos: Record<string, string> = {}, intervalo?: string) => {
    const [metodo, caminho] = chave.split(" ") as [string, string];
    const canais = abrirCanais(pasta);
    const logos = abrirLogos(pasta);
    const consulta = new URLSearchParams();
    const corpo = new URLSearchParams(campos);
    const pedido: Pedido = { roteiros, canais, logos, estudio, consulta, campos: corpo, intervalo };
    const resposta = responder(pedido, metodo, caminho);
    return { ...resposta, corpo: resposta.corpo.toString() };
  };
  const video = async () => {
    writeFileSync(join(pasta, "v.onnx"), "");
    writeFileSync(join(pasta, "v.onnx.json"), "{}");
    const { id } = roteiros.criar({ titulo: "Título", texto: "Um." });
    roteiros.aprovar(id);
    const pedido = estudio.pedir(id, "v");
    if (!parar) await estudio.parado();
    return pedido;
  };

  it("sem voz instalada, avisa e não mostra o botão", () => {
    const { id } = roteiros.criar({ titulo: "T", texto: "Um." });
    roteiros.aprovar(id);
    const { corpo, status } = pedir(`GET /roteiros/${id}/videos`);
    expect(status).toBe(200);
    expect(corpo).toContain("Nenhuma voz instalada.");
    expect(corpo).not.toContain("Pedir vídeo</button>");
    expect(pedir(`POST /roteiros/${id}/videos`).corpo).toContain("não está instalada");
  });

  it("o player recebe o trecho pedido; o download é sempre inteiro", async () => {
    const { id } = await video();
    expect(pedir(`GET /videos/${id}/arquivo`, {}, "bytes=0-3")).toMatchObject({
      status: 206,
      corpo: "meio",
    });
    expect(pedir(`GET /videos/${id}/baixar`, {}, "bytes=0-3")).toMatchObject({
      status: 200,
      corpo: "meio mp4",
    });
  });

  it("não assiste nem baixa o que não está pronto, mesmo com arquivo pela metade", async () => {
    falhar = true;
    const { id } = await video();
    for (const sufixo of ["", "/arquivo", "/baixar"]) {
      expect(pedir(`GET /videos/${id}${sufixo}`).status).toBe(404);
    }
  });

  it("responde 404 quando o arquivo de um pronto sumiu", async () => {
    const { id } = await video();
    rmSync(estudio.caminhoDe(id));
    expect(pedir(`GET /videos/${id}/arquivo`).status).toBe(404);
    expect(pedir(`GET /videos/${id}/baixar`).status).toBe(404);
  });

  it("tentar de novo volta para os vídeos do roteiro", async () => {
    falhar = true;
    const { id, roteiro } = await video();
    expect(pedir(`POST /videos/${id}/tentar`)).toMatchObject({
      status: 303,
      destino: `/roteiros/${roteiro}/videos`,
    });
  });

  it("recusa apagar o que está sendo gerado, mostrando o motivo", async () => {
    parar = true;
    const { id } = await video();
    const resposta = pedir(`POST /videos/${id}/apagar`);
    expect(resposta.status).toBe(409);
    expect(resposta.corpo).toContain("não dá para apagar um vídeo na fila ou sendo gerado");
    expect(resposta.corpo).not.toContain('http-equiv="refresh"');
    expect(pedir("GET /videos").corpo).toContain('http-equiv="refresh"');
    expect(estudio.listar()).toHaveLength(1);
  });

  it("não engole erros que não são de regra", async () => {
    const { id } = await video();
    rmSync(estudio.caminhoDe(id));
    writeFileSync(join(pasta, "videos.json"), "corrompido");
    expect(() => pedir("POST /pronuncia", { escrito: "a", falar: "b" })).not.toThrow();
    writeFileSync(join(pasta, "pronuncia.json"), "corrompido");
    expect(() => pedir("POST /pronuncia", { escrito: "a", falar: "b" })).toThrow(SyntaxError);
  });

  it("mostra o erro de uma entrada incompleta", () => {
    const resposta = pedir("POST /pronuncia", { escrito: "API" });
    expect(resposta.status).toBe(422);
    expect(resposta.corpo).toContain("preencha como se escreve e como se fala");
  });

  it("cadastrar e remover levam de volta ao dicionário", () => {
    const voltar = { status: 303, destino: "/pronuncia" };
    expect(pedir("POST /pronuncia", { escrito: "a", falar: "b" })).toMatchObject(voltar);
    expect(pedir("POST /pronuncia/remover", { escrito: "a" })).toMatchObject(voltar);
    expect(pedir("POST /pronuncia/remover")).toMatchObject(voltar);
  });

  it.each(["GET /videos/nada", "GET /videos/nada/apagar", "POST /pronuncia/outra"])(
    "%s não existe",
    (chave) => {
      expect(pedir(chave).status).toBe(404);
    },
  );

  it("caminho desconhecido de um vídeo existente não existe", async () => {
    const { id } = await video();
    expect(pedir(`GET /videos/${id}/outra`).status).toBe(404);
    expect(pedir(`POST /videos/${id}`).status).toBe(404);
  });
});
