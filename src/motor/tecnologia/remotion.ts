import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { bundle, type WebpackOverrideFn } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { COMPOSICAO } from "./composicao.js";
import type { Plano } from "./plano.js";


export type Renderizar = (plano: Plano, destino: string) => Promise<void>;

export interface Remotion {
  bundle: typeof bundle;
  selectComposition: typeof selectComposition;
  renderMedia: typeof renderMedia;
}

// O código importa "./x.js" (regra do Node); o empacotador precisa achar o .ts.
export const ajustarWebpack: WebpackOverrideFn = (config) => ({
  ...config,
  resolve: { ...config.resolve, extensionAlias: { ".js": [".tsx", ".ts", ".js"] } },
});

// Nos testes este arquivo é .ts; compilado em dist/, é .js.
function entrada(): string {
  const extensao = import.meta.url.endsWith(".ts") ? "tsx" : "js";
  return fileURLToPath(new URL(`./video/entrada.${extensao}`, import.meta.url));
}

export function renderizadorRemotion(
  remotion: Remotion = { bundle, selectComposition, renderMedia },
): Renderizar {
  return async (plano, destino) => {
    const temporaria = mkdtempSync(join(tmpdir(), "video-"));
    try {
      // O navegador de renderização só lê os arquivos publicados no pacote.
      const publica = join(temporaria, "publica");
      mkdirSync(publica);
      const publicados = [...plano.audios, ...(plano.logo ? [plano.logo] : [])];
      for (const { origem, arquivo } of publicados) {
        copyFileSync(origem, join(publica, arquivo));
      }
      const serveUrl = await remotion.bundle({
        entryPoint: entrada(),
        publicDir: publica,
        outDir: join(temporaria, "pacote"),
        webpackOverride: ajustarWebpack,
      });
      const composition = await remotion.selectComposition({
        serveUrl,
        id: COMPOSICAO,
        inputProps: plano,
      });
      await remotion.renderMedia({
        serveUrl,
        composition,
        inputProps: plano,
        codec: "h264",
        outputLocation: destino,
      });
    } finally {
      rmSync(temporaria, { recursive: true, force: true });
    }
  };
}
