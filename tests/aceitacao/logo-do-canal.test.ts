// Testes de aceitação da spec specs/12-logo-do-canal.md.
// Protegido: só muda com aprovação humana (CODEOWNERS).
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cenaNo, metadados } from "../../src/motor/tecnologia/cena.js";
import { motorDeTecnologia } from "../../src/motor/tecnologia/motor.js";
import type { Plano } from "../../src/motor/tecnologia/plano.js";
import { abrirRoteiros, type Roteiros } from "../../src/roteiro/roteiros.js";
import { criarServidor, escutar } from "../../src/tela/servidor.js";
import { criarEstudio, type Estudio } from "../../src/video/estudio.js";
import { gerador } from "../../src/video/gerar.js";
import { wav } from "../apoio/wav.js";

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const DOIS_MB = 2_000_000;
const pngDe = (bytes: number) => Buffer.concat([PNG, Buffer.alloc(bytes - PNG.length)]);

describe("Logo do canal (aceitação)", () => {
  let pasta: string;
  let roteiros: Roteiros;
  let estudio: Estudio;
  let servidor: Server;
  let base: string;
  let segundosPorFala: number;
  // O que o renderizador (dublê) recebeu, com o conteúdo da logo naquele momento.
  let renderizados: { plano: Plano; logo?: Buffer }[];

  beforeEach(async () => {
    pasta = mkdtempSync(join(tmpdir(), "logo-"));
    writeFileSync(join(pasta, "voz-a.onnx"), "");
    writeFileSync(join(pasta, "voz-a.onnx.json"), "{}");
    segundosPorFala = 5;
    renderizados = [];
    roteiros = abrirRoteiros(pasta);
    const motor = motorDeTecnologia(async (plano, destino) => {
      const logo = plano.logo && readFileSync(plano.logo.origem);
      renderizados.push({ plano, logo });
      writeFileSync(destino, "o mp4");
    });
    const sintetizar = async (_modelo: string, _frase: string, arquivo: string) =>
      writeFileSync(arquivo, wav(segundosPorFala));
    estudio = criarEstudio({
      roteiros,
      gerar: gerador(motor, sintetizar),
      pasta,
      pastaDeVideos: pasta,
      pastaDeVozes: pasta,
    });
    servidor = criarServidor(roteiros, pasta, estudio);
    await escutar(servidor, 0);
    base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  });
  afterEach(async () => {
    await new Promise((feito) => servidor.close(feito));
    rmSync(pasta, { recursive: true, force: true });
  });

  async function enviar(caminho: string, body?: FormData) {
    const resposta = await fetch(base + caminho, {
      method: "POST",
      redirect: "manual",
      headers: { origin: base },
      body,
    });
    return { status: resposta.status, html: await resposta.text() };
  }
  function escolher(conteudo: Buffer, nome = "logo.png") {
    const formulario = new FormData();
    formulario.set("logo", new Blob([new Uint8Array(conteudo)]), nome);
    return enviar("/canais/padrao/logo", formulario);
  }
  const remover = () => enviar("/canais/padrao/logo/remover");
  const guardadas = () => {
    try {
      return readdirSync(join(pasta, "logos"));
    } catch {
      return [];
    }
  };

  async function gerarVideo() {
    const { id } = roteiros.criar({ titulo: "Node", texto: "A API caiu.", canal: "padrao" });
    roteiros.aprovar(id);
    const { id: video } = estudio.pedir(id, "voz-a");
    await estudio.parado();
    expect(estudio.buscar(video).estado).toBe("pronto");
    return { video, ...renderizados.at(-1)! };
  }
  const duracao = (plano: Plano) => metadados(plano).durationInFrames / metadados(plano).fps;

  it("R1. QUANDO escolhe, troca e remove a logo pela tela, DEVE usar a atual", async () => {
    expect((await escolher(PNG)).status).toBe(303);
    expect((await gerarVideo()).logo).toEqual(PNG);
    expect((await escolher(JPG, "nova.jpg")).status).toBe(303);
    expect((await gerarVideo()).logo).toEqual(JPG);
    expect(guardadas()).toEqual(["padrao.jpg"]);
    expect((await remover()).status).toBe(303);
    expect((await gerarVideo()).logo).toBeUndefined();
    expect(guardadas()).toEqual([]);
  });

  it("R2. QUANDO o conteúdo do arquivo não é PNG nem JPG, seja qual for o nome, DEVE recusar", async () => {
    for (const nome of ["logo.png", "logo.jpg", "logo.svg"]) {
      const resposta = await escolher(Buffer.from("<svg></svg>"), nome);
      expect(resposta.status).toBe(422);
      expect(resposta.html).toContain("PNG ou JPG");
    }
    expect(guardadas()).toEqual([]);
  });

  it("R2. QUANDO o arquivo passa de 2 MB, DEVE recusar", async () => {
    for (const bytes of [DOIS_MB + 1, 3 * DOIS_MB]) {
      const resposta = await escolher(pngDe(bytes));
      expect(resposta.status).toBe(422);
      expect(resposta.html).toContain("2 MB");
    }
    expect(guardadas()).toEqual([]);
    expect((await escolher(pngDe(DOIS_MB))).status).toBe(303);
  });

  it("R3. QUANDO o canal tem logo, DEVE durar a narração mais 2 s", async () => {
    await escolher(PNG);
    // 5 s de título e 5 s de frase.
    const { plano } = await gerarVideo();
    expect(duracao(plano)).toBe(12);
    // A tela final começa quando a narração acaba e vai até o último quadro.
    expect(cenaNo(plano, 299).logo).toBeUndefined();
    for (const quadro of [300, 359]) {
      const { titulo, codigo, bloco, legenda, logo } = cenaNo(plano, quadro);
      expect(logo).toBeDefined();
      expect([titulo, codigo, bloco, legenda]).toEqual([undefined, undefined, undefined, undefined]);
    }
    expect(plano.audios.every((audio) => audio.de < 300)).toBe(true);
  });

  it("R4. QUANDO o canal não tem logo, DEVE durar o mesmo de hoje", async () => {
    const { plano } = await gerarVideo();
    expect(duracao(plano)).toBe(10);
    expect(cenaNo(plano, 299).logo).toBeUndefined();
  });

  it("R5. QUANDO a logo é trocada ou removida, DEVE manter os vídeos já gerados", async () => {
    await escolher(PNG);
    const { video } = await gerarVideo();
    const antes = readFileSync(estudio.caminhoDe(video));
    await escolher(JPG);
    await remover();
    expect(readFileSync(estudio.caminhoDe(video))).toEqual(antes);
    expect(renderizados).toHaveLength(1);
  });

  it("R6. QUANDO a narração tem 60 s e há logo, DEVE gerar o vídeo de 62 s", async () => {
    await escolher(PNG);
    segundosPorFala = 30;
    expect(duracao((await gerarVideo()).plano)).toBe(62);
  });
});
