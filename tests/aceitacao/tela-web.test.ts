// Testes de aceitação da spec specs/02-tela-web.md.
// Protegido: só muda com aprovação humana (CODEOWNERS).
import { mkdtempSync, rmSync } from "node:fs";
import { request, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { abrirRoteiros, type Roteiros } from "../../src/roteiro/roteiros.js";
import { criarServidor, escutar } from "../../src/tela/servidor.js";

const palavras = (quantas: number) => Array(quantas).fill("palavra").join(" ");

describe("Tela web de roteiros (aceitação)", () => {
  let pasta: string;
  let roteiros: Roteiros;
  let servidor: Server;
  let porta: number;

  beforeEach(async () => {
    pasta = mkdtempSync(join(tmpdir(), "tela-"));
    roteiros = abrirRoteiros(pasta);
    servidor = criarServidor(roteiros);
    await escutar(servidor, 0);
    porta = (servidor.address() as AddressInfo).port;
  });
  afterEach(async () => {
    await new Promise((feito) => servidor.close(feito));
    rmSync(pasta, { recursive: true, force: true });
  });

  function pedir(
    metodo: string,
    caminho: string,
    campos?: Record<string, string>,
    cabecalhos: Record<string, string> = { origin: `http://127.0.0.1:${porta}` },
  ): Promise<{ status: number; html: string }> {
    return new Promise((resolver, rejeitar) => {
      const pedido = request(
        {
          host: "127.0.0.1",
          port: porta,
          method: metodo,
          path: caminho,
          headers: { "content-type": "application/x-www-form-urlencoded", ...cabecalhos },
        },
        (resposta) => {
          let html = "";
          resposta.setEncoding("utf8");
          resposta.on("data", (parte) => (html += parte));
          resposta.on("end", () => resolver({ status: resposta.statusCode!, html }));
        },
      );
      pedido.on("error", rejeitar);
      pedido.end(campos ? new URLSearchParams(campos).toString() : undefined);
    });
  }

  const criar = (titulo: string, texto = "Node 24 saiu.") => roteiros.criar({ titulo, texto });
  const secao = (html: string, id: string) =>
    html.match(new RegExp(`<section id="${id}">.*?</section>`, "s"))?.[0] ?? "";
  const versaoNaTela = (html: string) => html.match(/name="versao" value="([^"]+)"/)![1]!;

  it("R1. QUANDO há um roteiro de cada estado, DEVE listar o arquivado só na aba de arquivados", async () => {
    criar("Meu rascunho");
    roteiros.aprovar(criar("Meu aprovado").id);
    roteiros.arquivar(criar("Meu arquivado").id);

    const inicial = (await pedir("GET", "/")).html;
    expect(secao(inicial, "rascunhos")).toContain("Meu rascunho");
    expect(secao(inicial, "rascunhos")).not.toContain("Meu aprovado");
    expect(secao(inicial, "aprovados")).toContain("Meu aprovado");
    expect(secao(inicial, "aprovados")).not.toContain("Meu rascunho");
    expect(inicial).not.toContain("Meu arquivado");

    const aba = (await pedir("GET", "/arquivados")).html;
    expect(aba).toContain("Meu arquivado");
    expect(aba).not.toContain("Meu rascunho");
    expect(aba).not.toContain("Meu aprovado");
  });

  it("R2. QUANDO salva sem título, DEVE mostrar o erro e manter o que foi digitado", async () => {
    const resposta = await pedir("POST", "/roteiros", {
      titulo: "",
      texto: "Texto que eu digitei.",
      fonte: "https://nodejs.org",
      canal: "padrao",
    });
    expect(resposta.status).toBe(422);
    expect(resposta.html).toContain("o título é obrigatório");
    expect(resposta.html).toContain("Texto que eu digitei.</textarea>");
    expect(resposta.html).toContain('value="https://nodejs.org"');
    expect(roteiros.listar()).toEqual([]);
  });

  it("R3. QUANDO o texto tem 151 palavras, DEVE mostrar o contador em vermelho", async () => {
    const { id } = criar("Longo", palavras(151));
    const { html } = await pedir("GET", `/roteiros/${id}`);
    expect(html).toMatch(/class="contador excedido"[^>]*>151 palavras/);
    const css = (await pedir("GET", "/estilo.css")).html;
    expect(css).toMatch(/\.contador\.excedido\s*\{[^}]*color:\s*#c00000/);
  });

  it("R4. QUANDO abre a revisão, DEVE mostrar as frases numeradas e o botão Aprovar", async () => {
    const { id } = criar("Node", "Node 24 saiu. É LTS?\nSim!");
    const { html } = await pedir("GET", `/roteiros/${id}/revisao`);
    expect(html).toContain("<ol><li>Node 24 saiu.</li><li>É LTS?</li><li>Sim!</li></ol>");
    expect(html).toContain(">Aprovar</button>");

    const aprovar = await pedir("POST", `/roteiros/${id}/aprovar`, { versao: versaoNaTela(html) });
    expect(aprovar.status).toBe(303);
    expect(roteiros.buscar(id).estado).toBe("aprovado");
  });

  it("R4. QUANDO o roteiro passa de 150 palavras, DEVE mostrar o motivo e não permitir aprovar", async () => {
    const { id } = criar("Longo", palavras(150));
    const versao = versaoNaTela((await pedir("GET", `/roteiros/${id}/revisao`)).html);
    roteiros.editar(id, { titulo: "Longo", texto: palavras(151) });

    const { html } = await pedir("GET", `/roteiros/${id}/revisao`);
    expect(html).toContain("o texto tem 151 palavras; o limite é 150");
    expect(html).not.toContain(">Aprovar</button>");

    // Nem com um envio montado à mão.
    await pedir("POST", `/roteiros/${id}/aprovar`, { versao });
    expect(roteiros.buscar(id).estado).toBe("rascunho");
  });

  it("R5. QUANDO é editado em outra aba antes do Aprovar, DEVE recusar", async () => {
    const { id } = criar("Node");
    const revisao = (await pedir("GET", `/roteiros/${id}/revisao`)).html;
    await pedir("POST", `/roteiros/${id}`, {
      titulo: "Node",
      texto: "Mudou em outra aba.",
      canal: "padrao",
    });

    const resposta = await pedir("POST", `/roteiros/${id}/aprovar`, {
      versao: versaoNaTela(revisao),
    });
    expect(resposta.status).toBe(409);
    expect(resposta.html).toContain("o roteiro mudou");
    expect(resposta.html).toContain("Mudou em outra aba.");
    expect(roteiros.buscar(id).estado).toBe("rascunho");
  });

  it("R6. QUANDO um envio vem de outro site, DEVE recusar", async () => {
    const { id } = criar("Node");
    for (const cabecalhos of [
      { origin: "https://site-malicioso.example" },
      { origin: "null" },
      {},
      // Nome de fora apontado para 127.0.0.1 (DNS rebinding).
      { host: `malicioso.example:${porta}`, origin: `http://malicioso.example:${porta}` },
    ] as Record<string, string>[]) {
      const resposta = await pedir("POST", `/roteiros/${id}/arquivar`, {}, cabecalhos);
      expect(resposta.status).toBe(403);
    }
    expect(roteiros.buscar(id).estado).toBe("rascunho");
    expect((servidor.address() as AddressInfo).address).toBe("127.0.0.1");
  });

  it('R7. QUANDO o título é "<script>", DEVE exibir o texto sem executar', async () => {
    const { id } = criar("<script>", "<img src=x onerror=alert(1)>.");
    for (const caminho of ["/", `/roteiros/${id}`, `/roteiros/${id}/revisao`]) {
      const { html } = await pedir("GET", caminho);
      expect(html).toContain("&lt;script&gt;");
      expect(html).not.toContain("<script>");
      expect(html).not.toContain("<img");
    }
  });
});
