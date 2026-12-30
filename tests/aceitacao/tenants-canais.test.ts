// Testes de aceitação da spec specs/11-tenants-canais.md.
// Protegido: só muda com aprovação humana (CODEOWNERS).
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { abrirCanais, type Canais } from "../../src/canal/canais.js";
import { abrirRoteiros, type Roteiros } from "../../src/roteiro/roteiros.js";
import { criarServidor, escutar } from "../../src/tela/servidor.js";
import { criarEstudio, type Estudio } from "../../src/video/estudio.js";
import { criarYouTube, type YouTube } from "../../src/youtube/youtube.js";
import { googleDeMentira } from "../apoio/google.js";

describe("Tenants e canais (aceitação)", () => {
  let pasta: string;
  let roteiros: Roteiros;
  let canais: Canais;
  let estudio: Estudio;
  let youtube: YouTube;
  let google: ReturnType<typeof googleDeMentira>;
  let servidor: Server;
  let base: string;

  async function subir() {
    roteiros = abrirRoteiros(pasta);
    canais = abrirCanais(pasta);
    const pastas = { pasta, pastaDeVideos: pasta, pastaDeVozes: pasta };
    const gerar = async ({ destino }: { destino: string }) => writeFileSync(destino, "o mp4");
    estudio = criarEstudio({ roteiros, gerar, ...pastas });
    youtube = criarYouTube({ estudio, buscar: google.buscar });
    servidor = criarServidor(roteiros, pasta, estudio, youtube);
    await escutar(servidor, 0);
    base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  }

  beforeEach(async () => {
    pasta = mkdtempSync(join(tmpdir(), "canais-"));
    writeFileSync(join(pasta, "voz-a.onnx"), "");
    writeFileSync(join(pasta, "voz-a.onnx.json"), "{}");
    mkdirSync(join(pasta, "youtube"));
    const cliente = { installed: { client_id: "meu-app", client_secret: "segredo-do-app" } };
    writeFileSync(join(pasta, "youtube", "cliente.json"), JSON.stringify(cliente));
    google = googleDeMentira();
    await subir();
  });
  afterEach(async () => {
    await new Promise((feito) => servidor.close(feito));
    rmSync(pasta, { recursive: true, force: true });
  });

  const responder = async (resposta: Response) => ({
    status: resposta.status,
    destino: resposta.headers.get("location"),
    html: await resposta.text(),
  });
  const ver = async (caminho: string) =>
    responder(await fetch(base + caminho, { redirect: "manual" }));
  const enviar = async (caminho: string, campos: Record<string, string> = {}) =>
    responder(
      await fetch(base + caminho, {
        method: "POST",
        redirect: "manual",
        headers: { origin: base },
        body: new URLSearchParams(campos),
      }),
    );

  async function conectar(canal: string) {
    const { html } = await enviar("/youtube/conectar", { canal });
    const link = /href="(https:\/\/accounts\.google\.com[^"]+)"/.exec(html)![1]!;
    const estado = new URL(link.replaceAll("&amp;", "&")).searchParams.get("state")!;
    return ver(`/youtube/retorno?code=codigo&state=${estado}`);
  }
  const outroCanal = () => canais.criarTenant("Acme", "Acme Dev").canais[0]!.id;
  async function videoPronto(canal: string) {
    const { id } = roteiros.criar({ titulo: "Node", texto: "A API caiu.", canal });
    roteiros.aprovar(id);
    const video = estudio.pedir(id, "voz-a");
    await estudio.parado();
    return { roteiro: id, video: video.id };
  }
  async function mandar(video: string) {
    const resposta = await enviar(`/videos/${video}/youtube`);
    await youtube.parado();
    return resposta;
  }

  it("R1. QUANDO o nome está vazio ou passa de 60 caracteres, DEVE recusar", async () => {
    for (const nome of ["", "   ", "a".repeat(61)]) {
      expect((await enviar("/tenants", { nome, canal: "Canal" })).status).toBe(422);
      expect((await enviar("/tenants", { nome: "Acme", canal: nome })).status).toBe(422);
      expect((await enviar("/tenants/padrao", { nome })).status).toBe(422);
      expect((await enviar("/tenants/padrao/canais", { nome })).status).toBe(422);
      expect((await enviar("/canais/padrao", { nome })).status).toBe(422);
    }
    expect(canais.listar()).toHaveLength(1);
    expect((await enviar("/tenants", { nome: "a".repeat(60), canal: "C" })).status).toBe(303);
  });

  it("R1. QUANDO cria e renomeia pela tela, DEVE mostrar os nomes novos", async () => {
    await enviar("/tenants", { nome: "Acme", canal: "Acme Dev" });
    const tenant = canais.listar()[1]!;
    await enviar(`/tenants/${tenant.id}`, { nome: "Beta" });
    await enviar(`/tenants/${tenant.id}/canais`, { nome: "Segundo" });
    await enviar(`/canais/${tenant.canais[0]!.id}`, { nome: "Primeiro" });
    expect(canais.todos().slice(1).map((c) => [c.tenant, c.nome])).toEqual([
      ["Beta", "Primeiro"],
      ["Beta", "Segundo"],
    ]);
    const { html } = await ver("/tenants");
    expect(html).toContain('value="Beta"');
    expect(html).toContain('value="Segundo"');
  });

  it("R2. QUANDO o nome já existe, sem diferenciar maiúsculas, DEVE recusar", async () => {
    expect((await enviar("/tenants", { nome: "PADRÃO", canal: "C" })).status).toBe(422);
    expect((await enviar("/tenants/padrao/canais", { nome: "padrão" })).status).toBe(422);
    // O mesmo nome de canal em outro tenant pode.
    expect((await enviar("/tenants", { nome: "Acme", canal: "Padrão" })).status).toBe(303);
    expect(canais.listar()).toHaveLength(2);
  });

  it("R3. QUANDO o roteiro é criado sem canal, DEVE recusar", async () => {
    const semCanal: Record<string, string>[] = [{}, { canal: "" }, { canal: "inventado" }];
    for (const campos of semCanal) {
      const resposta = await enviar("/roteiros", { titulo: "T", texto: "Um.", ...campos });
      expect(resposta.status).toBe(422);
      expect(resposta.html).toContain("canal");
    }
    expect(roteiros.listar()).toEqual([]);
  });

  it("R4. QUANDO o canal de um roteiro aprovado é trocado, DEVE voltar a rascunho", async () => {
    const canal = outroCanal();
    const { id } = roteiros.criar({ titulo: "T", texto: "Um.", canal: "padrao" });
    roteiros.aprovar(id);
    await enviar(`/roteiros/${id}`, { titulo: "T", texto: "Um.", canal: "padrao" });
    expect(roteiros.buscar(id).estado).toBe("aprovado");
    await enviar(`/roteiros/${id}`, { titulo: "T", texto: "Um.", canal });
    expect(roteiros.buscar(id)).toMatchObject({ canal, estado: "rascunho" });
  });

  it("R5. QUANDO filtra a lista, DEVE mostrar tenant e canal só dos escolhidos", async () => {
    const canal = outroCanal();
    const acme = canais.listar()[1]!.id;
    roteiros.criar({ titulo: "Do padrão", texto: "Um.", canal: "padrao" });
    roteiros.criar({ titulo: "Da acme", texto: "Um.", canal });
    const tudo = (await ver("/")).html;
    expect(tudo).toContain("Padrão / Padrão");
    expect(tudo).toContain("Acme / Acme Dev");
    for (const filtro of [`tenant=${acme}`, `canal=${canal}`]) {
      const { html } = await ver(`/?${filtro}`);
      expect(html).toContain("Da acme");
      expect(html).not.toContain("Do padrão");
    }
  });

  it("R6. QUANDO um canal é desconectado, DEVE manter a conexão dos outros", async () => {
    const canal = outroCanal();
    await conectar("padrao");
    await conectar(canal);
    await enviar("/youtube/desconectar", { canal });
    expect(youtube.conectado("padrao")).toBe(true);
    expect(youtube.conectado(canal)).toBe(false);
  });

  it("R7. QUANDO o canal do vídeo não está conectado, DEVE pedir para conectar esse canal, sem enviar por outro", async () => {
    const canal = outroCanal();
    await conectar("padrao");
    const { video, roteiro } = await videoPronto(canal);
    // O roteiro muda para o canal conectado: o vídeo continua no dele.
    roteiros.editar(roteiro, { titulo: "Node", texto: "A API caiu.", canal: "padrao" });

    for (const resposta of [await ver(`/videos/${video}/youtube`), await mandar(video)]) {
      expect(resposta.destino).toBe(`/youtube?canal=${canal}`);
    }
    expect((await ver(`/youtube?canal=${canal}`)).html).toContain(
      "Conecte o canal Acme / Acme Dev",
    );
    expect(google.pedidos()).toEqual([]);

    await conectar(canal);
    await mandar(video);
    expect(google.pedidos()).toHaveLength(1);
  });

  it("R8. QUANDO confirma o envio, DEVE mostrar o tenant e o canal", async () => {
    const canal = outroCanal();
    await conectar(canal);
    const { html } = await ver(`/videos/${(await videoPronto(canal)).video}/youtube`);
    expect(html).toContain("Tenant: Acme");
    expect(html).toContain("Canal: Acme Dev");
  });

  it("R9. QUANDO abre a tela de conexão, DEVE avisar que o canal autorizado não é conferido", async () => {
    const { html } = await ver("/youtube");
    expect(html).toContain("não consegue conferir qual canal do YouTube foi autorizado");
    expect(html).toContain("primeiro envio");
  });

  it("R10. QUANDO o sistema sobe com dados antigos, DEVE mantê-los, agora no canal \"Padrão\", sem pedir nova autorização", async () => {
    const roteiro = { id: "r1", titulo: "Antigo", texto: "Um.", estado: "aprovado" };
    const conteudo = { titulo: "Antigo", texto: "Um." };
    const video = { id: "v1", roteiro: "r1", voz: "voz-a", pedidoEm: "2026-12-01T00:00:00Z" };
    const gravar = (nome: string, dados: unknown) =>
      writeFileSync(join(pasta, nome), JSON.stringify(dados));
    gravar("roteiros.json", { versao: 1, roteiros: [roteiro] });
    gravar("videos.json", { versao: 1, videos: [{ ...video, estado: "pronto", conteudo }] });
    gravar("youtube/autorizacao.json", { versao: 1, renovacao: "antiga" });
    writeFileSync(join(pasta, "v1.mp4"), "mp4 antigo");
    const antes = readFileSync(join(pasta, "roteiros.json"), "utf8");

    expect((await ver("/")).html).toContain("Padrão / Padrão");
    expect((await ver("/videos/v1/youtube")).html).toContain("Canal: Padrão");
    await mandar("v1");
    expect(google.pedidos()).toHaveLength(1);
    expect(google.chamadas[0]!.corpo).toContain("refresh_token=antiga");
    expect(roteiros.buscar("r1")).toMatchObject(roteiro);
    expect(readFileSync(join(pasta, "roteiros.json"), "utf8")).toBe(antes);
  });

  it("R11. QUANDO se olha a tela de tenants, DEVE não haver como apagar", async () => {
    const { html } = await ver("/tenants");
    expect(html).not.toMatch(/apagar|excluir|remover/i);
    expect((await enviar("/tenants/padrao/apagar")).status).toBe(404);
    expect((await enviar("/canais/padrao/apagar")).status).toBe(404);
    expect(existsSync(join(pasta, "tenants.json"))).toBe(false);
  });
});
