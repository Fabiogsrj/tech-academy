import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { abrirRoteiros, type Roteiros } from "../../../src/roteiro/roteiros.js";
import { criarEstudio, REINICIADO, type Gerar } from "../../../src/video/estudio.js";
import { ErroDeVideo } from "../../../src/video/videos.js";

describe("estúdio de vídeos", () => {
  let pasta: string;
  let roteiros: Roteiros;
  let gerados: string[];
  let falhar: unknown;

  beforeEach(() => {
    pasta = mkdtempSync(join(tmpdir(), "estudio-"));
    roteiros = abrirRoteiros(pasta);
    for (const voz of ["voz-a", "voz-b"]) {
      writeFileSync(join(pasta, `${voz}.onnx`), "");
      writeFileSync(join(pasta, `${voz}.onnx.json`), "{}");
    }
    gerados = [];
    falhar = undefined;
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  const gerar: Gerar = async ({ roteiro, voz, destino, dicionario }) => {
    gerados.push(`${roteiro.titulo}|${voz}|${JSON.stringify(dicionario)}`);
    if (falhar) throw falhar;
    mkdirSync(join(pasta, "videos"), { recursive: true });
    writeFileSync(destino, "mp4");
  };

  const abrir = (opcoes: { gerar?: Gerar; avisar?: (erro: unknown) => void } = {}) =>
    criarEstudio({
      roteiros,
      gerar,
      pasta,
      pastaDeVideos: join(pasta, "videos"),
      pastaDeVozes: pasta,
      agora: () => new Date("2026-12-27T12:00:00Z"),
      ...opcoes,
    });

  const aprovado = (titulo = "T") => roteiros.aprovar(roteiros.criar({ titulo, texto: "Um." }).id);

  it("guarda o pedido com data e voz e gera o arquivo da versão", async () => {
    const estudio = abrir();
    const { id: roteiro } = aprovado();
    const pedido = estudio.pedir(roteiro, "voz-b");
    await estudio.parado();
    expect(estudio.listar()).toEqual([
      {
        id: pedido.id,
        conteudo: { titulo: "T", texto: "Um." },
        canal: "padrao",
        roteiro,
        voz: "voz-b",
        pedidoEm: "2026-12-27T12:00:00.000Z",
        estado: "pronto",
      },
    ]);
    expect(estudio.caminhoDe(pedido.id)).toBe(join(pasta, "videos", `${pedido.id}.mp4`));
    expect(existsSync(estudio.caminhoDe(pedido.id))).toBe(true);
    expect(gerados).toEqual(["T|voz-b|{}"]);
  });

  it("lista as vozes instaladas", () => {
    expect(abrir().vozes()).toEqual(["voz-a", "voz-b"]);
  });

  it("recusa voz não instalada e roteiro não aprovado, sem guardar nada", () => {
    const estudio = abrir();
    expect(() => estudio.pedir(aprovado().id, "voz-z")).toThrow('a voz "voz-z" não está instalada');
    const rascunho = roteiros.criar({ titulo: "R", texto: "Um." });
    expect(() => estudio.pedir(rascunho.id, "voz-a")).toThrow(ErroDeVideo);
    expect(() => estudio.pedir(rascunho.id, "voz-a")).toThrow("aprovado");
    expect(estudio.listar()).toEqual([]);
  });

  it("recusa um vídeo que não existe", () => {
    expect(() => abrir().buscar("nada")).toThrow("vídeo nada não encontrado");
  });

  it("guarda o motivo da falha, mesmo que o erro não seja um Error", async () => {
    const estudio = abrir();
    falhar = "sem espaço";
    const { id } = estudio.pedir(aprovado().id, "voz-a");
    await estudio.parado();
    expect(estudio.buscar(id)).toMatchObject({ estado: "falhou", motivo: "sem espaço" });
  });

  it("tentar de novo volta ao fim da fila, com a mesma voz e sem o motivo", async () => {
    const estudio = abrir();
    falhar = new Error("quebrou");
    const primeiro = estudio.pedir(aprovado("A").id, "voz-b");
    const segundo = estudio.pedir(aprovado("B").id, "voz-a");
    await estudio.parado();

    falhar = undefined;
    estudio.tentarDeNovo(primeiro.id);
    await estudio.parado();
    expect(estudio.listar().map((v) => v.id)).toEqual([segundo.id, primeiro.id]);
    expect(estudio.buscar(primeiro.id)).toMatchObject({ estado: "pronto", voz: "voz-b" });
    expect(estudio.buscar(primeiro.id)).not.toHaveProperty("motivo");
    expect(gerados).toEqual(["A|voz-b|{}", "B|voz-a|{}", "A|voz-b|{}"]);
  });

  it("só tenta de novo o que falhou e com o roteiro ainda aprovado", async () => {
    const estudio = abrir();
    const { id: roteiro } = aprovado();
    const pronto = estudio.pedir(roteiro, "voz-a");
    await estudio.parado();
    expect(() => estudio.tentarDeNovo(pronto.id)).toThrow("só um vídeo que falhou");

    falhar = new Error("quebrou");
    const falho = estudio.pedir(roteiro, "voz-a");
    await estudio.parado();
    roteiros.editar(roteiro, { titulo: "T", texto: "Outro." });
    expect(() => estudio.tentarDeNovo(falho.id)).toThrow("aprovado");
    expect(estudio.buscar(falho.id).estado).toBe("falhou");
  });

  it("não apaga o que está na fila ou sendo gerado", () => {
    const estudio = abrir({ gerar: () => new Promise(() => {}) });
    const { id: roteiro } = aprovado();
    const gerando = estudio.pedir(roteiro, "voz-a");
    const naFila = estudio.pedir(roteiro, "voz-a");
    for (const { id } of [gerando, naFila]) {
      expect(() => estudio.apagar(id)).toThrow("na fila ou sendo gerado");
    }
    expect(estudio.listar()).toHaveLength(2);
  });

  it("apaga uma versão que falhou, mesmo sem arquivo", async () => {
    const estudio = abrir();
    falhar = new Error("quebrou");
    const { id } = estudio.pedir(aprovado().id, "voz-a");
    await estudio.parado();
    estudio.apagar(id);
    expect(estudio.listar()).toEqual([]);
  });

  it("ao retomar, marca o interrompido como falhou e gera o resto da fila", async () => {
    const antes = abrir({ gerar: () => new Promise(() => {}) });
    const interrompido = antes.pedir(aprovado("A").id, "voz-a");
    const naFila = antes.pedir(aprovado("B").id, "voz-a");

    const depois = abrir();
    depois.retomar();
    await depois.parado();
    expect(depois.buscar(interrompido.id)).toMatchObject({ estado: "falhou", motivo: REINICIADO });
    expect(depois.buscar(naFila.id).estado).toBe("pronto");
    expect(gerados).toEqual(["B|voz-a|{}"]);
  });

  it("avisa quando não consegue gravar a fila, e volta a andar no próximo pedido", async () => {
    const avisar = vi.fn();
    let quebrar = true;
    const estudio = abrir({
      avisar,
      gerar: async (pedido) => {
        if (!quebrar) return gerar(pedido);
        writeFileSync(join(pasta, "videos.json"), "corrompido");
      },
    });
    const { id: roteiro } = aprovado();
    estudio.pedir(roteiro, "voz-a");
    await estudio.parado();
    expect(avisar).toHaveBeenCalledOnce();

    rmSync(join(pasta, "videos.json"));
    quebrar = false;
    const { id } = estudio.pedir(roteiro, "voz-a");
    await estudio.parado();
    expect(estudio.buscar(id).estado).toBe("pronto");
  });
});
