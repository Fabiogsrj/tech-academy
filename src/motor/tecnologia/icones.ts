// Ícones da Lucide (lucide-static, licença ISC), lidos do pacote instalado:
// nada é baixado ao gerar o vídeo.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { Assunto } from "../../canal/visual.js";
import ciencia from "./icones-ciencia.json" with { type: "json" };
import financas from "./icones-financas.json" with { type: "json" };
import historia from "./icones-historia.json" with { type: "json" };
import computacao from "./icones.json" with { type: "json" };

// De cada assunto: palavra (em minúsculas) → nome do ícone.
export const TABELAS: Record<Assunto, Record<string, string>> = {
  computacao,
  ciencia,
  historia,
  financas,
};
// A de Computação, a de sempre.
export const TABELA = TABELAS.computacao;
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

export function iconeDa(frase: string, assunto: Assunto = "computacao"): string {
  const tabela = TABELAS[assunto];
  const palavras = frase.normalize("NFC").toLowerCase().match(/[\p{L}\p{N}]+(-[\p{L}\p{N}]+)*/gu);
  const achada = palavras?.find((palavra) => Object.hasOwn(tabela, palavra));
  return achada === undefined ? ICONE_PADRAO : tabela[achada]!;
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
