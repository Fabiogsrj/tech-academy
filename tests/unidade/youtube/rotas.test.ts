import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { responderYouTube } from "../../../src/tela/rotasDoYouTube.js";
import { abrirRoteiros } from "../../../src/roteiro/roteiros.js";
import { criarEstudio } from "../../../src/video/estudio.js";
import { criarYouTube, type YouTube } from "../../../src/youtube/youtube.js";
import { abrirCanais } from "../../../src/canal/canais.js";
import { abrirGuardado } from "../../../src/youtube/guardado.js";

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

describe("conexão por canal", () => {
  let pasta: string;
  let youtube: YouTube;
  beforeEach(() => {
    pasta = mkdtempSync(join(tmpdir(), "rotas-canal-"));
    const roteiros = abrirRoteiros(pasta);
    youtube = criarYouTube({ estudio: criarEstudio({ roteiros, pasta, gerar: async () => {} }) });
    mkdirSync(join(pasta, "youtube"));
    const cliente = { installed: { client_id: "a", client_secret: "b" } };
    writeFileSync(join(pasta, "youtube", "cliente.json"), JSON.stringify(cliente));
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  const pedir = async (chave: string, campos = {}, consulta = {}) => {
    const [metodo, caminho] = chave.split(" ") as [string, string];
    const pedido = {
      youtube,
      campos: new URLSearchParams(campos),
      consulta: new URLSearchParams(consulta),
      origem: "http://127.0.0.1:1",
    };
    const resposta = await responderYouTube(pedido, metodo, caminho)!;
    return { status: resposta.status, html: resposta.corpo.toString() };
  };
  const autorizar = () => abrirGuardado(pasta).autorizar("padrao", "r");

  it.each(["/youtube/conectar", "/youtube/desconectar"])(
    "%s sem canal ou com canal que não existe é recusado",
    async (caminho) => {
      for (const campos of [{}, { canal: "../x" }]) {
        const { status, html } = await pedir(`POST ${caminho}`, campos);
        expect(status).toBe(409);
        expect(html).toContain("canal não encontrado");
      }
    },
  );

  it("só avisa para conectar o canal pedido que não está conectado", async () => {
    const aviso = "Conecte o canal Padrão / Padrão";
    expect((await pedir("GET /youtube")).html).not.toContain(aviso);
    expect((await pedir("GET /youtube", {}, { canal: "x" })).html).not.toContain("Conecte o canal");
    expect((await pedir("GET /youtube", {}, { canal: "padrao" })).html).toContain(aviso);
    autorizar();
    expect((await pedir("GET /youtube", {}, { canal: "padrao" })).html).not.toContain(aviso);
  });

  it("o link do Google aparece só no canal pedido", async () => {
    abrirCanais(pasta).criarCanal("padrao", "Outro");
    const { html } = await pedir("POST /youtube/conectar", { canal: "padrao" });
    expect(html.match(/accounts\.google\.com/g)).toHaveLength(1);
    expect(html.match(/>Conectar canal</g)).toHaveLength(1);
  });

  it("desconectar outro canal não cancela a autorização pedida", async () => {
    const outro = abrirCanais(pasta).criarCanal("padrao", "Outro").id;
    const estado = new URL(youtube.conectar("padrao", "http://127.0.0.1:1/r")).searchParams.get(
      "state",
    )!;
    youtube.desconectar(outro);
    // O pedido continua valendo: a recusa é pela falta do código, não do pedido.
    await expect(youtube.concluir(new URLSearchParams({ state: estado }))).rejects.toThrow(
      "não foi autorizado",
    );
  });
});
