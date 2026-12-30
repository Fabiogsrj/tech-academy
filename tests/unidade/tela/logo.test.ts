import { mkdtempSync, rmSync, existsSync } from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { abrirRoteiros } from "../../../src/roteiro/roteiros.js";
import { arquivoEnviado, enviaLogo } from "../../../src/tela/envioDeLogo.js";
import { criarServidor, escutar, LIMITE_CORPO } from "../../../src/tela/servidor.js";
import { criarEstudio } from "../../../src/video/estudio.js";

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe("envio da logo", () => {
  it("só o envio da logo de um canal pode trazer arquivo", () => {
    expect(enviaLogo("POST", "/canais/padrao/logo")).toBe(true);
    for (const [metodo, caminho] of [
      ["GET", "/canais/padrao/logo"],
      ["POST", "/canais/padrao"],
      ["POST", "/canais/padrao/logo/remover"],
      ["POST", "/x/canais/padrao/logo"],
      ["POST", "/canais//logo"],
    ]) {
      expect(enviaLogo(metodo!, caminho!)).toBe(false);
    }
  });

  it("devolve vazio quando não vem arquivo", async () => {
    const formulario = new FormData();
    formulario.set("logo", "só texto");
    const pedido = new Response(formulario);
    const corpo = Buffer.from(await pedido.arrayBuffer());
    expect(await arquivoEnviado(corpo, pedido.headers.get("content-type")!)).toHaveLength(0);
    expect(await arquivoEnviado(Buffer.from("logo=x"), "text/plain")).toHaveLength(0);
    expect(await arquivoEnviado(Buffer.from("x"))).toHaveLength(0);
  });
});

describe("logo na tela de tenants", () => {
  let pasta: string;
  let servidor: Server;
  let base: string;

  beforeEach(async () => {
    pasta = mkdtempSync(join(tmpdir(), "tela-logo-"));
    const roteiros = abrirRoteiros(pasta);
    const estudio = criarEstudio({ roteiros, gerar: async () => {}, pasta });
    servidor = criarServidor(roteiros, pasta, estudio);
    await escutar(servidor, 0);
    base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  });
  afterEach(async () => {
    await new Promise((feito) => servidor.close(feito));
    rmSync(pasta, { recursive: true, force: true });
  });

  async function enviar(caminho: string, conteudo?: Buffer) {
    const body = new FormData();
    if (conteudo) body.set("logo", new Blob([new Uint8Array(conteudo)]), "l.png");
    const resposta = await fetch(base + caminho, {
      method: "POST",
      redirect: "manual",
      headers: { origin: base },
      body,
    });
    return { status: resposta.status, html: await resposta.text() };
  }
  const tela = async () => (await fetch(`${base}/tenants`)).text();

  it("oferece escolher, e depois trocar e remover", async () => {
    const antes = await tela();
    expect(antes).toContain('encType="multipart/form-data"');
    expect(antes).toContain("Escolher logo");
    expect(antes).not.toContain("Remover logo");

    await enviar("/canais/padrao/logo", PNG);
    const depois = await tela();
    expect(depois).toContain("Trocar logo");
    expect(depois).toContain('action="/canais/padrao/logo/remover"');
  });

  it("recusa o envio sem arquivo", async () => {
    const resposta = await enviar("/canais/padrao/logo");
    expect(resposta.status).toBe(422);
    expect(resposta.html).toContain("escolha o arquivo da logo");
  });

  it("não grava nada para um canal que não existe", async () => {
    for (const caminho of ["/canais/..%2F..%2Fx/logo", "/canais/outro/logo"]) {
      expect((await enviar(caminho, PNG)).status).toBe(422);
    }
    expect((await enviar("/canais/outro/logo/remover")).status).toBe(422);
    expect(existsSync(join(pasta, "logos"))).toBe(false);
    expect((await enviar("/tenants/padrao/logo", PNG)).status).toBe(404);
  });

  it("mantém o limite menor nos outros envios", async () => {
    const grande = Buffer.alloc(LIMITE_CORPO);
    expect((await enviar("/tenants", grande)).status).toBe(413);
  });
});
