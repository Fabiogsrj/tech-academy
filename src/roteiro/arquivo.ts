import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { Roteiro } from "./roteiro.js";

// Formato gravado em dados/. Mudá-lo depois de existir roteiro real exige
// aprovação (spec 01).
const VERSAO = 1;

export function lerRoteiros(caminho: string): Roteiro[] {
  let conteudo: string;
  try {
    conteudo = readFileSync(caminho, "utf8");
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw erro;
  }
  const { versao, roteiros } = JSON.parse(conteudo);
  if (versao !== VERSAO || !Array.isArray(roteiros)) {
    throw new Error(`formato desconhecido em ${caminho}`);
  }
  return roteiros;
}

// Grava num temporário e renomeia: uma queda no meio não corrompe o arquivo.
export function gravarRoteiros(caminho: string, roteiros: Roteiro[]): void {
  mkdirSync(dirname(caminho), { recursive: true });
  const temporario = `${caminho}.tmp`;
  writeFileSync(temporario, JSON.stringify({ versao: VERSAO, roteiros }, null, 2));
  renameSync(temporario, caminho);
}
