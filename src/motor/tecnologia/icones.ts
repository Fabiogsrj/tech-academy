// Ícones da Lucide (lucide-static, licença ISC), lidos do pacote instalado:
// nada é baixado ao gerar o vídeo.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import tabela from "./icones.json" with { type: "json" };

// Palavra (em minúsculas) → nome do ícone.
export const TABELA: Record<string, string> = tabela;
export const ICONE_PADRAO = "terminal";

const PASTA = join(
  dirname(createRequire(import.meta.url).resolve("lucide-static/package.json")),
  "icons",
);

// Um traço do desenho: o elemento SVG e os atributos dele.
export type Forma = {
  forma: string;
  atributos: Record<string, string>;
};

export function iconeDa(frase: string): string {
  const palavras = frase.normalize("NFC").toLowerCase().match(/[\p{L}\p{N}]+(-[\p{L}\p{N}]+)*/gu);
  const achada = palavras?.find((palavra) => Object.hasOwn(TABELA, palavra));
  return achada === undefined ? ICONE_PADRAO : TABELA[achada]!;
}

// Os ícones da Lucide só têm elementos simples, todos no formato <nome ... />.
export function formasDe(icone: string): Forma[] {
  const svg = readFileSync(join(PASTA, `${icone}.svg`), "utf8");
  return [...svg.matchAll(/<(\w+)\s([^<>]*?)\/>/g)].map(([, forma, atributos]) => ({
    forma: forma!,
    atributos: Object.fromEntries(
      [...atributos!.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, nome, valor]) => [nome!, valor!]),
    ),
  }));
}
