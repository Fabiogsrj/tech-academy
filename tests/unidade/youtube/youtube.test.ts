import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { abrirRoteiros, type Roteiros } from "../../../src/roteiro/roteiros.js";
import { criarEstudio, type Estudio } from "../../../src/video/estudio.js";
import { abrirVideos, type Video } from "../../../src/video/videos.js";
import { paraOYouTube } from "../../../src/youtube/conteudo.js";
import { AutorizacaoRecusada } from "../../../src/youtube/erros.js";
import { criarGoogle, ESCOPO, urlDeAutorizacao } from "../../../src/youtube/google.js";
import { abrirGuardado } from "../../../src/youtube/guardado.js";
import { criarYouTube, REINICIADO_NO_ENVIO } from "../../../src/youtube/youtube.js";
import { googleDeMentira } from "../../apoio/google.js";

const cliente = { id: "app", segredo: "s" };
const pedido = { retorno: "http://127.0.0.1:1/youtube/retorno", estado: "e", verificador: "v" };
const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status });
// Um Google que dá as respostas na ordem.
const comRespostas = (...respostas: (Response | Error)[]) => {
  const buscar = vi.fn(async () => {
    const resposta = respostas.shift()!;
    if (resposta instanceof Error) throw resposta;
    return resposta;
  });
  return { buscar, google: criarGoogle(buscar as unknown as typeof fetch) };
};

describe("título e descrição", () => {
  it("sem fonte, a descrição é só o texto", () => {
    expect(paraOYouTube({ titulo: "`a`", texto: "`b` c" })).toEqual({
      titulo: "a",
      descricao: "b c",
    });
  });

  it("tira < e > também da fonte", () => {
    const { descricao } = paraOYouTube({ titulo: "T", texto: "x", fonte: "<http://a>" });
    expect(descricao).toBe("x\n\nFonte: http://a");
  });
});

describe("chamadas ao Google", () => {
  it("pede autorização que dura, com PKCE", () => {
    const url = new URL(urlDeAutorizacao(cliente, pedido));
    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: "app",
      redirect_uri: pedido.retorno,
      response_type: "code",
      scope: ESCOPO,
      state: "e",
      // SHA-256 de "v" em base64url.
      code_challenge: "TJRIXgwhrmxBzh3-e2v6zupato5AokdvUCCOUm9QYIA",
      code_challenge_method: "S256",
      access_type: "offline",
      prompt: "consent",
    });
  });

  it("troca o código mandando o verificador e o segredo", async () => {
    const { google, buscar } = comRespostas(json({ refresh_token: "r", scope: `x ${ESCOPO}` }));
    await expect(google.autorizar(cliente, "c", pedido)).resolves.toBe("r");
    const [url, init] = buscar.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://oauth2.googleapis.com/token");
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ "content-type": "application/x-www-form-urlencoded" });
    expect(Object.fromEntries(new URLSearchParams(init.body as string))).toEqual({
      client_id: "app",
      client_secret: "s",
      grant_type: "authorization_code",
      code: "c",
      code_verifier: "v",
      redirect_uri: pedido.retorno,
    });
  });

  it.each([
    [{ scope: ESCOPO }],
    [{ refresh_token: "r", scope: "outra" }],
    [{ refresh_token: "r" }],
  ])("recusa autorização incompleta %j", async (corpo) => {
    const { google } = comRespostas(json(corpo));
    await expect(google.autorizar(cliente, "c", pedido)).rejects.toThrow("permissão de enviar");
  });

  it.each([
    [json({ error: { message: "com mensagem" } }, 400), "com mensagem"],
    [json({ error: "invalid_client", error_description: "descrito" }, 401), "descrito"],
    [json({ error: "invalid_request" }, 400), "invalid_request"],
    [new Response("<html>", { status: 500 }), "erro 500"],
    [json(null, 503), "erro 503"],
  ])("mostra o motivo da recusa", async (resposta, motivo) => {
    const { google } = comRespostas(resposta);
    await expect(google.autorizar(cliente, "c", pedido)).rejects.toThrow(motivo);
  });

  it.each([
    [{ error: "invalid_grant" }],
    [{ error: "invalid_grant", error_description: "Token has been expired or revoked." }],
    [{ error: "x", error_description: "Token Expired" }],
  ])("autorização vencida pede para conectar: %j", async (corpo) => {
    const { google } = comRespostas(json(corpo, 400));
    await expect(google.acesso(cliente, "r")).rejects.toBeInstanceOf(AutorizacaoRecusada);
  });

  it("outro erro ao renovar não apaga a autorização", async () => {
    const { google } = comRespostas(json({ error: "invalid_client" }, 401));
    const erro = await google.acesso(cliente, "r").catch((e) => e);
    expect(erro).not.toBeInstanceOf(AutorizacaoRecusada);
    expect(erro.message).toBe("invalid_client");
  });

  it("sem rede, diz para conferir a internet", async () => {
    const { google } = comRespostas(new TypeError("fetch failed"));
    await expect(google.acesso(cliente, "r")).rejects.toThrow("confira a internet");
  });

  const dados = { titulo: "T", descricao: "D" };
  const sessao = () => new Response("", { headers: { location: "https://s.invalido" } });
  const enviar = (...respostas: (Response | Error)[]) => {
    const { google, buscar } = comRespostas(...respostas);
    return { envio: google.enviar("a", dados, Buffer.from("mp4")), buscar };
  };

  it("abre a sessão e manda o arquivo nela", async () => {
    const { envio, buscar } = enviar(sessao(), json({ id: "yt" }, 201));
    await expect(envio).resolves.toBe("yt");
    const [[url, abrir], [destino, mandar]] = buscar.mock.calls as unknown as [
      string,
      RequestInit,
    ][];
    expect(url).toBe(
      "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
    );
    expect(abrir!.method).toBe("POST");
    expect(abrir!.headers).toEqual({
      authorization: "Bearer a",
      "content-type": "application/json; charset=UTF-8",
      "x-upload-content-type": "video/mp4",
      "x-upload-content-length": "3",
    });
    expect(destino).toBe("https://s.invalido");
    expect(mandar!.method).toBe("PUT");
    expect(mandar!.headers).toEqual({ authorization: "Bearer a", "content-type": "video/mp4" });
    expect(Buffer.from(mandar!.body as Uint8Array).toString()).toBe("mp4");
  });

  it("sem endereço de sessão, falha", async () => {
    await expect(enviar(new Response("")).envio).rejects.toThrow("não abriu o envio");
  });

  it.each([
    [[json({}, 401)]],
    [[sessao(), json({}, 401)]],
  ])("acesso recusado pede para conectar", async (respostas) => {
    await expect(enviar(...respostas).envio).rejects.toBeInstanceOf(AutorizacaoRecusada);
  });

  it.each([
    [json({ error: { message: "quebrou" } }, 500), "quebrou; confira o canal"],
    [new TypeError("caiu"), "confira a internet; confira o canal"],
    [json({}, 201), "não devolveu o vídeo; confira o canal"],
  ])("falha depois de mandar o arquivo avisa para conferir o canal", async (resposta, motivo) => {
    await expect(enviar(sessao(), resposta).envio).rejects.toThrow(motivo);
  });
});

describe("o que fica em dados/youtube", () => {
  let pasta: string;
  beforeEach(() => (pasta = mkdtempSync(join(tmpdir(), "guardado-"))));
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));
  const arquivo = (nome: string) => join(pasta, "youtube", nome);
  const gravar = (nome: string, conteudo: string) => {
    mkdirSync(join(pasta, "youtube"), { recursive: true });
    writeFileSync(arquivo(nome), conteudo);
  };

  it.each(["installed", "web"])('lê a credencial do tipo "%s"', (tipo) => {
    gravar("cliente.json", JSON.stringify({ [tipo]: { client_id: "a", client_secret: "b" } }));
    expect(abrirGuardado(pasta).cliente()).toEqual({ id: "a", segredo: "b" });
  });

  it.each([
    undefined,
    "{}",
    '{"installed":{"client_id":"a"}}',
    '{"installed":{"client_secret":"b"}}',
  ])("sem credencial completa (%s), diz onde colocar", (conteudo) => {
    if (conteudo) gravar("cliente.json", conteudo);
    expect(() => abrirGuardado(pasta).cliente()).toThrow("dados/youtube/cliente.json");
  });

  it("arquivo estragado não leva o conteúdo para a mensagem", () => {
    gravar("cliente.json", "segredo-exposto");
    expect(() => abrirGuardado(pasta).cliente()).toThrow(/^não deu para ler .*cliente\.json$/);
  });

  it("guarda só para o dono, mesmo em pasta aberta, e apaga", () => {
    gravar("autorizacao.json.tmp", "resto de uma queda");
    const guardado = abrirGuardado(pasta);
    expect(guardado.autorizacao("padrao")).toBeUndefined();
    guardado.autorizar("padrao", "r");
    expect(guardado.autorizacao("padrao")).toBe("r");
    expect(statSync(arquivo("autorizacao.json")).mode & 0o777).toBe(0o600);
    expect(statSync(join(pasta, "youtube")).mode & 0o777).toBe(0o700);
    guardado.desautorizar("padrao");
    guardado.desautorizar("padrao");
    expect(guardado.autorizacao("padrao")).toBeUndefined();
  });

  it("cria a pasta se preciso", () => {
    abrirGuardado(join(pasta, "nova")).autorizar("padrao", "r");
    expect(abrirGuardado(join(pasta, "nova")).autorizacao("padrao")).toBe("r");
  });
});

describe("envio", () => {
  let pasta: string;
  let roteiros: Roteiros;
  let estudio: Estudio;
  let google: ReturnType<typeof googleDeMentira>;

  beforeEach(() => {
    pasta = mkdtempSync(join(tmpdir(), "envio-"));
    roteiros = abrirRoteiros(pasta);
    estudio = criarEstudio({ roteiros, pasta, pastaDeVideos: pasta, gerar: async () => {} });
    google = googleDeMentira();
    mkdirSync(join(pasta, "youtube"));
    const dados = { installed: { client_id: "a", client_secret: "b" } };
    writeFileSync(join(pasta, "youtube", "cliente.json"), JSON.stringify(dados));
    writeFileSync(join(pasta, "v.mp4"), "mp4");
    abrirGuardado(pasta).autorizar("padrao", "r");
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  const pronto: Video = {
    id: "v",
    roteiro: "r1",
    voz: "voz-a",
    pedidoEm: "2026-12-28T12:00:00.000Z",
    estado: "pronto",
    conteudo: { titulo: "T", texto: "Um." },
  };
  const guardar = (mudanca: Partial<Video> = {}) =>
    abrirVideos(pasta).enfileirar({ ...pronto, ...mudanca });
  const abrir = (avisar?: (erro: unknown) => void) =>
    criarYouTube({ estudio, buscar: google.buscar, avisar });
  const envios = () => estudio.buscar("v").envios;

  it("vídeo sem título e texto guardados pede para gerar outro", () => {
    guardar({ conteudo: undefined });
    expect(() => abrir().enviar("v", false)).toThrow("gere outro");
  });

  it("não envia duas vezes ao mesmo tempo, nem apaga o que está indo", async () => {
    guardar();
    const youtube = abrir();
    youtube.enviar("v", false);
    expect(() => youtube.enviar("v", true)).toThrow("já está sendo enviado");
    expect(() => estudio.apagar("v")).toThrow("sendo enviado");
    await youtube.parado();
    expect(envios()).toEqual([{ estado: "enviado", youtubeId: "yt-1" }]);
    estudio.apagar("v");
    expect(estudio.listar()).toEqual([]);
  });

  it("outra cópia que falha mantém o registro da primeira", async () => {
    guardar({ envios: [{ estado: "enviado", youtubeId: "antigo" }] });
    google.opcoes.recusa = "cota";
    const youtube = abrir();
    youtube.enviar("v", true);
    await youtube.parado();
    expect(envios()).toEqual([
      { estado: "enviado", youtubeId: "antigo" },
      { estado: "falhou", motivo: "cota" },
    ]);
    expect(youtube.conectado("padrao")).toBe(true);
    expect(() => youtube.enviar("v", false)).toThrow("outra cópia");
  });

  it("arquivo sumido vira falha com o motivo", async () => {
    guardar();
    rmSync(join(pasta, "v.mp4"));
    const youtube = abrir();
    youtube.enviar("v", false);
    await youtube.parado();
    expect(envios()![0]).toMatchObject({ estado: "falhou" });
    expect(envios()![0]!.motivo).toContain("ENOENT");
    expect(google.pedidos()).toEqual([]);
  });

  it("recusa não apaga a autorização feita durante o envio", async () => {
    guardar();
    google.opcoes.autorizacaoRecusada = true;
    const youtube = abrir();
    youtube.enviar("v", false);
    abrirGuardado(pasta).autorizar("padrao", "nova");
    await youtube.parado();
    expect(envios()![0]!.reconectar).toBe(true);
    expect(abrirGuardado(pasta).autorizacao("padrao")).toBe("nova");
  });

  it("erro ao registrar é avisado", async () => {
    guardar();
    const avisar = vi.fn();
    const youtube = abrir(avisar);
    youtube.enviar("v", false);
    abrirVideos(pasta).retirar("v");
    await youtube.parado();
    expect(avisar).toHaveBeenCalledOnce();
  });

  it("ao subir, só o que estava sendo enviado vira falha", () => {
    guardar({ envios: [{ estado: "enviando" }] });
    abrirVideos(pasta).enfileirar({ ...pronto, id: "outro" });
    abrir().retomar();
    expect(envios()).toEqual([{ estado: "falhou", motivo: REINICIADO_NO_ENVIO }]);
    expect(estudio.buscar("outro")).toEqual({ ...pronto, id: "outro" });
  });

  const concluir = async (youtube: ReturnType<typeof abrir>, resposta: string) => {
    const estado = new URL(youtube.conectar("padrao", pedido.retorno)).searchParams.get("state");
    await youtube.concluir(new URLSearchParams(`state=${estado}&${resposta}`));
    return estado;
  };

  it("recusa na página do Google não guarda nada", async () => {
    abrirGuardado(pasta).desautorizar("padrao");
    const youtube = abrir();
    await expect(concluir(youtube, "error=access_denied")).rejects.toThrow("não foi autorizado");
    expect(youtube.conectado("padrao")).toBe(false);
  });

  it("cada resposta de autorização vale uma vez", async () => {
    const youtube = abrir();
    const estado = await concluir(youtube, "code=c");
    const repetida = new URLSearchParams(`state=${estado}&code=c`);
    await expect(youtube.concluir(repetida)).rejects.toThrow("não corresponde");
  });

  it("desconectar cancela a autorização pedida", async () => {
    const youtube = abrir();
    const estado = new URL(youtube.conectar("padrao", pedido.retorno)).searchParams.get("state");
    youtube.desconectar("padrao");
    const resposta = new URLSearchParams(`state=${estado}&code=c`);
    await expect(youtube.concluir(resposta)).rejects.toThrow("não corresponde");
    expect(youtube.conectado("padrao")).toBe(false);
  });
});
