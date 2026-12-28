import { contarPalavras } from "../roteiro/texto.js";

export const PALAVRAS_POR_BLOCO = 5;

// Pontuação solta não conta como palavra (como no roteiro), mas continua na legenda.
export function emBlocos(frase: string): string[] {
  const blocos: string[] = [];
  let atual: string[] = [];
  let palavras = 0;
  for (const trecho of frase.split(/\s+/).filter(Boolean)) {
    const conta = contarPalavras(trecho);
    if (palavras + conta > PALAVRAS_POR_BLOCO) {
      blocos.push(atual.join(" "));
      atual = [];
      palavras = 0;
    }
    atual.push(trecho);
    palavras += conta;
  }
  if (atual.length > 0) blocos.push(atual.join(" "));
  return blocos;
}

export interface Bloco {
  texto: string;
  inicio: number;
  // Quando sai da tela.
  fim: number;
  // Quando termina de ser falado, se continuar na tela depois disso.
  fimDaFala?: number;
}

// Sinais, pontuação e espaços não pesam no tempo.
const pesoDe = (texto: string) => texto.match(/[\p{L}\p{N}]/gu)?.length ?? 0;

export function temporizar(blocos: string[], inicio: number, fim: number): Bloco[] {
  const total = pesoDe(blocos.join(""));
  // Sem letra nem algarismo há um bloco só, e ele vai até o fim da frase.
  const instante = (peso: number) => {
    const parte = total === 0 ? 1 : peso / total;
    // Assim o último bloco termina exatamente no fim, sem sobra de arredondamento.
    return inicio * (1 - parte) + fim * parte;
  };
  let peso = 0;
  return blocos.map((texto, indice) => {
    const comeca = indice === 0 ? inicio : instante(peso);
    peso += pesoDe(texto);
    return { texto, inicio: comeca, fim: instante(peso) };
  });
}

// O último bloco de cada frase fica na tela até a seguinte começar a ser falada;
// o da última frase, até o fim do vídeo.
export function emendar(frases: Bloco[][], fimDoVideo: number): Bloco[][] {
  return frases.map((blocos, indice) => {
    const sai = frases[indice + 1]?.[0]?.inicio ?? fimDoVideo;
    return blocos.map((bloco, i) =>
      i === blocos.length - 1 && sai > bloco.fim
        ? { ...bloco, fim: sai, fimDaFala: bloco.fim }
        : bloco,
    );
  });
}
