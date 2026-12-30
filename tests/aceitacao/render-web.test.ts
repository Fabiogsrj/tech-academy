// Testes de aceitação da spec specs/06-render-web.md.
// Protegido: só muda com aprovação humana (CODEOWNERS).
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { criarMotor } from "../../src/motor/motor.js";
import { abrirRoteiros, type Roteiros } from "../../src/roteiro/roteiros.js";
import { criarServidor, escutar } from "../../src/tela/servidor.js";
import { criarEstudio, type Estudio } from "../../src/video/estudio.js";
import { gerador } from "../../src/video/gerar.js";
import { wav } from "../apoio/wav.js";

describe("Geração do vídeo pela tela (aceitação)", () => {
  let pasta: string;
  let roteiros: Roteiros;
  let estudio: Estudio;
  let servidor: Server;
  let base: string;
  let falado: string[];
  let animados: string[];
  let segundos: number;
  // Quando true, a animação para até o teste chamar o "liberar" dela.
  let segurar: boolean;
  let liberar: (() => void)[];

  // Narração e fila de verdade; só o Piper e a renderização são dublês.
  const abrirEstudio = () =>
    criarEstudio({
      roteiros,
      pasta,
      pastaDeVideos: join(pasta, "videos"),
      pastaDeVozes: pasta,
      gerar: gerador(
        criarMotor(async (roteiro, _narracao, destino) => {
          animados.push(roteiro.titulo);
          if (segurar) await new Promise<void>((resolver) => liberar.push(resolver));
          writeFileSync(destino, `mp4 de ${roteiro.titulo} ${animados.length}`);
        }),
        async (_modelo, frase, arquivo) => {
          falado.push(frase);
          writeFileSync(arquivo, wav(segundos));
        },
      ),
    });

  async function subir() {
    estudio = abrirEstudio();
    servidor = criarServidor(roteiros, pasta, estudio);
    await escutar(servidor, 0);
    base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  }
  const descer = () => new Promise((feito) => servidor.close(feito));

  beforeEach(async () => {
    pasta = mkdtempSync(join(tmpdir(), "render-"));
    roteiros = abrirRoteiros(pasta);
    writeFileSync(join(pasta, "voz-a.onnx"), "");
    writeFileSync(join(pasta, "voz-a.onnx.json"), "{}");
    falado = [];
    animados = [];
    segundos = 1;
    segurar = false;
    liberar = [];
    await subir();
  });
  afterEach(async () => {
    await descer();
    rmSync(pasta, { recursive: true, force: true });
  });

  const ver = async (caminho: string) => {
    const resposta = await fetch(base + caminho);
    return { status: resposta.status, html: await resposta.text() };
  };
  const enviar = async (caminho: string, campos: Record<string, string> = {}) => {
    const resposta = await fetch(base + caminho, {
      method: "POST",
      redirect: "manual",
      headers: { origin: base },
      body: new URLSearchParams(campos),
    });
    return { status: resposta.status, html: await resposta.text() };
  };
  const criar = (titulo = "Node", texto = "A API caiu.") => roteiros.criar({ titulo, texto });
  const aprovado = (titulo?: string, texto?: string) =>
    roteiros.aprovar(criar(titulo, texto).id);
  const pedir = (id: string) => enviar(`/roteiros/${id}/videos`, { voz: "voz-a" });
  const estados = () => estudio.listar().map((v) => v.estado);
  const ate = async (condicao: () => boolean) => {
    while (!condicao()) await new Promise((r) => setTimeout(r, 2));
  };

  it("R1. QUANDO o roteiro não está aprovado, DEVE não permitir pedir", async () => {
    const rascunho = criar();
    const arquivado = roteiros.arquivar(criar().id);
    for (const { id } of [rascunho, arquivado]) {
      expect((await ver(`/roteiros/${id}/videos`)).html).not.toContain(">Pedir vídeo</button>");
      const resposta = await pedir(id);
      expect(resposta.status).toBe(409);
      expect(resposta.html).toContain("só dá para pedir vídeo de um roteiro aprovado");
    }
    expect(estudio.listar()).toEqual([]);

    const { html } = await ver(`/roteiros/${aprovado().id}/videos`);
    expect(html).toContain('<option value="voz-a">voz-a</option>');
    expect(html).toContain(">Pedir vídeo</button>");
  });

  it("R2. QUANDO há dois pedidos, DEVE gerar um e deixar o outro na fila", async () => {
    segurar = true;
    await pedir(aprovado("Primeiro").id);
    await pedir(aprovado("Segundo").id);
    await ate(() => liberar.length === 1);
    expect(estados()).toEqual(["gerando", "na fila"]);
    const { html } = await ver("/videos");
    expect(html).toContain("<strong>gerando</strong>");
    expect(html).toContain("<strong>na fila</strong>");
    expect(html).toContain('<meta http-equiv="refresh" content="5"/>');

    liberar.shift()!();
    await ate(() => liberar.length === 1);
    expect(estados()).toEqual(["pronto", "gerando"]);
    liberar.shift()!();
    await estudio.parado();
    expect(animados).toEqual(["Primeiro", "Segundo"]);
    expect((await ver("/videos")).html).not.toContain('http-equiv="refresh"');
  });

  it("R2. QUANDO um pedido falha, DEVE seguir para o próximo", async () => {
    segurar = true;
    await pedir(aprovado("Na frente").id);
    const { id } = aprovado("Falha");
    await pedir(id);
    await pedir(aprovado("Depois").id);
    // Editado enquanto esperava: deixa de estar aprovado e não pode ser narrado.
    roteiros.editar(id, { titulo: "Falha", texto: "Outro texto." });
    segurar = false;
    await ate(() => liberar.length === 1);
    liberar.shift()!();
    await estudio.parado();
    expect(estados()).toEqual(["pronto", "falhou", "pronto"]);
    expect(animados).toEqual(["Na frente", "Depois"]);
    expect((await ver("/videos")).html).toContain("só um roteiro aprovado pode ser narrado");
  });

  it("R4. QUANDO o áudio passa de 60 s, DEVE mostrar falhou com a duração real", async () => {
    // Título e frase somam 61,5 s.
    segundos = 30.75;
    const { id } = aprovado();
    await pedir(id);
    await estudio.parado();
    const { html } = await ver(`/roteiros/${id}/videos`);
    expect(html).toContain("<strong>falhou</strong>");
    expect(html).toContain("a narração tem 61,5 s; o limite é 60 s");
    expect(html).toContain(">Tentar de novo</button>");
    // Nada repete sozinho.
    expect(falado).toHaveLength(2);

    segundos = 2;
    await enviar(`/videos/${estudio.listar()[0]!.id}/tentar`);
    await estudio.parado();
    expect(estados()).toEqual(["pronto"]);
  });

  it("R5. QUANDO o vídeo está pronto, DEVE permitir assistir na tela e baixar", async () => {
    const { id } = aprovado("Versão nova!");
    await pedir(id);
    await estudio.parado();
    const video = estudio.listar()[0]!.id;
    expect((await ver(`/videos/${video}`)).html).toContain(
      `<video controls="" src="/videos/${video}/arquivo">`,
    );

    const tocar = await fetch(`${base}/videos/${video}/arquivo`);
    expect(tocar.headers.get("content-type")).toBe("video/mp4");
    expect(await tocar.text()).toBe("mp4 de Versão nova! 1");

    const baixar = await fetch(`${base}/videos/${video}/baixar`);
    expect(baixar.headers.get("content-disposition")).toBe(
      `attachment; filename="versao-nova-${video.slice(0, 8)}.mp4"`,
    );
    expect(await baixar.text()).toBe("mp4 de Versão nova! 1");
  });

  it("R6. QUANDO gera duas vezes o mesmo roteiro, DEVE listar as duas versões", async () => {
    const { id } = aprovado();
    await pedir(id);
    await pedir(id);
    await estudio.parado();
    const { html } = await ver(`/roteiros/${id}/videos`);
    const [um, dois] = estudio.listar();
    expect(html).toContain(`href="/videos/${um!.id}"`);
    expect(html).toContain(`href="/videos/${dois!.id}"`);
    expect(html.match(/voz (<!-- -->)?voz-a/g)).toHaveLength(2);
    expect(html).toContain(new Date(um!.pedidoEm).toLocaleDateString("pt-BR", { dateStyle: "short" }));
  });

  it("R6. QUANDO o roteiro é editado depois, DEVE manter os vídeos já prontos", async () => {
    const { id } = aprovado();
    await pedir(id);
    await estudio.parado();
    const video = estudio.listar()[0]!.id;
    await enviar(`/roteiros/${id}`, { titulo: "Mudou", texto: "Texto novo.", canal: "padrao" });

    const { html } = await ver(`/roteiros/${id}/videos`);
    expect(html).toContain(`href="/videos/${video}"`);
    expect(existsSync(estudio.caminhoDe(video))).toBe(true);
    expect((await ver(`/videos/${video}/arquivo`)).status).toBe(200);
  });

  it("R6. QUANDO apaga uma versão, DEVE remover só o arquivo dela", async () => {
    const { id } = aprovado();
    await pedir(id);
    await pedir(id);
    await estudio.parado();
    const [um, dois] = estudio.listar().map((v) => v.id);

    // Pedir a confirmação ainda não apaga.
    expect((await ver(`/videos/${um}/apagar`)).html).toContain(">Apagar</button>");
    expect(existsSync(estudio.caminhoDe(um!))).toBe(true);

    expect((await enviar(`/videos/${um}/apagar`)).status).toBe(303);
    expect(existsSync(estudio.caminhoDe(um!))).toBe(false);
    expect(existsSync(estudio.caminhoDe(dois!))).toBe(true);
    expect(estudio.listar().map((v) => v.id)).toEqual([dois]);
  });

  it("R7. QUANDO reinicia durante uma geração, DEVE marcar falhou e continuar a fila", async () => {
    segurar = true;
    await pedir(aprovado("Interrompido").id);
    await pedir(aprovado("Esperando").id);
    await ate(() => liberar.length === 1);

    await descer();
    segurar = false;
    await subir();
    estudio.retomar();
    await estudio.parado();

    expect(estados()).toEqual(["falhou", "pronto"]);
    expect(animados).toEqual(["Interrompido", "Esperando"]);
    expect((await ver("/videos")).html).toContain("o sistema foi reiniciado durante a geração");
  });

  it("R8. QUANDO uma entrada é removida, DEVE deixar de valer nas próximas gerações", async () => {
    const { id } = aprovado();
    await enviar("/pronuncia", { escrito: "API", falar: "a pê i" });
    expect((await ver("/pronuncia")).html).toMatch(/API(<!-- -->)? → (<!-- -->)?a pê i/);
    await pedir(id);
    await estudio.parado();

    await enviar("/pronuncia/remover", { escrito: "API" });
    expect((await ver("/pronuncia")).html).toContain("Nenhuma entrada.");
    await pedir(id);
    await estudio.parado();
    expect(falado).toEqual(["Node", "A a pê i caiu.", "Node", "A API caiu."]);
  });
});
