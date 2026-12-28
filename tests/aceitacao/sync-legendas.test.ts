// Testes de aceitação da spec specs/08-sync-legendas.md.
// Protegido: só muda com aprovação humana (CODEOWNERS).
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cenaNo } from "../../src/motor/tecnologia/cena.js";
import { planejar } from "../../src/motor/tecnologia/plano.js";
import { narrar } from "../../src/narracao/narrar.js";
import { abrirRoteiros } from "../../src/roteiro/roteiros.js";
import { wavCom, type Parte } from "../apoio/wav.js";

const SOM = 10000;
// O título é falado antes do texto: 1 s (30 quadros) em todos os testes.
const TITULO: Parte[] = [[1, SOM]];

describe("Legendas sincronizadas com a voz (aceitação)", () => {
  let pasta: string;

  beforeEach(() => {
    pasta = mkdtempSync(join(tmpdir(), "sync-"));
    writeFileSync(join(pasta, "voz-a.onnx"), "");
    writeFileSync(join(pasta, "voz-a.onnx.json"), "{}");
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  // O áudio do título e depois um por frase, na ordem.
  const narrado = (texto: string, ...audios: Parte[][]) => {
    const roteiros = abrirRoteiros(pasta);
    const { id } = roteiros.criar({ titulo: "Título", texto });
    const falas = [TITULO, ...audios];
    let frase = 0;
    return narrar(roteiros.aprovar(id), {
      voz: "voz-a",
      pastaDeVozes: pasta,
      destino: join(pasta, "narracao"),
      sintetizar: async (_modelo, _texto, arquivo) => {
        writeFileSync(arquivo, wavCom(...falas[frase++]!));
      },
    });
  };

  const fala = async (...partes: Parte[]) => {
    const [bloco] = (await narrado("Um.", partes)).trechos[1]!.blocos;
    // Tempos da narração: os do áudio da frase mais 1 s do título.
    return [bloco!.inicio, bloco!.fimDaFala ?? bloco!.fim];
  };

  it("R1. QUANDO o áudio tem 0,25 s de silêncio, 1 s de som e 0,5 s de silêncio, DEVE considerar fala de 0,25 s a 1,25 s", async () => {
    expect(await fala([0.25, 0], [1, SOM], [0.5, 0])).toEqual([1.25, 2.25]);
  });

  it("R1. QUANDO há uma pausa no meio da frase, DEVE mantê-la dentro do trecho falado", async () => {
    expect(await fala([0.2, 0], [0.3, SOM], [1, 0], [0.5, SOM], [0.2, 0])).toEqual([1.2, 3]);
  });

  it("R1. QUANDO o áudio da frase é todo silêncio, DEVE usar a duração inteira", async () => {
    expect(await fala([1.5, 0])).toEqual([1, 2.5]);
  });

  it("R2. QUANDO a frase tem silêncio nas pontas, DEVE dividir só o trecho falado pelas letras de cada bloco", async () => {
    // Blocos de 21 letras e 4 algarismos, numa fala de 1 s a 3,5 s.
    const { trechos } = await narrado("Um dois três quatro cinco 2026.", [
      [1, 0],
      [2.5, SOM],
      [0.5, 0],
    ]);
    const [primeiro, ultimo] = trechos[1]!.blocos;
    expect([primeiro!.inicio, primeiro!.fim]).toEqual([2, 4.1]);
    expect([ultimo!.inicio, ultimo!.fimDaFala]).toEqual([4.1, 4.5]);
  });

  it("R3. QUANDO há pausa entre duas frases, DEVE manter o último bloco até a fala seguinte", async () => {
    const audio: Parte[] = [[0.5, 0], [1, SOM], [0.5, 0]];
    const plano = planejar("T", await narrado("Um. Dois.", audio, audio));
    const legenda = (quadro: number) =>
      cenaNo(plano, quadro).legenda?.blocos.flat().map((l) => l.digitado + l.resto);
    expect(legenda(44)).toBeUndefined();
    expect(legenda(45)).toEqual(["Um."]);
    // A segunda fala começa em 3,5 s (quadro 105); o vídeo acaba no quadro 149.
    expect(legenda(104)).toEqual(["Um."]);
    expect(legenda(105)).toEqual(["Dois."]);
    expect(legenda(149)).toEqual(["Dois."]);
  });

  it("R4. QUANDO um bloco vai do quadro 30 ao 90, DEVE terminar de ser digitado no quadro 89, com metade das letras no quadro 59", async () => {
    const plano = planejar("T", await narrado("abcdefghij.", [[1, 0], [2, SOM], [1, 0]]));
    const digitado = (quadro: number) => cenaNo(plano, quadro).legenda!.blocos[0]![0]!.digitado;
    // Os quadros 30 a 90 do nome do teste, mais os 30 do título.
    expect(digitado(60)).toBe("a");
    // "abcdefghij." tem 11 caracteres.
    expect(digitado(89)).toBe("abcdef");
    expect(digitado(118)).toBe("abcdefghij");
    expect(digitado(119)).toBe("abcdefghij.");
    // Depois de falado, fica na tela completo.
    expect(digitado(149)).toBe("abcdefghij.");
  });

  it("R6. QUANDO a narração tem 20 s, DEVE continuar planejando 600 quadros", async () => {
    // 1 s de título e duas frases de 9,5 s.
    const audio: Parte[] = [[1, 0], [7.5, SOM], [1, 0]];
    const narracao = await narrado("Um. Dois.", audio, audio);
    expect(narracao.duracao).toBe(20);
    expect(planejar("T", narracao).quadros).toBe(600);
  });
});
