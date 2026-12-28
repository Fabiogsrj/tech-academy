// Testes de aceitação da spec specs/04-narracao-legendas.md.
// Protegido: só muda com aprovação humana (CODEOWNERS).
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
    expect(trechos.map((t) => t.frase)).toEqual(["Título", "Um.", "Dois?", "Três!"]);
    expect(falado).toEqual(["Título", "Um.", "Dois?", "Três!"]);
    expect(trechos.map((t) => t.inicio)).toEqual([0, 1, 2, 3]);
  });

  it("R4. QUANDO a frase tem 12 palavras, DEVE gerar blocos de 5, 5 e 2, sem intervalo nem sobreposição, somando a duração da frase", async () => {
    segundosPorFrase = 12;
    const roteiro = aprovado("Antes. um um um um um um um um um um um um.");
    // O trecho 0 é o título.
    const trecho = (await pedir(roteiro)).trechos[2]!;
    expect(trecho.blocos.map((b) => b.texto.split(" ").length)).toEqual([5, 5, 2]);
    expect(trecho.blocos.map((b) => [b.inicio, b.fim])).toEqual([
      [24, 29],
      [29, 34],
      [34, 36],
    ]);
    const soma = trecho.blocos.reduce((total, b) => total + (b.fim - b.inicio), 0);
    expect(soma).toBe(trecho.duracao);
  });

  it('R4. QUANDO um bloco é só "2026.", DEVE receber tempo pelo peso 4', async () => {
    // Primeiro bloco: 21 letras; segundo: 4 algarismos.
    segundosPorFrase = 25;
    const { trechos } = await pedir(aprovado("Um dois três quatro cinco 2026."));
    // O título ocupa os primeiros 25 s.
    expect(trechos[1]?.blocos).toEqual([
      { texto: "Um dois três quatro cinco", inicio: 25, fim: 46 },
      { texto: "2026.", inicio: 46, fim: 50 },
    ]);
  });

  it("R4. QUANDO a frase não tem letra nem algarismo, o único bloco DEVE ficar com o tempo todo dela", async () => {
    segundosPorFrase = 3;
    const { trechos } = await pedir(aprovado("Antes.\n— ..."));
    expect(trechos[2]?.blocos).toEqual([{ texto: "— ...", inicio: 6, fim: 9 }]);
  });

  it('R5. QUANDO "API" está no dicionário como "a pê i", DEVE falar assim e legendar "API"', async () => {
    const { trechos } = await pedir(aprovado("A API caiu."), "voz-a", { API: "a pê i" });
    expect(falado).toEqual(["Título", "A a pê i caiu."]);
    expect(trechos[1]?.legendas).toEqual(["A API caiu."]);
  });

  it('R5. QUANDO o texto tem "APIs" e o dicionário só "API", DEVE não trocar', async () => {
    await pedir(aprovado("Duas APIs."), "voz-a", { API: "a pê i" });
    expect(falado).toEqual(["Título", "Duas APIs."]);
  });

  it("R6. QUANDO o áudio tem 60 s, DEVE aceitar; acima disso, recusar", async () => {
    // Título e três frases.
    segundosPorFrase = 15;
    const roteiro = aprovado("Um. Dois. Três.");
    await expect(pedir(roteiro)).resolves.toMatchObject({ duracao: 60 });
    segundosPorFrase = 15.375;
    await expect(pedir(roteiro)).rejects.toThrow("61,5 s");
  });

  it("R7. QUANDO o roteiro é editado e aprovado de novo, DEVE narrar de novo", async () => {
    const { id } = aprovado("Texto antigo.");
    await pedir(roteiros.buscar(id));
    roteiros.editar(id, { titulo: "Título", texto: "Texto novo." });
    const { trechos } = await pedir(roteiros.aprovar(id));
    expect(falado).toEqual(["Título", "Texto antigo.", "Título", "Texto novo."]);
    expect(trechos.map((t) => t.frase)).toEqual(["Título", "Texto novo."]);
  });
});
