import { describe, expect, it } from "vitest";
import { destaqueDe } from "../../../src/motor/tecnologia/destaque.js";

const textos = (frase: string) => destaqueDe(frase)?.textos;
const tipo = (frase: string) => destaqueDe(frase)?.tipo;

describe("comparação", () => {
  it.each([
    ["Merge Sort versus Quick Sort: quem ganha?", ["Merge Sort", "Quick Sort"]],
    ["REST vs GraphQL.", ["REST", "GraphQL"]],
    ["Compare um banco de dados VS uma planilha.", ["banco de dados", "planilha"]],
    ["Prefira o mapa em vez de um vetor quando buscar.", ["mapa", "vetor"]],
    ["Use filas de da em vez de do pilhas da.", ["filas", "pilhas"]],
  ])("%s", (frase, lados) => {
    expect(destaqueDe(frase)).toEqual({ tipo: "lado a lado", textos: lados });
  });

  it.each([
    "Em vez de ordenar, pare.",
    "Fila em vez de.",
    "Fila em vez de um.",
    "Grande fila circular dupla em vez de pilha.",
    "Pilha em vez de grande fila circular dupla.",
    "Fila, em vez de pilha.",
    "Fila em vez que pilha.",
    "Fila em caso de pilha.",
    "Fila na vez de pilha.",
  ])("não serve: %s", (frase) => {
    expect(tipo(frase)).not.toBe("lado a lado");
  });

  it("vem antes do número", () => {
    expect(tipo("São 10 filas versus 20 pilhas.")).toBe("lado a lado");
  });
});

describe("número", () => {
  it.each([
    ["São 500 itens.", "500"],
    ["Caiu 2,5% no mês.", "2,5%"],
    ["De 5 a 10.", "10"],
    ["São 10 mil linhas.", "10 mil"],
    ["São 2,5 MILHÕES.", "2,5 MILHÕES"],
    ["Mil itens.", "Mil"],
    ["São vinte e cinco mil e pronto.", "vinte e cinco mil"],
    ["Um milhão e quinhentos mil.", "Um milhão e quinhentos mil"],
    ["São mil e tantas.", "mil"],
    ["Um bilhão, ou 3 vezes.", "3"],
    ["São 3 e depois mais.", "3"],
  ])("%s", (frase, quantidade) => {
    expect(destaqueDe(frase)).toEqual({ tipo: "destaque", textos: [quantidade] });
  });

  it.each(["Duas ideias.", "Um dia e uma noite.", "Use H264 e O(n2) aqui.", "Versão v2.x nova."])(
    "não é quantidade: %s",
    (frase) => {
      expect(tipo(frase)).not.toBe("destaque");
    },
  );

  it("vem antes da lista", () => {
    expect(textos("Leia, some e grave 3.")).toEqual(["3"]);
  });
});

describe("lista", () => {
  it.each([
    ["Depois repete, compara e troca.", ["repete", "compara", "troca"]],
    ["Ele é rápido, simples e barato.", ["rápido", "simples", "barato"]],
    ["Três partes: entrada, processo e saída.", ["entrada", "processo", "saída"]],
    ["Tem C++, C# e Go.", ["C++", "C#", "Go"]],
    ["Lê E grava E apaga.", ["Lê", "grava", "apaga"]],
    ["Lê, grava, apaga, e também avisa todo mundo agora.", ["Lê", "grava", "apaga"]],
    ["Nada aqui serve mesmo. Lê, grava, apaga.", ["Lê", "grava", "apaga"]],
  ])("%s", (frase, itens) => {
    expect(destaqueDe(frase)).toEqual({ tipo: "lista", textos: itens });
  });

  it.each([
    "Lê e grava.",
    "Lê, grava, mas não apaga nada.",
    "Lê, grava e apaga tudo de uma vez.",
    "Lê, grava. Apaga.",
    "Lê, grava, por isso.",
    "Funciona, mas é muito lento.",
  ])("não serve: %s", (frase) => {
    expect(tipo(frase)).not.toBe("lista");
  });
});

describe("nome próprio", () => {
  it.each([
    ["O Merge Sort divide.", "Merge Sort"],
    ["Conheça o Quick Sort agora.", "Quick Sort"],
    ["Python usa o Timsort.", "Timsort"],
    ["Merge Sort perde para Quick Sort.", "Quick Sort"],
    ["Python, Ruby também.", "Ruby"],
    ["Rápido, como o Go.", "Go"],
    ["(veja) o Linux.", "Linux"],
    ["Fale de Java ou Kotlin.", "Java"],
    ["Funciona. Depois o Redis responde.", "Redis"],
  ])("%s", (frase, nome) => {
    expect(destaqueDe(frase)).toEqual({ tipo: "nome", textos: [nome] });
  });

  it.each(["Python é ótimo.", "Merge Sort.", "Funciona. Depois para.", "O(n) é linear.", "...", ""])(
    "não há: %s",
    (frase) => {
      expect(destaqueDe(frase)).toBeUndefined();
    },
  );
});
