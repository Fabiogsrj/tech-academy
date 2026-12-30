import { describe, expect, it } from "vitest";
import { cenaNo } from "../../../src/motor/tecnologia/cena.js";
import { planejar, type Plano } from "../../../src/motor/tecnologia/plano.js";
import type { Narracao, Trecho } from "../../../src/narracao/narrar.js";

const trecho = (frase: string, inicio: number, fim: number): Trecho => ({
  frase,
  legendas: [frase],
  blocos: [{ texto: frase, inicio, fim }],
  audio: `/n/${inicio}.wav`,
  inicio,
  duracao: fim - inicio,
});

const narracao = (duracao: number, ...trechos: Trecho[]): Narracao => ({
  voz: "voz-a",
  duracao,
  trechos,
});

const titulo = (duracao: number): Trecho => ({
  ...trecho("título", 0, duracao),
  titulo: true,
  blocos: [],
});
// Um vídeo só com o título, falado no tempo todo.
const soTitulo = (duracao: number) => narracao(duracao, titulo(duracao));

describe("plano", () => {
  it("arredonda os quadros para cima, sem cortar o áudio nem criar quadro por sobra de conta", () => {
    expect(planejar("T", narracao(1.01)).quadros).toBe(31);
    expect(planejar("T", narracao(0.1 + 0.2)).quadros).toBe(9);
  });

  it("põe cada áudio no quadro em que a frase começa", () => {
    const plano = planejar("T", narracao(4, trecho("Um.", 0, 1.5), trecho("Dois.", 1.5, 4)));
    expect(plano.audios).toEqual([
      { origem: "/n/0.wav", arquivo: "frase-1.wav", de: 0 },
      { origem: "/n/1.5.wav", arquivo: "frase-2.wav", de: 45 },
    ]);
  });

  it("mantém o título na tela só enquanto o áudio dele toca", () => {
    const plano = planejar("T", narracao(9, titulo(3.5), trecho("Um.", 3.5, 9)));
    expect(plano.titulo).toMatchObject({ de: 0, ate: 105 });
  });

  it("não mostra o título quando a narração não o fala", () => {
    expect(planejar("T", narracao(3, trecho("Um.", 0, 3))).titulo).toMatchObject({ ate: 0 });
  });

  it("não faz legenda, código nem bloco visual do título, mas toca o áudio dele", () => {
    const doTitulo = { ...trecho("`ls`", 0, 2), titulo: true as const };
    const plano = planejar("T", narracao(2, doTitulo));
    expect([plano.legendas, plano.codigos, plano.ilustracoes]).toEqual([[], [], []]);
    expect(plano.audios).toHaveLength(1);
  });
});

describe("cena", () => {
  const texto = (plano: Plano, quadro: number) =>
    cenaNo(plano, quadro).titulo!.blocos.flat();

  it("digita o título aos poucos, com o cursor onde está digitando", () => {
    // "abcdefghij klmnopqrst" tem 21 letras; a digitação leva 30 quadros.
    const plano = planejar("abcdefghij klmnopqrst", soTitulo(5));
    expect(texto(plano, 0)).toEqual([
      { digitado: "a", resto: "bcdefghij", cursor: true },
      { digitado: "", resto: "klmnopqrst", cursor: false },
    ]);
    expect(texto(plano, 19)).toEqual([
      { digitado: "abcdefghij", resto: "", cursor: false },
      { digitado: "klmn", resto: "opqrst", cursor: true },
    ]);
    expect(texto(plano, 29)).toEqual([
      { digitado: "abcdefghij", resto: "", cursor: false },
      { digitado: "klmnopqrst", resto: "", cursor: true },
    ]);
    expect(texto(plano, 45)).toEqual(texto(plano, 29));
  });

  it("termina de digitar na primeira metade de um texto curto", () => {
    const plano = planejar("abcdefgh", soTitulo(0.4));
    expect(texto(plano, 0)[0]!.digitado).toBe("ab");
    expect(texto(plano, 5)[0]!.digitado).toBe("abcdefgh");
  });

  it("digita a legenda até o fim da fala e a mantém até sair", () => {
    const bloco = { texto: "abcde", inicio: 1, fim: 3, fimDaFala: 2 };
    const plano = planejar("T", narracao(4, { ...trecho("abcde", 1, 2), blocos: [bloco] }));
    const legenda = (quadro: number) => cenaNo(plano, quadro).legenda?.blocos[0]![0]!.digitado;
    expect(legenda(30)).toBe("a");
    expect(legenda(58)).toBe("abcd");
    expect(legenda(59)).toBe("abcde");
    expect(legenda(89)).toBe("abcde");
    expect(legenda(90)).toBeUndefined();
  });

  it("leva a legenda do fim da narração até o último quadro, mesmo arredondando para cima", () => {
    const plano = planejar("T", narracao(1.01, trecho("Oi.", 0, 1.01)));
    expect(plano.quadros).toBe(31);
    expect(plano.legendas[0]).toMatchObject({ ate: 31, digitadoAte: 30 });
  });

  it("mostra um elemento que dura um quadro só já completo", () => {
    const plano = planejar("T", narracao(3, trecho("Oi.", 1, 1 + 1 / 30)));
    expect(cenaNo(plano, 30).legenda!.blocos[0]![0]!.digitado).toBe("Oi.");
  });

  it("não parte um emoji ao digitar", () => {
    const plano = planejar("🚀🚀", soTitulo(5));
    expect(texto(plano, 0)[0]!.digitado).toBe("🚀");
  });

  it("mostra os vários códigos da frase, cada um no seu bloco", () => {
    const plano = planejar("T", narracao(3, trecho("`a` e `b`", 0, 3)));
    expect(cenaNo(plano, 89).codigo!.blocos).toEqual([
      [{ digitado: "a", resto: "", cursor: false }],
      [{ digitado: "b", resto: "", cursor: true }],
    ]);
  });
});

describe("tela final com a logo", () => {
  const com = (duracao: number, logo?: string) => planejar("T", soTitulo(duracao), logo);

  it("acrescenta 60 quadros depois dos da narração", () => {
    expect(com(1.01, "/d/logos/abc.jpg")).toMatchObject({
      quadros: 91,
      logo: { origem: "/d/logos/abc.jpg", arquivo: "logo.jpg", de: 31 },
    });
    expect(com(1.01).quadros).toBe(31);
    expect(com(1.01).logo).toBeUndefined();
  });

  it("só mostra a logo depois da narração", () => {
    const plano = com(1, "/d/logos/abc.png");
    expect(cenaNo(plano, 29).logo).toBeUndefined();
    expect(cenaNo(plano, 30).logo).toBe("logo.png");
    expect(cenaNo(plano, 89).logo).toBe("logo.png");
    expect(cenaNo(com(1), 30).logo).toBeUndefined();
  });

  it("termina a legenda junto com a narração, sem invadir a tela final", () => {
    const plano = planejar("T", narracao(2, trecho("Um.", 0, 2)), "/d/a.png");
    expect(plano.legendas[0]!.ate).toBe(60);
  });
});
