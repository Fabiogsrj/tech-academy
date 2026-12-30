import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join, posix } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { abrirRoteiros, type Roteiros } from "../../../src/roteiro/roteiros.js";
import { SCRIPTS } from "../../../src/tela/estaticos.js";
import { criarServidor, escutar, iniciar, LIMITE_CORPO } from "../../../src/tela/servidor.js";
import { criarEstudio } from "../../../src/video/estudio.js";

describe("servidor da tela", () => {
  let pasta: string;
  let roteiros: Roteiros;
  let servidor: Server;
  let base: string;

  beforeEach(async () => {
    pasta = mkdtempSync(join(tmpdir(), "tela-"));
    for (const script of SCRIPTS) {
      mkdirSync(dirname(join(pasta, script)), { recursive: true });
      writeFileSync(join(pasta, script), `// ${script}`);
    }
    roteiros = abrirRoteiros(pasta);
    servidor = criarServidor(roteiros, pasta);
    await escutar(servidor, 0);
    base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    await new Promise((feito) => servidor.close(feito));
    rmSync(pasta, { recursive: true, force: true });
  });

  const ver = async (caminho: string) => {
    const resposta = await fetch(base + caminho, { redirect: "manual" });
    return { resposta, status: resposta.status, corpo: await resposta.text() };
  };
  const enviar = async (caminho: string, campos: Record<string, string> = {}) => {
    const resposta = await fetch(base + caminho, {
      method: "POST",
      redirect: "manual",
      headers: { origin: base },
      body: new URLSearchParams(campos),
    });
    const destino = resposta.headers.get("location");
    return { status: resposta.status, destino, corpo: await resposta.text() };
  };
  const criar = (titulo = "Título") => roteiros.criar({ titulo, texto: "Texto." });

  it("cria e edita, levando para a página do roteiro", async () => {
    const criado = await enviar("/roteiros", { titulo: "Novo", texto: "a\r\nb", canal: "padrao" });
    const [roteiro] = roteiros.listar();
    expect(criado).toMatchObject({ status: 303, destino: `/roteiros/${roteiro!.id}` });
    expect(roteiro).toMatchObject({ titulo: "Novo", texto: "a\nb" });

    const editado = await enviar(`/roteiros/${roteiro!.id}`, { titulo: "Editado", texto: "c", canal: "padrao" });
    expect(editado).toMatchObject({ status: 303, destino: `/roteiros/${roteiro!.id}` });
    expect(roteiros.buscar(roteiro!.id).titulo).toBe("Editado");
  });

  it("salvar um aprovado sem mudar nada o mantém aprovado", async () => {
    const { id } = roteiros.criar({ titulo: "T", texto: "a\nb" });
    roteiros.aprovar(id);
    await enviar(`/roteiros/${id}`, { titulo: "T", texto: "a\r\nb", canal: "padrao" });
    expect(roteiros.buscar(id).estado).toBe("aprovado");
  });

  it("arquiva e desarquiva", async () => {
    const { id } = criar();
    expect(await enviar(`/roteiros/${id}/arquivar`)).toMatchObject({ status: 303, destino: "/" });
    expect((await ver(`/roteiros/${id}`)).corpo).toContain("Desarquive para editar");
    expect((await ver(`/roteiros/${id}`)).corpo).not.toContain("<textarea");

    const repetido = await enviar(`/roteiros/${id}/arquivar`);
    expect(repetido.status).toBe(409);
    expect(repetido.corpo).toContain("o roteiro já está arquivado");

    expect((await enviar(`/roteiros/${id}/desarquivar`)).status).toBe(303);
    expect(roteiros.buscar(id).estado).toBe("rascunho");
  });

  it("não edita um arquivado, mas devolve o que foi digitado", async () => {
    const { id } = criar();
    roteiros.arquivar(id);
    const resposta = await enviar(`/roteiros/${id}`, { titulo: "Outro", texto: "Digitado.", canal: "padrao" });
    expect(resposta.status).toBe(422);
    expect(resposta.corpo).toContain("está arquivado");
    expect(resposta.corpo).toContain("Digitado.</textarea>");
    expect(roteiros.buscar(id).texto).toBe("Texto.");
  });

  it("não aprova sem a versão da tela de revisão", async () => {
    const { id } = criar();
    expect((await enviar(`/roteiros/${id}/aprovar`)).status).toBe(409);
    expect(roteiros.buscar(id).estado).toBe("rascunho");
  });

  it("abre e altera o roteiro pedido, não o primeiro", async () => {
    criar("Primeiro");
    const { id } = criar("Segundo");
    const { corpo } = await ver(`/roteiros/${id}`);
    expect(corpo).toContain("<h1>Editar roteiro</h1>");
    expect(corpo).toContain(`action="/roteiros/${id}"`);
    expect(corpo).toContain('value="Segundo"');
    expect((await ver("/roteiros/inexistente")).status).toBe(404);
  });

  it("volta para a página inicial depois de aprovar e de desarquivar", async () => {
    const { id } = criar();
    const revisao = (await ver(`/roteiros/${id}/revisao`)).corpo;
    const versao = /name="versao" value="([^"]+)"/.exec(revisao)![1]!;
    expect((await enviar(`/roteiros/${id}/aprovar`, { versao })).destino).toBe("/");
    roteiros.arquivar(id);
    expect((await enviar(`/roteiros/${id}/desarquivar`)).destino).toBe("/");
  });

  it("mostra o formulário vazio para um roteiro novo", async () => {
    const { status, corpo } = await ver("/roteiros/novo");
    expect(status).toBe(200);
    expect(corpo).toContain("<h1>Novo roteiro</h1>");
    expect(corpo).toContain('action="/roteiros"');
    expect(corpo).toContain("0 palavras");
    expect(corpo).toContain('name="titulo" value=""');
  });

  it.each(["/nada", "/roteiros/inexistente", "/x/roteiros/1", "/roteiros/novo/x/y"])(
    "responde 404 para %s",
    async (caminho) => {
      expect((await ver(caminho)).status).toBe(404);
    },
  );

  it("responde 404 para uma ação que não existe", async () => {
    const { id } = criar();
    expect((await enviar(`/roteiros/${id}/excluir`)).status).toBe(404);
    expect((await ver(`/roteiros/${id}/arquivar`)).status).toBe(404);
    expect((await ver(`/roteiros/${id}/revisao/x`)).status).toBe(404);
  });

  it("ignora a query string", async () => {
    expect((await ver("/?x=1")).status).toBe(200);
  });

  it("entrega o estilo e só os scripts da lista", async () => {
    const estilo = await ver("/estilo.css");
    expect(estilo.resposta.headers.get("content-type")).toBe("text/css; charset=utf-8");
    for (const script of SCRIPTS) {
      const { resposta, corpo } = await ver(script);
      expect(corpo).toBe(`// ${script}`);
      expect(resposta.headers.get("content-type")).toBe("text/javascript; charset=utf-8");
    }
    expect((await ver("/roteiros.json")).status).toBe(404);
    expect((await ver("/tela/../roteiros.json")).status).toBe(404);
  });

  it("manda os cabeçalhos de proteção", async () => {
    const { headers } = (await ver("/")).resposta;
    expect(headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(headers.get("content-security-policy")).toContain("default-src 'none'");
    expect(headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(headers.get("referrer-policy")).toBe("same-origin");
    expect(headers.get("cache-control")).toBe("no-store");
    expect(headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("recusa um envio grande demais sem gravar", async () => {
    const resposta = await enviar("/roteiros", { titulo: "T", texto: "a".repeat(LIMITE_CORPO) });
    expect(resposta.status).toBe(413);
    expect(roteiros.listar()).toEqual([]);
  });

  it("aceita um envio exatamente no limite", async () => {
    const sobra = LIMITE_CORPO - "canal=padrao&titulo=T&texto=".length;
    const resposta = await enviar("/roteiros", { canal: "padrao", titulo: "T", texto: "a".repeat(sobra) });
    expect(resposta.status).toBe(303);
  });

  it("com o arquivo corrompido responde 500 e não o sobrescreve", async () => {
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});
    writeFileSync(join(pasta, "roteiros.json"), "{quebrado");
    expect((await ver("/")).status).toBe(500);
    expect((await enviar("/roteiros", { titulo: "T", texto: "x", canal: "padrao" })).status).toBe(500);
    expect(readFileSync(join(pasta, "roteiros.json"), "utf8")).toBe("{quebrado");
    expect(erro).toHaveBeenCalledTimes(2);
  });

  const estudio = () => criarEstudio({ roteiros, gerar: async () => {}, pasta });

  it("iniciar escuta só no próprio computador e diz o endereço", async () => {
    const avisar = vi.fn();
    const outro = await iniciar(roteiros, 0, avisar, estudio());
    const { address, port } = outro.address() as AddressInfo;
    await new Promise((feito) => outro.close(feito));
    expect(address).toBe("127.0.0.1");
    expect(avisar).toHaveBeenCalledWith(`Roteiros em http://127.0.0.1:${port} (Ctrl+C para sair)`);
  });

  it("iniciar retoma a fila, mas não quando a porta está ocupada", async () => {
    const primeiro = estudio();
    const retomar = vi.spyOn(primeiro, "retomar");
    const porta = (servidor.address() as AddressInfo).port;
    await expect(iniciar(roteiros, porta, vi.fn(), primeiro)).rejects.toThrow("EADDRINUSE");
    expect(retomar).not.toHaveBeenCalled();

    const outro = await iniciar(roteiros, 0, vi.fn(), primeiro);
    await new Promise((feito) => outro.close(feito));
    expect(retomar).toHaveBeenCalledOnce();
  });

  it("escutar recusa uma porta ocupada", async () => {
    const porta = (servidor.address() as AddressInfo).port;
    await expect(escutar(criarServidor(roteiros), porta)).rejects.toThrow("EADDRINUSE");
  });

  it("serve ao navegador todos os módulos que os scripts importam", () => {
    for (const script of SCRIPTS) {
      const fonte = readFileSync(join("src", script.replace(/\.js$/, ".ts")), "utf8");
      // "import type" some na compilação.
      const imports = fonte.matchAll(/^import (?!type )[^;]*?from "([^"]+)";/gm);
      for (const [, alvo] of imports) {
        expect(SCRIPTS).toContain(posix.join(posix.dirname(script), alvo!));
      }
    }
  });
});
