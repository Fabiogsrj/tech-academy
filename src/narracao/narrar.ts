import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { semCrases } from "../roteiro/codigo.js";
import { ErroDeRoteiro, type Roteiro } from "../roteiro/roteiro.js";
import { dividirFrases } from "../roteiro/texto.js";
import { emBlocos, emendar, temporizar, type Bloco } from "./legendas.js";
import { sintetizadorPiper, type Sintetizar } from "./piper.js";
import { aplicarPronuncia, type Dicionario } from "./pronuncia.js";
import { listarVozes } from "./vozes.js";
import { lerAudio } from "./wav.js";

export const LIMITE_SEGUNDOS = 60;

export interface Pedido {
  voz: string;
  destino: string;
  dicionario?: Dicionario;
  pastaDeVozes?: string;
  sintetizar?: Sintetizar;
}

export interface Trecho {
  // O título é o primeiro trecho: falado, sem legenda nem bloco visual.
  titulo?: true;
  frase: string;
  legendas: string[];
  // Cada legenda com o momento em que aparece e some, na linha do tempo da narração.
  blocos: Bloco[];
  audio: string;
  inicio: number;
  duracao: number;
}

export interface Narracao {
  voz: string;
  duracao: number;
  trechos: Trecho[];
}

export class ErroDeNarracao extends Error {}

// Nada é reaproveitado: cada pedido narra o texto atual do roteiro.
export async function narrar(roteiro: Roteiro, pedido: Pedido): Promise<Narracao> {
  const { voz, destino, dicionario = {}, pastaDeVozes = "vozes" } = pedido;
  const sintetizar = pedido.sintetizar ?? sintetizadorPiper();
  if (roteiro.estado !== "aprovado") {
    throw new ErroDeRoteiro("só um roteiro aprovado pode ser narrado");
  }
  if (!listarVozes(pastaDeVozes).includes(voz)) {
    throw new ErroDeNarracao(`a voz "${voz}" não está instalada`);
  }
  const modelo = join(pastaDeVozes, `${voz}.onnx`);
  mkdirSync(destino, { recursive: true });

  const trechos: Trecho[] = [];
  // Soma bytes, não segundos: erro de ponto flutuante não pode recusar 60 s exatos.
  let bytes = 0;
  let duracao = 0;
  const falas = [roteiro.titulo, ...dividirFrases(roteiro.texto)];
  for (const [indice, frase] of falas.entries()) {
    const audio = join(destino, `frase-${indice + 1}.wav`);
    // As crases marcam código para o vídeo: não são faladas nem legendadas.
    const semMarcas = semCrases(frase);
    await sintetizar(modelo, aplicarPronuncia(semMarcas, dicionario), audio);
    const lido = lerAudio(audio);
    // Todos os trechos vêm da mesma voz, logo têm a mesma taxa.
    const inicio = bytes / lido.bytesPorSegundo;
    const falaDe = (bytes + lido.fala.de) / lido.bytesPorSegundo;
    const falaAte = (bytes + lido.fala.ate) / lido.bytesPorSegundo;
    bytes += lido.bytes;
    duracao = bytes / lido.bytesPorSegundo;
    const doTrecho = lido.bytes / lido.bytesPorSegundo;
    const marca = indice === 0 ? ({ titulo: true } as const) : {};
    const legendas = marca.titulo ? [] : emBlocos(semMarcas);
    const blocos = temporizar(legendas, falaDe, falaAte);
    trechos.push({ ...marca, frase, legendas, blocos, audio, inicio, duracao: doTrecho });
  }
  recusarLongo(duracao);
  const emendados = emendar(trechos.map((trecho) => trecho.blocos), duracao);
  return { voz, duracao, trechos: trechos.map((t, i) => ({ ...t, blocos: emendados[i]! })) };
}

function recusarLongo(duracao: number): void {
  if (duracao <= LIMITE_SEGUNDOS) return;
  // Arredonda para cima: nunca informar "60 s" para um áudio recusado.
  const real = String(Math.ceil(duracao * 100) / 100).replace(".", ",");
  throw new ErroDeNarracao(`a narração tem ${real} s; o limite é ${LIMITE_SEGUNDOS} s`);
}
