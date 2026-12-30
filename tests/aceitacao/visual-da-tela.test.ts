// Testes de aceitação da spec specs/14-visual-da-tela.md.
// Protegido: só muda com aprovação humana (CODEOWNERS).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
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

describe("Visual da tela (aceitação)", () => {
  let pasta: string;
  let roteiros: Roteiros;
  let estudio: Estudio;
  let youtube: YouTube;
  let servidor: Server;
  let base: string;

  beforeEach(async () => {
    pasta = mkdtempSync(join(tmpdir(), "visual-"));
    writeFileSync(join(pasta, "voz-a.onnx"), "");
    writeFileSync(join(pasta, "voz-a.onnx.json"), "{}");
    mkdirSync(join(pasta, "youtube"));
    const cliente = { installed: { client_id: "meu-app", client_secret: "segredo-do-app" } };
    writeFileSync(join(pasta, "youtube", "cliente.json"), JSON.stringify(cliente));
    roteiros = abrirRoteiros(pasta);
    const pastas = { pasta, pastaDeVideos: pasta, pastaDeVozes: pasta };
    const gerar = async ({ destino }: { destino: string }) => writeFileSync(destino, "o mp4");
    estudio = criarEstudio({ roteiros, gerar, ...pastas });
    youtube = criarYouTube({ estudio, buscar: googleDeMentira().buscar });
    servidor = criarServidor(roteiros, pasta, estudio, youtube);
    await escutar(servidor, 0);
    base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  });
  afterEach(async () => {
    await new Promise((feito) => servidor.close(feito));
    rmSync(pasta, { recursive: true, force: true });
  });

  const ver = async (caminho: string) => (await fetch(base + caminho)).text();
  const enviar = async (caminho: string, campos: Record<string, string> = {}) => {
    const resposta = await fetch(base + caminho, {
      method: "POST",
      redirect: "manual",
      headers: { origin: base },
      body: new URLSearchParams(campos),
    });
    return resposta.text();
  };
  const criar = (titulo = "Node", texto = "A API caiu.") => roteiros.criar({ titulo, texto });
  const aprovado = () => roteiros.aprovar(criar().id);

  async function videoPronto(roteiro: string) {
    const { id } = estudio.pedir(roteiro, "voz-a");
    await estudio.parado();
    return id;
  }
  async function conectar() {
    const html = await enviar("/youtube/conectar", { canal: "padrao" });
    const link = /href="(https:\/\/accounts\.google\.com[^"]+)"/.exec(html)![1]!;
    const estado = new URL(link.replaceAll("&amp;", "&")).searchParams.get("state")!;
    await ver(`/youtube/retorno?code=codigo&state=${estado}`);
  }

  const marcados = (html: string) =>
    [...html.matchAll(/<a[^>]*aria-current="page"[^>]*>([^<]*)<\/a>/g)].map((m) => m[1]);
  // O que está dentro do botão principal de cada cartão.
  const principais = (html: string) =>
    [...html.matchAll(/<a class="botao principal" href="([^"]+)">([^<]*)<\/a>/g)].map((m) => [
      m[2],
      m[1],
    ]);

  it("R1. QUANDO a tela carrega o estilo, DEVE usar o tema escuro com as cores dos vídeos", async () => {
    const css = await ver("/estilo.css");
    for (const cor of ["#0d1117", "#161b22", "#e6edf3", "#3fb950"]) expect(css).toContain(cor);
    expect(css).not.toMatch(/url\(|@import|https?:/);
  });

  it("R2. QUANDO uma página abre, DEVE marcar no menu a seção atual", async () => {
    const rascunho = criar().id;
    const arquivado = roteiros.arquivar(criar().id).id;
    const roteiro = aprovado().id;
    const video = await videoPronto(roteiro);
    await conectar();
    const paginas: [string, string][] = [
      ["/", "Roteiros"],
      [`/roteiros/${rascunho}`, "Roteiros"],
      [`/roteiros/${rascunho}/revisao`, "Roteiros"],
      ["/arquivados", "Arquivados"],
      [`/roteiros/${arquivado}`, "Arquivados"],
      ["/roteiros/novo", "Novo roteiro"],
      ["/videos", "Vídeos"],
      [`/roteiros/${roteiro}/videos`, "Vídeos"],
      [`/videos/${video}`, "Vídeos"],
      [`/videos/${video}/apagar`, "Vídeos"],
      [`/videos/${video}/youtube`, "Vídeos"],
      ["/pronuncia", "Pronúncia"],
      ["/youtube", "YouTube"],
      ["/tenants", "Tenants"],
    ];
    for (const [caminho, secao] of paginas) {
      const html = await ver(caminho);
      expect([caminho, marcados(html)]).toEqual([caminho, [secao]]);
      for (const [, nome] of paginas) expect(html).toContain(`>${nome}</a>`);
    }
    expect(marcados(await ver("/nada"))).toEqual([]);
  });

  it("R3. QUANDO um roteiro tem 2 vídeos e 1 enviado, DEVE mostrar os dois números", async () => {
    const { id } = aprovado();
    const primeiro = await videoPronto(id);
    await videoPronto(id);
    await conectar();
    await enviar(`/videos/${primeiro}/youtube`);
    await youtube.parado();

    const html = await ver("/");
    expect(html).toContain("2 vídeos");
    expect(html).toContain("1 no YouTube");
    expect(html).toContain("Padrão / Padrão");
    expect(html).toContain("Estado: aprovado");
    // O título entra na narração, mas a contagem é a mesma do formulário.
    expect(html).toContain("3 palavras · duração estimada: 2 s");
  });

  it('R4. QUANDO o roteiro é rascunho, DEVE destacar "Revisar" e não oferecer gerar vídeo', async () => {
    const { id } = criar();
    const html = await ver("/");
    expect(principais(html)).toEqual([["Revisar", `/roteiros/${id}/revisao`]]);
    expect(html).not.toContain("Gerar vídeo");
  });

  it('R4. QUANDO o roteiro é aprovado, DEVE destacar "Gerar vídeo"', async () => {
    const { id } = aprovado();
    expect(principais(await ver("/"))).toEqual([["Gerar vídeo", `/roteiros/${id}/videos`]]);
    // Abrir a página de vídeos não gera nada sozinho.
    expect(await ver(`/roteiros/${id}/videos`)).toContain(">Pedir vídeo</button>");
    expect(estudio.listar()).toEqual([]);
  });

  it("R6. QUANDO o texto passa do limite, DEVE dizer isso por escrito", async () => {
    criar("Longo", Array(151).fill("palavra").join(" "));
    expect(await ver("/")).toContain("acima do limite de 150 palavras");
  });
});
