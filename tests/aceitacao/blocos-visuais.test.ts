// Testes de aceitação da spec specs/07-blocos-visuais.md.
// Protegido: só muda com aprovação humana (CODEOWNERS).
import { describe, expect, it } from "vitest";
import { cenaNo, type Elemento } from "../../src/motor/tecnologia/cena.js";
import { formasDe, iconeDa, TABELA } from "../../src/motor/tecnologia/icones.js";
import { planejar } from "../../src/motor/tecnologia/plano.js";
import type { Narracao } from "../../src/narracao/narrar.js";

// Cada frase dura 4 s (120 quadros).
const narracao = (...frases: string[]): Narracao => ({
  voz: "voz-a",
  duracao: frases.length * 4,
  trechos: frases.map((frase, i) => ({
    frase,
    legendas: [frase],
    blocos: [{ texto: frase, inicio: i * 4, fim: i * 4 + 4 }],
    audio: `frase-${i + 1}.wav`,
    inicio: i * 4,
    duracao: 4,
  })),
});

const planoDe = (...frases: string[]) => planejar("Título", narracao(...frases));
// O bloco da frase, já no último quadro dela.
const blocoDe = (frase: string) => cenaNo(planoDe(frase), 119).bloco!;
const textoDe = (elemento: Elemento) =>
  elemento.blocos.flat().map((l) => l.digitado + l.resto).join(" ");
const textosDe = (frase: string) => blocoDe(frase).textos.map(textoDe);

describe("Ilustrações do motor de tecnologia (aceitação)", () => {
  it("R1. QUANDO há 3 frases, DEVE planejar 3 blocos, cada um nos quadros da sua frase", () => {
    const plano = planoDe("Um.", "Dois.", "Três.");
    expect(plano.ilustracoes.map(({ de, ate }) => [de, ate])).toEqual([
      [0, 120],
      [120, 240],
      [240, 360],
    ]);
  });

  it("R2. QUANDO a frase tem código, DEVE mostrar o código, sem ícone", () => {
    const cena = cenaNo(planoDe("Rode `npm ci` no servidor."), 119);
    expect(cena.codigo && textoDe(cena.codigo)).toBe("npm ci");
    expect(cena.bloco).toBeUndefined();
  });

  it('R4. QUANDO a frase é "Depois divide a lista.", DEVE mostrar o ícone de "divide"', () => {
    expect(TABELA.divide).not.toBe(TABELA.lista);
    expect(iconeDa("Depois divide a lista.")).toBe(TABELA.divide);
    expect(blocoDe("Depois divide a lista.").icone.map((t) => t.atributos)).toEqual(
      formasDe(TABELA.divide!).map((f) => f.atributos),
    );
  });

  it("R4. QUANDO a tabela cita um ícone que não existe na biblioteca, o teste DEVE falhar", () => {
    expect(() => formasDe("nao-existe")).toThrow();
    for (const icone of new Set(Object.values(TABELA))) {
      expect(formasDe(icone).length, icone).toBeGreaterThan(0);
    }
  });

  it("R4. A tabela DEVE ter ao menos 100 palavras comuns de tecnologia", () => {
    expect(Object.keys(TABELA).length).toBeGreaterThanOrEqual(100);
    const obrigatorias =
      "computador número lista divide junta compara troca repete rápido lento código dados rede servidor erro";
    for (const palavra of obrigatorias.split(" ")) expect(TABELA, palavra).toHaveProperty([palavra]);
  });

  it("R5. QUANDO nenhuma palavra está na tabela, DEVE mostrar o terminal", () => {
    expect(iconeDa("Olá, tudo bem?")).toBe("terminal");
  });

  it('R6. QUANDO a frase é "Use fila em vez de pilha.", DEVE mostrar "fila" e "pilha" lado a lado', () => {
    expect(blocoDe("Use fila em vez de pilha.").disposicao).toBe("lado a lado");
    expect(textosDe("Use fila em vez de pilha.")).toEqual(["fila", "pilha"]);
  });

  it('R6. QUANDO a frase fala em "quinhentos bilhões", DEVE destacá-lo', () => {
    const frase = "Com um milhão de itens, são cerca de quinhentos bilhões de comparações.";
    expect(blocoDe(frase).disposicao).toBe("destaque");
    expect(textosDe(frase)).toEqual(["quinhentos bilhões"]);
  });

  it('R6. QUANDO a frase é "Depois repete, compara e troca.", DEVE listar 3 itens', () => {
    expect(blocoDe("Depois repete, compara e troca.").disposicao).toBe("lista");
    expect(textosDe("Depois repete, compara e troca.")).toHaveLength(3);
  });

  it('R6. QUANDO a frase cita o Timsort, DEVE não listar e mostrar "Timsort"', () => {
    const frase = "Python, por exemplo, já usa o Timsort, que combina duas dessas ideias.";
    expect(blocoDe(frase).disposicao).toBe("nome");
    expect(textosDe(frase)).toEqual(["Timsort"]);
  });

  it('R6. QUANDO a frase é "Funciona, mas é muito lento.", DEVE mostrar só o ícone', () => {
    expect(textosDe("Funciona, mas é muito lento.")).toEqual([]);
    expect(blocoDe("Funciona, mas é muito lento.").icone.length).toBeGreaterThan(0);
  });

  it("R8. QUANDO o mesmo roteiro é planejado duas vezes, DEVE dar o mesmo plano", () => {
    const frases = ["Depois divide a lista.", "Use fila em vez de pilha."];
    expect(planoDe(...frases)).toEqual(planoDe(...frases));
  });
});
