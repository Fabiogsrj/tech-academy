// Testes de aceitação da spec specs/15-temas-de-video.md.
// Protegido: só muda com aprovação humana (CODEOWNERS).
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cenaNo } from "../../src/motor/tecnologia/cena.js";
import { formasDe, TABELAS } from "../../src/motor/tecnologia/icones.js";
import { AREAS } from "../../src/motor/tecnologia/layout.js";
import { motorDeTecnologia } from "../../src/motor/tecnologia/motor.js";
import { planejar, type Plano } from "../../src/motor/tecnologia/plano.js";
import type { Narracao } from "../../src/narracao/narrar.js";
import { abrirRoteiros, type Roteiros } from "../../src/roteiro/roteiros.js";
import { criarServidor, escutar } from "../../src/tela/servidor.js";
import { criarEstudio, type Estudio } from "../../src/video/estudio.js";
import { gerador } from "../../src/video/gerar.js";
import { wav } from "../apoio/wav.js";

const TEMAS = ["terminal", "claro", "quadro-negro", "revista"] as const;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);

describe("Temas de vídeo (aceitação)", () => {
  let pasta: string;
  let roteiros: Roteiros;
  let estudio: Estudio;
  let servidor: Server;
  let base: string;
  let planos: Plano[];
  // O que se faz enquanto a narração está em andamento.
  let duranteANarracao: () => Promise<unknown>;

  beforeEach(async () => {
    pasta = mkdtempSync(join(tmpdir(), "temas-"));
    writeFileSync(join(pasta, "voz-a.onnx"), "");
    writeFileSync(join(pasta, "voz-a.onnx.json"), "{}");
    planos = [];
    duranteANarracao = async () => {};
    roteiros = abrirRoteiros(pasta);
    const motor = motorDeTecnologia(async (plano, destino) => {
      planos.push(plano);
      writeFileSync(destino, JSON.stringify(plano.visual ?? "original"));
    });
    const sintetizar = async (_modelo: string, _frase: string, arquivo: string) => {
      await duranteANarracao();
      writeFileSync(arquivo, wav(4));
    };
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

  async function enviar(caminho: string, campos: Record<string, string> | FormData) {
    const resposta = await fetch(base + caminho, {
      method: "POST",
      redirect: "manual",
      headers: { origin: base },
      body: campos instanceof FormData ? campos : new URLSearchParams(campos),
    });
    return { status: resposta.status, html: await resposta.text() };
  }
  const tenants = async () => (await fetch(`${base}/tenants`)).text();
  const escolher = (tema: string, assunto = "computacao") =>
    enviar("/canais/padrao/visual", { tema, assunto });
  const colorir = (tema: string, fundo: string, texto: string, destaque: string) =>
    enviar("/canais/padrao/cores", { tema, fundo, texto, destaque });

  async function gerarVideo(texto = "Guarde seu dinheiro.") {
    const { id } = roteiros.criar({ titulo: "Node", texto, canal: "padrao" });
    roteiros.aprovar(id);
    const { id: video } = estudio.pedir(id, "voz-a");
    await estudio.parado();
    expect(estudio.buscar(video).estado).toBe("pronto");
    return { video, plano: planos.at(-1)! };
  }
  // A cena no meio da frase (o título e a frase duram 4 s cada).
  const naFrase = (plano: Plano) => cenaNo(plano, 239);

  it("R1. QUANDO um tema é escolhido pela tela, DEVE gerar o vídeo nele", async () => {
    const html = await tenants();
    for (const nome of ["Terminal", "Claro", "Quadro-negro", "Revista"]) {
      expect(html).toContain(`>${nome}</option>`);
    }
    const fundos = new Set<string>();
    for (const tema of TEMAS) {
      expect((await escolher(tema)).status).toBe(303);
      fundos.add(naFrase((await gerarVideo()).plano).estilo.fundo);
    }
    expect(fundos.size).toBe(4);
    expect((await escolher("neon")).status).toBe(422);
  });

  it("R2. QUANDO as três cores são trocadas e depois restauradas, DEVE usar as trocadas e depois as originais", async () => {
    await escolher("claro");
    const originais = naFrase((await gerarVideo()).plano).estilo;
    expect((await colorir("claro", "#000000", "#ffffff", "#ffff00")).status).toBe(303);
    expect(naFrase((await gerarVideo()).plano).estilo).toMatchObject({
      fundo: "#000000",
      texto: "#ffffff",
      destaque: "#ffff00",
    });
    expect(await tenants()).toContain("Voltar às cores originais");
    expect((await enviar("/canais/padrao/cores/originais", { tema: "claro" })).status).toBe(303);
    expect(naFrase((await gerarVideo()).plano).estilo).toEqual(originais);
    expect(await tenants()).not.toContain("Voltar às cores originais");
  });

  it("R3. QUANDO o contraste entre texto ou destaque e o fundo é menor que 4,5:1, DEVE recusar", async () => {
    // #777777 sobre branco dá 4,48:1; #767676 dá 4,54:1.
    for (const [texto, destaque] of [
      ["#777777", "#000000"],
      ["#000000", "#777777"],
    ]) {
      const resposta = await colorir("terminal", "#ffffff", texto!, destaque!);
      expect(resposta.status).toBe(422);
      expect(resposta.html).toContain("4,5:1");
    }
    expect((await gerarVideo()).plano.visual).toBeUndefined();
    expect((await colorir("terminal", "#ffffff", "#767676", "#767676")).status).toBe(303);
  });

  it('R4. QUANDO o assunto é Finanças e a frase fala em "dinheiro", DEVE mostrar um ícone de finanças', async () => {
    await escolher("terminal", "financas");
    const { plano } = await gerarVideo("Guarde seu dinheiro.");
    expect(plano.ilustracoes[0]!.icone).toEqual(formasDe(TABELAS.financas.dinheiro!));
    expect(plano.ilustracoes[0]!.icone).not.toEqual(formasDe("terminal"));
  });

  it("R5. QUANDO o canal tem tema e logo, DEVE usar o fundo do tema também na tela final", async () => {
    const formulario = new FormData();
    formulario.set("logo", new Blob([new Uint8Array(PNG)]), "logo.png");
    expect((await enviar("/canais/padrao/logo", formulario)).status).toBe(303);
    await escolher("claro");
    const { plano } = await gerarVideo();
    const final = cenaNo(plano, plano.quadros - 1);
    expect(final.logo).toBeDefined();
    expect(final.estilo).toEqual(naFrase(plano).estilo);
  });

  it("R6. QUANDO o tema é trocado depois, o vídeo pronto DEVE continuar o mesmo", async () => {
    await escolher("revista");
    const { video } = await gerarVideo();
    const antes = readFileSync(estudio.caminhoDe(video));
    await escolher("claro", "historia");
    await colorir("claro", "#000000", "#ffffff", "#ffff00");
    expect(readFileSync(estudio.caminhoDe(video))).toEqual(antes);
    expect(planos).toHaveLength(1);
  });

  it("R6. QUANDO o tema é trocado durante a geração, DEVE usar o do começo dela", async () => {
    await escolher("revista");
    duranteANarracao = () => escolher("claro");
    expect((await gerarVideo()).plano.visual).toEqual({ tema: "revista" });
  });

  it("R7. QUANDO o canal é antigo, DEVE gerar o mesmo plano de vídeo de hoje", async () => {
    const { plano } = await gerarVideo("Depois divide a lista.");
    const narracao: Narracao = {
      voz: "voz-a",
      duracao: 8,
      trechos: [
        { frase: "Node", titulo: true, legendas: [], blocos: [], audio: "a", inicio: 0, duracao: 4 },
        {
          frase: "Depois divide a lista.",
          legendas: [],
          blocos: [{ texto: "Depois divide a lista.", inicio: 4, fim: 8 }],
          audio: "b",
          inicio: 4,
          duracao: 4,
        },
      ],
    };
    const deHoje = planejar("Node", narracao);
    expect(plano.visual).toBeUndefined();
    expect(plano.ilustracoes).toEqual(deHoje.ilustracoes);
    expect(plano.titulo).toEqual(deHoje.titulo);
    expect(naFrase(plano).estilo).toMatchObject({
      fundo: "#0d1117",
      texto: "#e6edf3",
      destaque: "#3fb950",
      caixa: "#161b22",
      fonte: "'DejaVu Sans Mono', monospace",
    });
  });

  // Larguras em frações do tamanho da letra, no negrito, das letras mais largas
  // das DejaVu: a pior linha que um título pode ter.
  const MAIS_LARGA = { terminal: 0.602, claro: 1.103, "quadro-negro": 1.103, revista: 1.128 };

  it("R8. QUANDO o título tem 100 caracteres, DEVE caber em todos os temas", () => {
    const silencio: Narracao = { voz: "voz-a", duracao: 1, trechos: [] };
    for (const tema of TEMAS) {
      for (const titulo of ["W".repeat(100), "WWWW ".repeat(20)]) {
        const visual = { tema, assunto: "computacao" as const };
        const { tamanho, blocos } = planejar(titulo, silencio, undefined, visual).titulo;
        const linhas = blocos.flat();
        expect(linhas.join("").replaceAll(" ", "")).toBe(titulo.replaceAll(" ", ""));
        expect(linhas.length * tamanho * 1.35, tema).toBeLessThanOrEqual(AREAS.titulo.altura);
        for (const linha of linhas) {
          const letras = linha.replaceAll(" ", "").length;
          const largura = (letras * MAIS_LARGA[tema] + (linha.length - letras) * 0.35) * tamanho;
          expect(largura, tema).toBeLessThanOrEqual(AREAS.titulo.largura);
        }
      }
    }
  });
});
