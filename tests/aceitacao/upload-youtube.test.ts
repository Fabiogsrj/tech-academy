// Testes de aceitação da spec specs/10-upload-youtube.md.
// Protegido: só muda com aprovação humana (CODEOWNERS).
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { abrirRoteiros, type Roteiros } from "../../src/roteiro/roteiros.js";
import { criarServidor, escutar } from "../../src/tela/servidor.js";
import { criarEstudio, type Estudio } from "../../src/video/estudio.js";
import { criarYouTube, type YouTube } from "../../src/youtube/youtube.js";
import { googleDeMentira } from "../apoio/google.js";

describe("Envio para o YouTube (aceitação)", () => {
  let pasta: string;
  let roteiros: Roteiros;
  let estudio: Estudio;
  let youtube: YouTube;
  let google: ReturnType<typeof googleDeMentira>;
  let servidor: Server;
  let base: string;

  const autorizacao = () => join(pasta, "youtube", "autorizacao.json");

  async function subir() {
    const pastas = { pasta, pastaDeVideos: pasta, pastaDeVozes: pasta };
    const gerar = async ({ destino }: { destino: string }) => writeFileSync(destino, "o mp4");
    estudio = criarEstudio({ roteiros, gerar, ...pastas });
    youtube = criarYouTube({ estudio, buscar: google.buscar });
    servidor = criarServidor(roteiros, pasta, estudio, youtube);
    await escutar(servidor, 0);
    base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  }
  const descer = () => new Promise((feito) => servidor.close(feito));

  beforeEach(async () => {
    pasta = mkdtempSync(join(tmpdir(), "youtube-"));
    roteiros = abrirRoteiros(pasta);
    writeFileSync(join(pasta, "voz-a.onnx"), "");
    writeFileSync(join(pasta, "voz-a.onnx.json"), "{}");
    mkdirSync(join(pasta, "youtube"));
    const cliente = { installed: { client_id: "meu-app", client_secret: "segredo-do-app" } };
    writeFileSync(join(pasta, "youtube", "cliente.json"), JSON.stringify(cliente));
    google = googleDeMentira();
    await subir();
  });
  afterEach(async () => {
    await descer();
    rmSync(pasta, { recursive: true, force: true });
  });

  const ver = async (caminho: string) => {
    const resposta = await fetch(base + caminho, { redirect: "manual" });
    const destino = resposta.headers.get("location");
    return { status: resposta.status, destino, html: await resposta.text() };
  };
  const enviar = async (caminho: string, campos: Record<string, string> = {}) => {
    const resposta = await fetch(base + caminho, {
      method: "POST",
      redirect: "manual",
      headers: { origin: base },
      body: new URLSearchParams(campos),
    });
    const destino = resposta.headers.get("location");
    return { status: resposta.status, destino, html: await resposta.text() };
  };

  // Abre a página do Google e devolve o endereço pedido a ele.
  async function pedirConexao(): Promise<URL> {
    const { html } = await enviar("/youtube/conectar", { canal: "padrao" });
    const link = /href="(https:\/\/accounts\.google\.com[^"]+)"/.exec(html)![1]!;
    return new URL(link.replaceAll("&amp;", "&"));
  }
  async function conectar() {
    const estado = (await pedirConexao()).searchParams.get("state")!;
    return ver(`/youtube/retorno?code=codigo&state=${estado}`);
  }

  async function videoPronto(titulo = "Node", texto = "A API caiu.", fonte?: string) {
    const { id } = roteiros.criar({ titulo, texto, fonte });
    roteiros.aprovar(id);
    const video = estudio.pedir(id, "voz-a");
    await estudio.parado();
    return { video: video.id, roteiro: id };
  }
  async function mandar(video: string, campos: Record<string, string> = {}) {
    const resposta = await enviar(`/videos/${video}/youtube`, campos);
    await youtube.parado();
    return resposta;
  }
  const lista = async () => (await ver("/videos")).html;

  it("R1. QUANDO conecta o canal, DEVE pedir só a permissão de enviar vídeos", async () => {
    const url = await pedirConexao();
    expect(url.searchParams.get("scope")).toBe("https://www.googleapis.com/auth/youtube.upload");
    expect(url.searchParams.get("redirect_uri")).toBe(`${base}/youtube/retorno`);
  });

  it("R1. QUANDO a resposta de autorização não corresponde ao pedido feito, DEVE recusar", async () => {
    const semPedido = await ver("/youtube/retorno?code=codigo&state=inventado");
    expect(semPedido.status).toBe(409);
    await pedirConexao();
    const trocado = await ver("/youtube/retorno?code=codigo&state=inventado");
    expect(trocado.status).toBe(409);
    expect(trocado.html).toContain("não corresponde ao pedido");
    expect(existsSync(autorizacao())).toBe(false);
    expect(google.chamadas).toEqual([]);
  });

  it("R2. QUANDO conecta, DEVE guardar a autorização só para o dono, sem mostrá-la", async () => {
    expect((await conectar()).destino).toBe("/youtube");
    expect(statSync(autorizacao()).mode & 0o777).toBe(0o600);
    expect((await ver("/youtube")).html).not.toContain("segredo");
  });

  it("R3. QUANDO o vídeo não está pronto, DEVE não permitir enviar", async () => {
    await conectar();
    const { id } = roteiros.criar({ titulo: "T", texto: "Um." });
    roteiros.aprovar(id);
    estudio = criarEstudio({ roteiros, pasta, pastaDeVozes: pasta, gerar: () => new Promise(() => {}) });
    const video = estudio.pedir(id, "voz-a").id;

    expect(await lista()).not.toContain("Enviar ao YouTube");
    expect((await ver(`/videos/${video}/youtube`)).status).toBe(409);
    expect((await mandar(video)).status).toBe(409);
    expect(google.pedidos()).toEqual([]);
  });

  it("R3. QUANDO o vídeo está pronto, DEVE confirmar título e descrição antes de enviar", async () => {
    await conectar();
    const { video } = await videoPronto();
    expect(await lista()).toContain("Enviar ao YouTube</button>");
    const { html } = await ver(`/videos/${video}/youtube`);
    expect(html).toContain("Node");
    expect(html).toContain("A API caiu.");
    expect(google.pedidos()).toEqual([]);
  });

  it("R4. QUANDO um vídeo é enviado, DEVE pedir visibilidade privada", async () => {
    await conectar();
    await mandar((await videoPronto()).video);
    expect(google.pedidos()[0].status.privacyStatus).toBe("private");
  });

  it("R5. QUANDO o roteiro tem fonte, DEVE terminar a descrição com \"Fonte: <link>\"", async () => {
    await conectar();
    await mandar((await videoPronto("O `npm`", "Use `npm ci`.", "https://exemplo.dev/a")).video);
    expect(google.pedidos()[0].snippet).toEqual({
      title: "O npm",
      description: "Use npm ci.\n\nFonte: https://exemplo.dev/a",
    });
  });

  it('R5. QUANDO o título ou o texto tem "<" ou ">", DEVE removê-los', async () => {
    await conectar();
    await mandar((await videoPronto("<b> em HTML", "Se a > b, a < c.")).video);
    expect(google.pedidos()[0].snippet).toEqual({
      title: "b em HTML",
      description: "Se a  b, a  c.",
    });
  });

  it("R6. QUANDO o roteiro é editado depois do vídeo, DEVE enviar o conteúdo antigo", async () => {
    await conectar();
    const { video, roteiro } = await videoPronto("Antigo", "Texto antigo.");
    roteiros.editar(roteiro, { titulo: "Novo", texto: "Texto novo.", fonte: "http://nova" });
    await mandar(video);
    expect(google.pedidos()[0].snippet).toEqual({ title: "Antigo", description: "Texto antigo." });
  });

  it("R7. QUANDO envia, DEVE declarar que não é para crianças nem sintético", async () => {
    await conectar();
    await mandar((await videoPronto()).video);
    expect(google.pedidos()[0].status).toMatchObject({
      selfDeclaredMadeForKids: false,
      containsSyntheticMedia: false,
    });
  });

  it("R8. QUANDO o envio anda e termina, DEVE mostrar enviando e depois o link no Studio", async () => {
    await conectar();
    const { video } = await videoPronto();
    let liberar!: () => void;
    google.opcoes.segurar = new Promise((feito) => (liberar = feito));
    await enviar(`/videos/${video}/youtube`);
    const andando = await lista();
    expect(andando).toContain("YouTube: enviando");
    expect(andando).toContain('http-equiv="refresh"');

    liberar();
    await youtube.parado();
    const pronto = await lista();
    expect(pronto).toContain("YouTube: enviado");
    expect(pronto).toContain('href="https://studio.youtube.com/video/yt-1/edit"');
  });

  it("R8. QUANDO o YouTube recusa o envio, DEVE mostrar falhou com o motivo", async () => {
    await conectar();
    google.opcoes.recusa = "cota de envios esgotada";
    await mandar((await videoPronto()).video);
    const html = await lista();
    expect(html).toContain("YouTube: falhou");
    expect(html).toContain("cota de envios esgotada");
    expect(google.pedidos()).toHaveLength(1);
  });

  it("R8. QUANDO o sistema reinicia durante um envio, DEVE mostrar falhou e avisar para conferir o canal", async () => {
    await conectar();
    const { video } = await videoPronto();
    google.opcoes.segurar = new Promise(() => {});
    await enviar(`/videos/${video}/youtube`);

    await descer();
    await subir();
    youtube.retomar();
    const html = await lista();
    expect(html).toContain("YouTube: falhou");
    expect(html).toContain("confira o canal");
    expect(google.pedidos()).toHaveLength(1);
  });

  it("R9. QUANDO o vídeo já foi enviado, DEVE exigir confirmar outra cópia", async () => {
    await conectar();
    const { video } = await videoPronto();
    await mandar(video);
    expect((await ver(`/videos/${video}/youtube`)).html).toContain('name="copia"');
    const semConfirmar = await mandar(video);
    expect(semConfirmar.status).toBe(409);
    expect(google.pedidos()).toHaveLength(1);

    await mandar(video, { copia: "sim" });
    expect(google.pedidos()).toHaveLength(2);
  });

  it("R10. QUANDO não há autorização, DEVE levar a conectar", async () => {
    const { video } = await videoPronto();
    expect((await ver(`/videos/${video}/youtube`)).destino).toBe("/youtube?canal=padrao");
    expect((await mandar(video)).destino).toBe("/youtube?canal=padrao");
    expect(google.pedidos()).toEqual([]);
  });

  it("R10. QUANDO o Google recusa a autorização guardada, DEVE pedir para conectar", async () => {
    await conectar();
    const { video } = await videoPronto();
    google.opcoes.autorizacaoRecusada = true;
    await mandar(video);
    const html = await lista();
    expect(html).toContain("conecte o canal de novo");
    expect(html).toContain('<a href="/youtube?canal=padrao">Conectar o canal</a>');
    expect(existsSync(autorizacao())).toBe(false);
  });

  it("R11. QUANDO desconecta pela tela, DEVE apagar a autorização guardada", async () => {
    await conectar();
    expect((await ver("/youtube")).html).toContain("Desconectar</button>");
    expect((await enviar("/youtube/desconectar", { canal: "padrao" })).destino).toBe("/youtube");
    expect(existsSync(autorizacao())).toBe(false);
    expect((await ver("/youtube")).html).not.toContain("Desconectar</button>");
  });
});
