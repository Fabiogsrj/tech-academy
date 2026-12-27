// Testes de aceitação da spec specs/04-narracao-legendas.md.
// Protegido: só muda com aprovação humana (CODEOWNERS).
// Falta o critério do R4 (tempos dos blocos): depende de resposta sobre a regra.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { narrar } from "../../src/narracao/narrar.js";
import { abrirRoteiros, type Roteiros } from "../../src/roteiro/roteiros.js";
import { wav } from "../apoio/wav.js";

describe("Narração e legendas (aceitação)", () => {
  let pasta: string;
  let roteiros: Roteiros;
  let falado: string[];
  let segundosPorFrase: number;

  beforeEach(() => {
    pasta = mkdtempSync(join(tmpdir(), "narracao-"));
    roteiros = abrirRoteiros(pasta);
    writeFileSync(join(pasta, "voz-a.onnx"), "");
    writeFileSync(join(pasta, "voz-a.onnx.json"), "{}");
    falado = [];
    segundosPorFrase = 1;
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  const criar = (texto: string) => roteiros.criar({ titulo: "Título", texto });
  const aprovado = (texto: string) => roteiros.aprovar(criar(texto).id);

  const pedir = (roteiro: ReturnType<typeof criar>, voz = "voz-a", dicionario = {}) =>
    narrar(roteiro, {
      voz,
      dicionario,
      pastaDeVozes: pasta,
      destino: join(pasta, "saida"),
      sintetizar: async (_modelo, texto, arquivo) => {
        falado.push(texto);
        writeFileSync(arquivo, wav(segundosPorFrase));
      },
    });

  it("R1. QUANDO o roteiro é rascunho ou arquivado, DEVE recusar", async () => {
    const rascunho = criar("Um.");
    const arquivado = roteiros.arquivar(criar("Dois.").id);
    await expect(pedir(rascunho)).rejects.toThrow("aprovado");
    await expect(pedir(arquivado)).rejects.toThrow("aprovado");
    expect(falado).toEqual([]);
  });

  it("R2. QUANDO a voz escolhida não está instalada, DEVE recusar e dizer qual", async () => {
    await expect(pedir(aprovado("Um."), "voz-b")).rejects.toThrow('"voz-b"');
    expect(falado).toEqual([]);
  });

  it("R3. QUANDO há 3 frases, DEVE gerar 3 trechos em ordem", async () => {
    const { trechos } = await pedir(aprovado("Um. Dois? Três!"));
    expect(trechos.map((t) => t.frase)).toEqual(["Um.", "Dois?", "Três!"]);
    expect(falado).toEqual(["Um.", "Dois?", "Três!"]);
    expect(trechos.map((t) => t.inicio)).toEqual([0, 1, 2]);
  });

  it('R5. QUANDO "API" está no dicionário como "a pê i", DEVE falar assim e legendar "API"', async () => {
    const { trechos } = await pedir(aprovado("A API caiu."), "voz-a", { API: "a pê i" });
    expect(falado).toEqual(["A a pê i caiu."]);
    expect(trechos[0]?.legendas).toEqual(["A API caiu."]);
  });

  it('R5. QUANDO o texto tem "APIs" e o dicionário só "API", DEVE não trocar', async () => {
    await pedir(aprovado("Duas APIs."), "voz-a", { API: "a pê i" });
    expect(falado).toEqual(["Duas APIs."]);
  });

  it("R6. QUANDO o áudio tem 60 s, DEVE aceitar; acima disso, recusar", async () => {
    segundosPorFrase = 20;
    const roteiro = aprovado("Um. Dois. Três.");
    await expect(pedir(roteiro)).resolves.toMatchObject({ duracao: 60 });
    segundosPorFrase = 20.5;
    await expect(pedir(roteiro)).rejects.toThrow("61,5 s");
  });

  it("R7. QUANDO o roteiro é editado e aprovado de novo, DEVE narrar de novo", async () => {
    const { id } = aprovado("Texto antigo.");
    await pedir(roteiros.buscar(id));
    roteiros.editar(id, { titulo: "Título", texto: "Texto novo." });
    const { trechos } = await pedir(roteiros.aprovar(id));
    expect(falado).toEqual(["Texto antigo.", "Texto novo."]);
    expect(trechos.map((t) => t.frase)).toEqual(["Texto novo."]);
  });
});
