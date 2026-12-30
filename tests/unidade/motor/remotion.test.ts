import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { motorDeTecnologia } from "../../../src/motor/tecnologia/motor.js";
import { planejar } from "../../../src/motor/tecnologia/plano.js";
import {
  ajustarWebpack,
  renderizadorRemotion,
  type Remotion,
} from "../../../src/motor/tecnologia/remotion.js";

describe("renderizador Remotion", () => {
  let pasta: string;

  beforeEach(() => {
    pasta = mkdtempSync(join(tmpdir(), "remotion-"));
    writeFileSync(join(pasta, "a.wav"), "audio");
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  const plano = () =>
    planejar("T", {
      voz: "voz-a",
      duracao: 1,
      trechos: [
        {
          frase: "Um.",
          legendas: [],
          blocos: [],
          audio: join(pasta, "a.wav"),
          inicio: 0,
          duracao: 1,
        },
      ],
    });

  function dubleDoRemotion(falha?: Error) {
    const chamadas: Record<string, any> = {};
    const api = {
      bundle: async (opcoes: any) => {
        chamadas.bundle = opcoes;
        chamadas.publicos = readdirSync(opcoes.publicDir);
        chamadas.audio = readFileSync(join(opcoes.publicDir, "frase-1.wav"), "utf8");
        return "site";
      },
      selectComposition: async (opcoes: any) => {
        chamadas.selecao = opcoes;
        return { id: "composicao" };
      },
      renderMedia: async (opcoes: any) => {
        chamadas.render = opcoes;
        if (falha) throw falha;
      },
    } as unknown as Remotion;
    return { api, chamadas };
  }

  it("empacota o vídeo com os áudios e renderiza um MP4 no destino", async () => {
    const { api, chamadas } = dubleDoRemotion();
    await renderizadorRemotion(api)(plano(), "saida.mp4");

    expect(chamadas.bundle.entryPoint).toMatch(/video[\\/]entrada\.tsx$/);
    expect(existsSync(chamadas.bundle.entryPoint)).toBe(true);
    expect(chamadas.bundle.webpackOverride).toBe(ajustarWebpack);
    expect(chamadas.publicos).toEqual(["frase-1.wav"]);
    expect(chamadas.audio).toBe("audio");
    expect(chamadas.selecao).toMatchObject({ serveUrl: "site", id: "tecnologia" });
    expect(chamadas.selecao.inputProps).toEqual(plano());
    expect(chamadas.render).toMatchObject({
      serveUrl: "site",
      composition: { id: "composicao" },
      codec: "h264",
      outputLocation: "saida.mp4",
    });
    expect(chamadas.render.inputProps).toEqual(plano());
  });

  it("publica a logo junto com os áudios", async () => {
    const origem = join(pasta, "padrao.png");
    writeFileSync(origem, "imagem");
    const { api, chamadas } = dubleDoRemotion();
    await renderizadorRemotion(api)(
      { ...plano(), logo: { origem, arquivo: "logo.png", de: 30 } },
      "saida.mp4",
    );
    expect(chamadas.publicos).toEqual(["frase-1.wav", "logo.png"]);
  });

  it("apaga os temporários mesmo quando a renderização falha", async () => {
    const { api, chamadas } = dubleDoRemotion(new Error("sem navegador"));
    await expect(renderizadorRemotion(api)(plano(), "saida.mp4")).rejects.toThrow("sem navegador");
    expect(existsSync(dirname(chamadas.bundle.publicDir))).toBe(false);
  });

  it("resolve no pacote os imports .js que apontam para TypeScript", () => {
    const ajustado = ajustarWebpack({ mode: "production", resolve: { extensions: [".js"] } });
    const { mode, resolve } = ajustado as any;
    expect(mode).toBe("production");
    expect(resolve).toEqual({
      extensions: [".js"],
      extensionAlias: { ".js": [".tsx", ".ts", ".js"] },
    });
  });

  it("o motor cria a pasta, renderiza o plano e devolve o MP4", async () => {
    const destino = join(pasta, "videos", "novo", "v.mp4");
    const pedidos: unknown[] = [];
    const motor = motorDeTecnologia(async (recebido, saida) => {
      pedidos.push([recebido.titulo.blocos, saida, existsSync(dirname(saida))]);
    });
    const roteiro = { id: "1", titulo: "T", texto: "Um.", estado: "aprovado" as const };
    const narracao = { voz: "voz-a", duracao: 1, trechos: [] };
    await expect(motor(roteiro, narracao, destino)).resolves.toBe(destino);
    expect(pedidos).toEqual([[[["T"]], destino, true]]);
  });
});
