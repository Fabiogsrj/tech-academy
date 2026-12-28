import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { emBlocos, emendar, temporizar } from "../../../src/narracao/legendas.js";
import { narrar } from "../../../src/narracao/narrar.js";
import { sintetizadorPiper } from "../../../src/narracao/piper.js";
import { aplicarPronuncia } from "../../../src/narracao/pronuncia.js";
import { listarVozes } from "../../../src/narracao/vozes.js";
import { lerAudio } from "../../../src/narracao/wav.js";
import { wav, wavCom, type Parte } from "../../apoio/wav.js";

let pasta: string;
beforeEach(() => {
  pasta = mkdtempSync(join(tmpdir(), "narracao-"));
});
afterEach(() => rmSync(pasta, { recursive: true, force: true }));

const gravar = (nome: string, conteudo: Buffer | string = "") => {
  const caminho = join(pasta, nome);
  writeFileSync(caminho, conteudo);
  return caminho;
};

describe("emBlocos", () => {
  it("separa 12 palavras em 5, 5 e 2", () => {
    expect(emBlocos("a b c d e f g h i j k l")).toEqual(["a b c d e", "f g h i j", "k l"]);
  });

  it("não cria bloco vazio com exatamente 5 palavras", () => {
    expect(emBlocos("a b c d e")).toEqual(["a b c d e"]);
  });

  it("não conta pontuação solta como palavra, mas a mantém", () => {
    expect(emBlocos("— a b c d e — f")).toEqual(["— a b c d e —", "f"]);
  });

  it("ignora espaços repetidos", () => {
    expect(emBlocos("  a   b ")).toEqual(["a b"]);
  });

  it("devolve lista vazia sem texto", () => {
    expect(emBlocos("")).toEqual([]);
  });
});

describe("temporizar", () => {
  it("divide o tempo por letras e algarismos, ignorando sinais", () => {
    expect(temporizar(["ab, — !", "é2026..."], 10, 17)).toEqual([
      { texto: "ab, — !", inicio: 10, fim: 12 },
      { texto: "é2026...", inicio: 12, fim: 17 },
    ]);
  });

  it("não conta o acento separado da letra", () => {
    const blocos = temporizar(["e\u0301", "a"], 0, 2);
    expect(blocos.map((b) => b.fim)).toEqual([1, 2]);
  });

  it("emenda os blocos e termina exatamente no fim da frase", () => {
    const [inicio, fim] = [0.1, 0.7];
    const blocos = temporizar(["a", "bb", "cccc"], inicio, fim);
    expect(blocos[0]?.inicio).toBe(inicio);
    expect(blocos[1]?.inicio).toBe(blocos[0]?.fim);
    expect(blocos[2]?.inicio).toBe(blocos[1]?.fim);
    expect(blocos[2]?.fim).toBe(fim);
  });

  it("dá o tempo todo ao bloco sem letra nem algarismo", () => {
    expect(temporizar(["..."], 1, 4)).toEqual([{ texto: "...", inicio: 1, fim: 4 }]);
  });

  it("devolve vazio sem blocos", () => {
    expect(temporizar([], 0, 1)).toEqual([]);
  });
});

describe("emendar", () => {
  const bloco = (inicio: number, fim: number) => ({ texto: "a", inicio, fim });

  it("estica só o último bloco de cada frase até a fala seguinte ou o fim do vídeo", () => {
    const frases = [[bloco(1, 2), bloco(2, 3)], [bloco(5, 6)]];
    expect(emendar(frases, 8)).toEqual([
      [bloco(1, 2), { ...bloco(2, 5), fimDaFala: 3 }],
      [{ ...bloco(5, 8), fimDaFala: 6 }],
    ]);
  });

  it("não mexe no bloco que já vai até lá", () => {
    const frases = [[bloco(0, 2)], [bloco(2, 3)]];
    expect(emendar(frases, 3)).toStrictEqual(frases);
  });

  it("vai até o fim do vídeo quando a frase seguinte não tem bloco", () => {
    expect(emendar([[bloco(0, 1)], []], 4)).toEqual([[{ ...bloco(0, 4), fimDaFala: 1 }], []]);
  });
});

describe("aplicarPronuncia", () => {
  it("não diferencia maiúsculas e troca todas as ocorrências", () => {
    expect(aplicarPronuncia("api e Api.", { API: "a pê i" })).toBe("a pê i e a pê i.");
  });

  it("respeita a palavra inteira, inclusive com acento e número", () => {
    const texto = "éAPI APIé API2 2API APIs";
    expect(aplicarPronuncia(texto, { API: "x" })).toBe(texto);
  });

  it("prefere a entrada mais longa e não troca o que já foi trocado", () => {
    const dicionario = { Node: "nôudi", "Node.js": "nôudi jota esse", nôudi: "errado" };
    expect(aplicarPronuncia("Node.js e Node", dicionario)).toBe("nôudi jota esse e nôudi");
  });

  it("trata a entrada como texto, não como expressão", () => {
    expect(aplicarPronuncia("C++ e a.b axb", { "C++": "cê", "a.b": "y" })).toBe("cê e y axb");
  });

  it("mantém o texto com dicionário vazio ou entrada vazia", () => {
    expect(aplicarPronuncia("Um dois.", {})).toBe("Um dois.");
    expect(aplicarPronuncia("Um dois.", { "": "x" })).toBe("Um dois.");
  });
});

describe("listarVozes", () => {
  it("lista em ordem só as vozes com modelo e configuração", () => {
    for (const nome of ["b.onnx", "b.onnx.json", "a.onnx", "a.onnx.json", "c.onnx", "d.onnx.json"]) {
      gravar(nome);
    }
    expect(listarVozes(pasta)).toEqual(["a", "b"]);
  });

  it("devolve vazio quando a pasta não existe", () => {
    expect(listarVozes(join(pasta, "nada"))).toEqual([]);
  });

  it("não esconde outros erros de leitura", () => {
    expect(() => listarVozes(gravar("arquivo"))).toThrow("ENOTDIR");
  });
});

describe("lerAudio", () => {
  it("lê o tamanho dos dados e a taxa", () => {
    expect(lerAudio(gravar("a.wav", wav(1.5)))).toEqual({
      bytes: 3000,
      bytesPorSegundo: 2000,
      fala: { de: 0, ate: 3000 },
    });
  });

  it("pula blocos desconhecidos, com alinhamento em par", () => {
    const base = wav(1);
    const extra = Buffer.from("LIST\x03\x00\x00\x00abc\x00", "binary");
    const arquivo = Buffer.concat([base.subarray(0, 12), extra, base.subarray(12)]);
    expect(lerAudio(gravar("a.wav", arquivo))).toMatchObject({ bytes: 2000, bytesPorSegundo: 2000 });
  });

  const falaDe = (...partes: Parte[]) => lerAudio(gravar("a.wav", wavCom(...partes))).fala;

  // 2% de 32768 é 655,36.
  it.each([
    [655, { de: 0, ate: 600 }],
    [-655, { de: 0, ate: 600 }],
    [656, { de: 200, ate: 400 }],
    [-656, { de: 200, ate: 400 }],
    [-32768, { de: 200, ate: 400 }],
  ])("trata a amostra %i como silêncio só abaixo de 2%% do máximo", (amplitude, fala) => {
    expect(falaDe([0.1, 0], [0.1, amplitude], [0.1, 0])).toEqual(fala);
  });

  it("acha a fala de uma amostra só, no começo ou no fim do áudio", () => {
    expect(falaDe([0.001, 9000], [0.009, 0])).toEqual({ de: 0, ate: 2 });
    expect(falaDe([0.009, 0], [0.001, 9000])).toEqual({ de: 18, ate: 20 });
  });

  it("não procura som fora dos dados do áudio", () => {
    const depois = Buffer.from([0x10, 0x27]);
    const arquivo = Buffer.concat([wav(0.1), depois]);
    expect(lerAudio(gravar("a.wav", arquivo)).fala).toEqual({ de: 0, ate: 200 });
  });

  it("lê até onde o arquivo vai quando os dados estão incompletos", () => {
    const cortado = wavCom([0.1, 0], [0.1, 9000]).subarray(0, 44 + 301);
    expect(lerAudio(gravar("a.wav", cortado)).fala).toEqual({ de: 200, ate: 300 });
  });

  it("recusa amostra que não é de 16 bits", () => {
    const arquivo = wav(1);
    arquivo.writeUInt16LE(8, 34);
    expect(() => lerAudio(gravar("a.wav", arquivo))).toThrow("WAV inválido");
  });

  it.each([
    ["que não é WAV", Buffer.from("nada disso aqui")],
    ["RIFF de outro tipo", Buffer.from("RIFF\x00\x00\x00\x00AVI ", "binary")],
    ["de outro contêiner", Buffer.concat([Buffer.from("XXXX"), wav(1).subarray(4)])],
    ["sem dados", wav(1).subarray(0, 36)],
    ["sem formato", Buffer.concat([wav(1).subarray(0, 12), wav(1).subarray(36)])],
  ])("recusa arquivo %s", (_caso, conteudo) => {
    expect(() => lerAudio(gravar("a.wav", conteudo))).toThrow("WAV inválido");
  });
});

describe("sintetizadorPiper", () => {
  it("chama o piper com o modelo, a saída e o texto depois de --", async () => {
    const chamadas: unknown[] = [];
    const sintetizar = sintetizadorPiper(async (programa, argumentos) => {
      chamadas.push([programa, argumentos]);
    });
    await sintetizar("m.onnx", "-5 graus.", "s.wav");
    expect(chamadas).toEqual([["piper", ["-m", "m.onnx", "-f", "s.wav", "--", "-5 graus."]]]);
  });

  it("repassa a falha do programa", async () => {
    const sintetizar = sintetizadorPiper(() => Promise.reject(new Error("sem piper")));
    await expect(sintetizar("m", "t", "s")).rejects.toThrow("sem piper");
  });
});

describe("narrar", () => {
  const roteiro = { id: "1", titulo: "T", texto: "Um. Dois.", estado: "aprovado" as const };

  it("usa o modelo da voz e devolve áudio, início e duração de cada frase", async () => {
    gravar("v.onnx");
    gravar("v.onnx.json");
    const modelos: string[] = [];
    const destino = join(pasta, "a", "b");
    const narracao = await narrar(roteiro, {
      voz: "v",
      destino,
      pastaDeVozes: pasta,
      sintetizar: async (modelo, texto, arquivo) => {
        modelos.push(modelo);
        writeFileSync(arquivo, wav({ T: 1, "Um.": 1.5 }[texto] ?? 2));
      },
    });
    expect(modelos).toEqual(Array(3).fill(join(pasta, "v.onnx")));
    expect(narracao).toEqual({
      voz: "v",
      duracao: 4.5,
      trechos: [
        {
          titulo: true,
          frase: "T",
          legendas: [],
          blocos: [],
          audio: join(destino, "frase-1.wav"),
          inicio: 0,
          duracao: 1,
        },
        {
          frase: "Um.",
          legendas: ["Um."],
          blocos: [{ texto: "Um.", inicio: 1, fim: 2.5 }],
          audio: join(destino, "frase-2.wav"),
          inicio: 1,
          duracao: 1.5,
        },
        {
          frase: "Dois.",
          legendas: ["Dois."],
          blocos: [{ texto: "Dois.", inicio: 2.5, fim: 4.5 }],
          audio: join(destino, "frase-3.wav"),
          inicio: 2.5,
          duracao: 2,
        },
      ],
    });
  });

  it("informa a duração real arredondada para cima", async () => {
    gravar("v.onnx");
    gravar("v.onnx.json");
    const pedido = narrar(roteiro, {
      voz: "v",
      destino: pasta,
      pastaDeVozes: pasta,
      sintetizar: async (_modelo, _texto, arquivo) => writeFileSync(arquivo, wav(20.001)),
    });
    await expect(pedido).rejects.toThrow("a narração tem 60,01 s; o limite é 60 s");
  });
});
