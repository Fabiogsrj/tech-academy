// Entrega o MP4, inteiro ou só o trecho que o player pede (cabeçalho Range).
import { readFileSync } from "node:fs";
import type { Resposta } from "./respostas.js";

type Trecho = [inicio: number, fim: number];

// Um só trecho. Outra coisa (vários, outra unidade) é ignorada.
export function trechoPedido(intervalo: string | undefined, tamanho: number): Trecho | undefined {
  const partes = /^bytes=(\d*)-(\d*)$/.exec(intervalo ?? "");
  if (!partes) return undefined;
  const [, de, ate] = partes;
  // "bytes=-n" são os últimos n bytes.
  if (de === "") return ate === "" ? undefined : [Math.max(0, tamanho - Number(ate)), tamanho - 1];
  const fim = ate === "" ? tamanho - 1 : Math.min(Number(ate), tamanho - 1);
  return [Number(de), fim];
}

export function arquivoDeVideo(caminho: string, intervalo?: string): Resposta | undefined {
  let conteudo: Buffer;
  try {
    conteudo = readFileSync(caminho);
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw erro;
  }
  const tamanho = conteudo.length;
  const inteiro = { status: 200, corpo: conteudo, tipo: "video/mp4" };
  const aceita = { "accept-ranges": "bytes" };
  const trecho = trechoPedido(intervalo, tamanho);
  if (!trecho) return { ...inteiro, cabecalhos: aceita };
  const [inicio, fim] = trecho;
  if (inicio > fim) {
    const cabecalhos = { ...aceita, "content-range": `bytes */${tamanho}` };
    return { ...inteiro, status: 416, corpo: "", cabecalhos };
  }
  const cabecalhos = { ...aceita, "content-range": `bytes ${inicio}-${fim}/${tamanho}` };
  return { ...inteiro, status: 206, corpo: conteudo.subarray(inicio, fim + 1), cabecalhos };
}
