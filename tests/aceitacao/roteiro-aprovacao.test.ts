// Testes de aceitação da spec specs/01-roteiro-aprovacao.md.
// Protegido: só muda com aprovação humana (CODEOWNERS).
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { abrirRoteiros, type Roteiros } from "../../src/roteiro/roteiros.js";
import { dividirFrases } from "../../src/roteiro/texto.js";

const palavras = (quantas: number) => Array(quantas).fill("palavra").join(" ");

describe("Roteiro e aprovação (aceitação)", () => {
  let pasta: string;
  let roteiros: Roteiros;

  beforeEach(() => {
    pasta = mkdtempSync(join(tmpdir(), "roteiros-"));
    roteiros = abrirRoteiros(pasta);
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  const criar = (texto = "Node 24 saiu.") => roteiros.criar({ titulo: "Node 24", texto });

  it("R1. QUANDO falta título ou texto, DEVE recusar", () => {
    expect(() => roteiros.criar({ titulo: "", texto: "Texto." })).toThrow("título");
    expect(() => roteiros.criar({ titulo: "Título", texto: "" })).toThrow("texto");
    expect(roteiros.listar()).toEqual([]);
  });

  it("R1. QUANDO o título tem 101 caracteres, DEVE recusar", () => {
    expect(() => roteiros.criar({ titulo: "a".repeat(101), texto: "Texto." })).toThrow("100");
    expect(roteiros.listar()).toEqual([]);
  });

  it('R2. QUANDO o texto é "Node 24 saiu. É LTS?\\nSim!", DEVE gerar 3 frases', () => {
    expect(dividirFrases("Node 24 saiu. É LTS?\nSim!")).toEqual([
      "Node 24 saiu.",
      "É LTS?",
      "Sim!",
    ]);
  });

  it('R2. QUANDO o texto tem "3.5", DEVE manter na mesma frase', () => {
    expect(dividirFrases("Chegou a versão 3.5 hoje.")).toEqual(["Chegou a versão 3.5 hoje."]);
  });

  it("R3. QUANDO tem 150 palavras, DEVE permitir aprovar", () => {
    const { id } = criar(palavras(150));
    expect(roteiros.aprovar(id).estado).toBe("aprovado");
  });

  it("R3. QUANDO tem 151 palavras, DEVE salvar e recusar a aprovação", () => {
    const { id } = criar(palavras(151));
    expect(() => roteiros.aprovar(id)).toThrow("150");
    expect(roteiros.buscar(id).estado).toBe("rascunho");
  });

  it("R4. QUANDO um roteiro é criado, DEVE ficar em rascunho", () => {
    expect(criar().estado).toBe("rascunho");
  });

  it("R5. QUANDO um aprovado é editado, DEVE voltar a rascunho", () => {
    const { id } = criar();
    roteiros.aprovar(id);
    expect(roteiros.editar(id, { titulo: "Node 24", texto: "Mudou." }).estado).toBe("rascunho");
  });

  it("R6. QUANDO um arquivado é editado ou aprovado, DEVE recusar", () => {
    const { id } = criar();
    roteiros.arquivar(id);
    expect(() => roteiros.editar(id, { titulo: "Outro", texto: "Outro." })).toThrow("arquivado");
    expect(() => roteiros.aprovar(id)).toThrow("arquivado");
    expect(roteiros.buscar(id)).toMatchObject({ titulo: "Node 24", estado: "arquivado" });
  });

  it("R6. QUANDO é desarquivado, DEVE voltar a rascunho", () => {
    const { id } = criar();
    roteiros.aprovar(id);
    roteiros.arquivar(id);
    expect(roteiros.desarquivar(id).estado).toBe("rascunho");
  });

  it("R7. QUANDO o sistema reinicia, DEVE listar os roteiros com o mesmo estado", () => {
    const rascunho = criar();
    const aprovado = roteiros.aprovar(criar().id);
    const arquivado = roteiros.arquivar(criar().id);
    expect(abrirRoteiros(pasta).listar()).toEqual([rascunho, aprovado, arquivado]);
  });
});
