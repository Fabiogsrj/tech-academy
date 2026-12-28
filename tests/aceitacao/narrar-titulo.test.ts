// Testes de aceitação da spec specs/09-narrar-titulo.md.
// Protegido: só muda com aprovação humana (CODEOWNERS).
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cenaNo, type Elemento } from "../../src/motor/tecnologia/cena.js";
import { planejar } from "../../src/motor/tecnologia/plano.js";
import { narrar } from "../../src/narracao/narrar.js";
import type { Dicionario } from "../../src/narracao/pronuncia.js";
import { abrirRoteiros, type Roteiros } from "../../src/roteiro/roteiros.js";
import { wav, wavCom } from "../apoio/wav.js";

const linhas = (elemento: Elemento | undefined) =>
  elemento?.blocos.flat().map((linha) => linha.digitado + linha.resto) ?? [];

describe("Narração do título (aceitação)", () => {
  let pasta: string;
  let roteiros: Roteiros;
  let falado: string[];

  beforeEach(() => {
    pasta = mkdtempSync(join(tmpdir(), "titulo-"));
    roteiros = abrirRoteiros(pasta);
    writeFileSync(join(pasta, "voz-a.onnx"), "");
    writeFileSync(join(pasta, "voz-a.onnx.json"), "{}");
    falado = [];
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  // O mesmo áudio para o título e para cada frase.
  const narrado = (titulo: string, texto: string, audio = wav(1), dicionario: Dicionario = {}) => {
    const { id } = roteiros.criar({ titulo, texto });
    return narrar(roteiros.aprovar(id), {
      voz: "voz-a",
      dicionario,
      pastaDeVozes: pasta,
      destino: join(pasta, "narracao"),
      sintetizar: async (_modelo, frase, arquivo) => {
        falado.push(frase);
        writeFileSync(arquivo, audio);
      },
    });
  };

  it('R1. QUANDO o título é "Algoritmos de ordenação" e o texto tem 3 frases, DEVE narrar 4 trechos, o título primeiro', async () => {
    const { trechos } = await narrado("Algoritmos de ordenação", "Um. Dois. Três.");
    const esperado = ["Algoritmos de ordenação", "Um.", "Dois.", "Três."];
    expect(trechos.map((t) => t.frase)).toEqual(esperado);
    expect(falado).toEqual(esperado);
    expect(trechos.map((t) => t.inicio)).toEqual([0, 1, 2, 3]);
  });

  it("R2. QUANDO o áudio do título tem silêncio nas pontas, DEVE contá-lo no tempo em que o título fica na tela; o texto começa depois", async () => {
    // 0,5 s de silêncio, 1 s de som e 0,5 s de silêncio: 60 quadros.
    const audio = wavCom([0.5, 0], [1, 10000], [0.5, 0]);
    const plano = planejar("Título", await narrado("Título", "Um.", audio));
    expect(linhas(cenaNo(plano, 59).titulo)).toEqual(["Título"]);
    expect(cenaNo(plano, 60).titulo).toBeUndefined();
    expect(plano.audios.map((a) => a.de)).toEqual([0, 60]);
    // A legenda espera a fala do texto, depois do silêncio dele.
    expect(cenaNo(plano, 74).legenda).toBeUndefined();
    expect(linhas(cenaNo(plano, 75).legenda)).toEqual(["Um."]);
  });

  it("R2. QUANDO o título é falado em 1,5 s, DEVE mostrá-lo do quadro 0 ao 44", async () => {
    const plano = planejar("Título", await narrado("Título", "Um. Dois.", wav(1.5)));
    expect(cenaNo(plano, 0).titulo).toBeDefined();
    expect(linhas(cenaNo(plano, 44).titulo)).toEqual(["Título"]);
    expect(cenaNo(plano, 45).titulo).toBeUndefined();
  });

  it("R3. QUANDO o título está na tela, DEVE não haver legenda nem ícone", async () => {
    const titulo = "Listas, filas e `pilhas`";
    const plano = planejar(titulo, await narrado(titulo, "Um.", wav(2)));
    for (let quadro = 0; quadro < 60; quadro++) {
      const cena = cenaNo(plano, quadro);
      expect(cena.titulo).toBeDefined();
      expect([cena.legenda, cena.bloco, cena.codigo]).toEqual([undefined, undefined, undefined]);
    }
    expect(cenaNo(plano, 60).bloco).toBeDefined();
    expect(cenaNo(plano, 60).legenda).toBeDefined();
  });

  it("R4. QUANDO o dicionário tem uma palavra do título, DEVE falar a pronúncia e mostrar a grafia original", async () => {
    const narracao = await narrado("A API", "Um.", wav(2), { API: "a pê i" });
    expect(falado[0]).toBe("A a pê i");
    expect(linhas(cenaNo(planejar("A API", narracao), 59).titulo)).toEqual(["A API"]);
  });

  it("R5. QUANDO título e texto somam mais de 60 s, DEVE recusar", async () => {
    await expect(narrado("Título", "Um.", wav(30))).resolves.toMatchObject({ duracao: 60 });
    await expect(narrado("Título", "Um.", wav(30.5))).rejects.toThrow("61 s");
  });

  it('R6. QUANDO o título é "O que é `npm ci`", DEVE falar e mostrar "O que é npm ci"', async () => {
    const titulo = "O que é `npm ci`";
    const narracao = await narrado(titulo, "Um.", wav(2));
    expect(falado[0]).toBe("O que é npm ci");
    const cena = cenaNo(planejar(titulo, narracao), 59);
    expect(linhas(cena.titulo).join(" ")).toBe("O que é npm ci");
    expect(cena.codigo).toBeUndefined();
  });

  it("R7. QUANDO o texto tem 150 palavras, DEVE permitir aprovar, qualquer que seja o título", () => {
    const texto = Array(150).fill("um").join(" ");
    const { id } = roteiros.criar({ titulo: "um título com várias palavras", texto });
    expect(roteiros.aprovar(id).estado).toBe("aprovado");
  });
});
