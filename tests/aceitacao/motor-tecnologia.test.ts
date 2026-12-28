// Testes de aceitação da spec specs/05-motor-tecnologia.md.
// Protegido: só muda com aprovação humana (CODEOWNERS).
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cenaNo, metadados, type Elemento } from "../../src/motor/tecnologia/cena.js";
import { motorDeTecnologia } from "../../src/motor/tecnologia/motor.js";
import { planejar, type Plano } from "../../src/motor/tecnologia/plano.js";
import { narrar } from "../../src/narracao/narrar.js";
import { abrirRoteiros, type Roteiros } from "../../src/roteiro/roteiros.js";
import { wav } from "../apoio/wav.js";

// Junta o que já foi digitado e o que falta, linha a linha.
const linhas = (elemento: Elemento | undefined) =>
  elemento?.blocos.flat().map((linha) => linha.digitado + linha.resto) ?? [];

describe("Motor de tecnologia (aceitação)", () => {
  let pasta: string;
  let roteiros: Roteiros;
  let falado: string[];

  beforeEach(() => {
    pasta = mkdtempSync(join(tmpdir(), "motor-"));
    roteiros = abrirRoteiros(pasta);
    writeFileSync(join(pasta, "voz-a.onnx"), "");
    writeFileSync(join(pasta, "voz-a.onnx.json"), "{}");
    falado = [];
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  const criar = (texto: string) => roteiros.criar({ titulo: "Título do vídeo", texto });
  const aprovado = (texto: string) => roteiros.aprovar(criar(texto).id);

  const narrado = (texto: string, segundosPorFrase: number) =>
    narrar(aprovado(texto), {
      voz: "voz-a",
      pastaDeVozes: pasta,
      destino: join(pasta, "narracao"),
      sintetizar: async (_modelo, frase, arquivo) => {
        falado.push(frase);
        writeFileSync(arquivo, wav(segundosPorFrase));
      },
    });

  const planoDe = async (texto: string, segundos: number) =>
    planejar("Título do vídeo", await narrado(texto, segundos));

  it("R1. QUANDO a narração tem 20 s, DEVE planejar 600 quadros em 1080x1920", async () => {
    // 10 s de título e 10 s de frase.
    const plano = await planoDe("Um.", 10);
    expect(metadados(plano)).toEqual({
      durationInFrames: 600,
      fps: 30,
      width: 1080,
      height: 1920,
    });
  });

  it("R3. QUANDO o vídeo começa, DEVE mostrar o título até o quadro 60", async () => {
    const plano = await planoDe("Um.", 2);
    // O título é falado em 2 s; o quadro 60 já é o primeiro depois (0 a 59).
    expect(linhas(cenaNo(plano, 0).titulo).join(" ")).toBe("Título do vídeo");
    expect(linhas(cenaNo(plano, 59).titulo).join(" ")).toBe("Título do vídeo");
    expect(cenaNo(plano, 60).titulo).toBeUndefined();
  });

  it("R4. QUANDO um bloco vai de 1 s a 2 s, DEVE ocupar os quadros 30 a 59", () => {
    const plano: Plano = planejar("Título", {
      voz: "voz-a",
      duracao: 3,
      trechos: [
        {
          frase: "Um.",
          legendas: ["Um."],
          blocos: [{ texto: "Um.", inicio: 1, fim: 2 }],
          audio: "frase-1.wav",
          inicio: 1,
          duracao: 1,
        },
      ],
    });
    expect(cenaNo(plano, 29).legenda).toBeUndefined();
    expect(linhas(cenaNo(plano, 30).legenda)).toEqual(["Um."]);
    expect(linhas(cenaNo(plano, 59).legenda)).toEqual(["Um."]);
    expect(cenaNo(plano, 60).legenda).toBeUndefined();
  });

  it('R5. QUANDO a frase é "Rode `npm ci` agora.", DEVE mostrar "npm ci" como código e falar e legendar sem crases', async () => {
    const plano = await planoDe("Antes.\nRode `npm ci` agora.\nDepois.", 2);
    expect(falado).toEqual(["Título do vídeo", "Antes.", "Rode npm ci agora.", "Depois."]);
    expect(linhas(cenaNo(plano, 120).legenda)).toEqual(["Rode npm ci agora."]);
    expect(cenaNo(plano, 119).codigo).toBeUndefined();
    expect(linhas(cenaNo(plano, 120).codigo)).toEqual(["npm ci"]);
    expect(linhas(cenaNo(plano, 179).codigo)).toEqual(["npm ci"]);
    expect(cenaNo(plano, 180).codigo).toBeUndefined();
  });

  it("R5. QUANDO há uma crase sem par, DEVE tratá-la como texto comum", async () => {
    const plano = await planoDe("Use a ` crase.", 2);
    expect(falado).toEqual(["Título do vídeo", "Use a ` crase."]);
    expect(linhas(cenaNo(plano, 90).legenda).join(" ")).toBe("Use a ` crase.");
    expect(cenaNo(plano, 90).codigo).toBeUndefined();
  });

  it("R5. QUANDO o código tem ponto seguido de espaço, DEVE mantê-lo inteiro na mesma frase", async () => {
    const plano = await planoDe("Rode `git add . && git commit` agora.", 3);
    expect(falado).toEqual(["Título do vídeo", "Rode git add . && git commit agora."]);
    expect(linhas(cenaNo(plano, 150).codigo)).toEqual(["git add . && git commit"]);
  });

  it("R6. QUANDO o código passa de 60 caracteres, DEVE quebrar em linhas", async () => {
    const codigo = "docker run --rm --volume dados:/app/dados --publish 3000:3000 tech-academy";
    const plano = await planoDe(`Rode \`${codigo}\`.`, 4);
    const quebrado = linhas(cenaNo(plano, 180).codigo);
    expect(quebrado.length).toBeGreaterThan(1);
    expect(quebrado.every((linha) => linha.length <= 60)).toBe(true);
    expect(quebrado.join(" ")).toBe(codigo);
  });

  it("R7. QUANDO o roteiro não está aprovado, o motor DEVE recusar", async () => {
    const narracao = await narrado("Um.", 1);
    let renderizou = false;
    const motor = motorDeTecnologia(async () => {
      renderizou = true;
    });
    const destino = join(pasta, "videos", "video.mp4");
    const rascunho = criar("Um.");
    const arquivado = roteiros.arquivar(criar("Dois.").id);
    await expect(motor(rascunho, narracao, destino)).rejects.toThrow("aprovado");
    await expect(motor(arquivado, narracao, destino)).rejects.toThrow("aprovado");
    expect(renderizou).toBe(false);
  });
});
