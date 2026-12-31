import { describe, expect, it } from "vitest";
import { cenaNo } from "../../../src/motor/tecnologia/cena.js";
import { formasDe, iconeDa, TABELAS } from "../../../src/motor/tecnologia/icones.js";
import {
  ajustarTexto,
  letraDo,
  MONOESPACADA,
  PROPORCIONAL,
  quebrarEmLinhas,
} from "../../../src/motor/tecnologia/layout.js";
import { planejar } from "../../../src/motor/tecnologia/plano.js";
import type { Tema } from "../../../src/motor/tecnologia/temas.js";
import type { Narracao } from "../../../src/narracao/narrar.js";

// Uma frase de 4 s (120 quadros).
const narracao = (frase: string): Narracao => ({
  voz: "voz-a",
  duracao: 4,
  trechos: [
    {
      frase,
      legendas: [frase],
      blocos: [{ texto: frase, inicio: 0, fim: 4 }],
      audio: "a.wav",
      inicio: 0,
      duracao: 4,
    },
  ],
});

const cena = (tema: Tema, quadro: number, frase = "Use fila em vez de pilha.") =>
  cenaNo(planejar("T", narracao(frase), undefined, { tema, assunto: "computacao" }), quadro);

const linhaDaLegenda = (tema: Tema, quadro: number) => cena(tema, quadro).legenda!.blocos[0]![0]!;

describe("entrada do texto em cada tema", () => {
  it("Terminal digita, com cursor, e não move nada", () => {
    const linha = linhaDaLegenda("terminal", 0);
    expect(linha).toMatchObject({ digitado: "U", cursor: true });
    expect(cena("terminal", 0).legenda!.movimento).toEqual({});
    expect(cena("terminal", 0).bloco!.movimentoDoIcone).toEqual({});
  });

  it("Quadro-negro escreve letra a letra, sem cursor", () => {
    expect(linhaDaLegenda("quadro-negro", 0)).toMatchObject({ digitado: "U", cursor: false });
    expect(cena("quadro-negro", 0).legenda!.movimento).toEqual({});
  });

  it("Claro faz o texto inteiro surgir em 15 quadros", () => {
    expect(linhaDaLegenda("claro", 0)).toMatchObject({ resto: "", cursor: false });
    expect(cena("claro", 0).legenda!.movimento).toEqual({ opacity: 1 / 15 });
    expect(cena("claro", 14).legenda!.movimento).toEqual({ opacity: 1 });
    expect(cena("claro", 0).bloco!.movimentoDoIcone).toEqual({ opacity: 1 / 15 });
    expect(cena("claro", 0).bloco!.textos[0]!.movimento).toEqual({ opacity: 1 / 15 });
    expect(cena("claro", 0).titulo).toBeUndefined();
  });

  it("Revista faz os blocos entrarem deslizando pela esquerda", () => {
    expect(linhaDaLegenda("revista", 0).resto).toBe("");
    expect(cena("revista", 0).legenda!.movimento).toEqual({ transform: "translateX(-93%)" });
    expect(cena("revista", 30).legenda!.movimento).toEqual({ transform: "translateX(0%)" });
    expect(cena("revista", 0).bloco!.movimentoDoIcone).toEqual({ transform: "translateX(-93%)" });
  });

  it("desenha o ícone traço a traço só no Terminal e no Quadro-negro", () => {
    const desenhado = (tema: Tema) => cena(tema, 0).bloco!.icone.map((t) => t.desenhado);
    for (const tema of ["terminal", "quadro-negro"] as const) {
      expect(desenhado(tema)[0]).toBeLessThan(1);
    }
    for (const tema of ["claro", "revista"] as const) {
      expect(new Set(desenhado(tema))).toEqual(new Set([1]));
    }
  });
});

describe("visual no plano", () => {
  const plano = (visual?: Parameters<typeof planejar>[3]) =>
    planejar("T", narracao("Um átomo."), undefined, visual);

  it("fica de fora no Terminal original, com qualquer assunto", () => {
    expect(plano({ tema: "terminal", assunto: "ciencia" })).not.toHaveProperty("visual");
    expect(plano()).not.toHaveProperty("visual");
  });

  it("vai com o tema e as cores trocadas", () => {
    const cores = { fundo: "#000000", texto: "#ffffff", destaque: "#ffff00" };
    expect(plano({ tema: "terminal", assunto: "ciencia", cores }).visual).toEqual({
      tema: "terminal",
      cores,
    });
    expect(plano({ tema: "claro", assunto: "ciencia" }).visual).toEqual({ tema: "claro" });
  });

  it("escolhe o ícone pelo assunto", () => {
    expect(plano({ tema: "terminal", assunto: "ciencia" }).ilustracoes[0]!.icone).toEqual(
      formasDe("atom"),
    );
    expect(plano().ilustracoes[0]!.icone).toEqual(formasDe("terminal"));
  });
});

describe("ícones por assunto", () => {
  it("só citam ícones que a biblioteca instalada tem", () => {
    for (const tabela of Object.values(TABELAS)) {
      for (const icone of new Set(Object.values(tabela))) {
        expect(formasDe(icone).length, icone).toBeGreaterThan(0);
      }
    }
  });

  it("têm palavras em minúsculas e composto, como a frase é lida", () => {
    for (const tabela of Object.values(TABELAS)) {
      for (const palavra of Object.keys(tabela)) {
        expect(palavra).toBe(palavra.normalize("NFC").toLowerCase());
      }
    }
  });

  it("sem palavra no assunto, fica o terminal, mesmo que a de Computação tenha", () => {
    expect(iconeDa("A lista.", "historia")).toBe("terminal");
    expect(iconeDa("A lista e a guerra.", "historia")).toBe("swords");
    expect(iconeDa("A guerra.")).toBe("terminal");
  });
});

describe("medida das letras", () => {
  it("é por coluna na monoespaçada e por largura nas outras", () => {
    expect(letraDo("terminal")).toBe(MONOESPACADA);
    for (const tema of ["claro", "quadro-negro", "revista"] as const) {
      expect(letraDo(tema)).toBe(PROPORCIONAL);
    }
    expect(PROPORCIONAL.limite(820, 41)).toBe(20);
  });

  it("dá um teto para cada grupo de caracteres", () => {
    const largura = PROPORCIONAL.larguraDe;
    for (const c of "aãç5 .,()-$") expect(largura(c), c).toBe(0.75);
    for (const c of "mwMW@%…—") expect(largura(c), c).toBe(1.15);
    for (const c of "AÉZ#+=–“") expect(largura(c), c).toBe(0.95);
    for (const c of "🚀中Жжω") expect(largura(c), c).toBe(1.3);
  });

  it("quebra onde a soma das larguras passa do limite", () => {
    // "aa" mede 1,5 e "aa aa" mede 3,75.
    expect(quebrarEmLinhas("aa aa", 3.75, PROPORCIONAL)).toEqual(["aa aa"]);
    expect(quebrarEmLinhas("aa aa", 3.7, PROPORCIONAL)).toEqual(["aa", "aa"]);
    expect(quebrarEmLinhas("WWW", 2.3, PROPORCIONAL)).toEqual(["WW", "W"]);
  });

  it("avança mesmo quando nem um caractere cabe", () => {
    expect(quebrarEmLinhas("WW", 0.5, PROPORCIONAL)).toEqual(["W", "W"]);
    expect(quebrarEmLinhas("ab", 0)).toEqual(["a", "b"]);
  });

  it("diminui a letra para não cortar uma palavra larga", () => {
    const area = { x: 0, y: 0, largura: 600, altura: 300, tamanhoMaximo: 100 };
    // 8 × 1,15 = 9,2 de largura: cabe em 600 px com letra 65.
    expect(ajustarTexto("WWWWWWWW", area, PROPORCIONAL)).toEqual({
      tamanho: 65,
      blocos: [["WWWWWWWW"]],
    });
  });
});
