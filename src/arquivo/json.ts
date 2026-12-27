import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

// Todo arquivo de dados/ é { versao: 1, <chave>: [...] }.
const VERSAO = 1;

export function lerLista<T>(caminho: string, chave: string): T[] {
  let conteudo: string;
  try {
    conteudo = readFileSync(caminho, "utf8");
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw erro;
  }
  const dados = JSON.parse(conteudo);
  if (dados.versao !== VERSAO || !Array.isArray(dados[chave])) {
    throw new Error(`formato desconhecido em ${caminho}`);
  }
  return dados[chave];
}

// Grava num temporário e renomeia: uma queda no meio não corrompe o arquivo.
export function gravarLista(caminho: string, chave: string, lista: unknown[]): void {
  mkdirSync(dirname(caminho), { recursive: true });
  const temporario = `${caminho}.tmp`;
  writeFileSync(temporario, JSON.stringify({ versao: VERSAO, [chave]: lista }, null, 2));
  renameSync(temporario, caminho);
}
