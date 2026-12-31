// O tema, as cores e o assunto de um canal (spec 15), e o que se aceita neles.
import { TEMA_PADRAO, TEMAS, type Cores, type Tema } from "../motor/tecnologia/temas.js";
import { ErroDeRoteiro } from "../roteiro/roteiro.js";

export const ASSUNTOS = {
  computacao: "Computação",
  ciencia: "Ciência",
  historia: "História",
  financas: "Finanças",
};

export type Assunto = keyof typeof ASSUNTOS;

export const ASSUNTO_PADRAO: Assunto = "computacao";

export const CONTRASTE_MINIMO = 4.5;

// O que fica gravado no canal. Nada gravado é Terminal e Computação.
export interface VisualGravado {
  tema?: Tema;
  assunto?: Assunto;
  // As cores trocadas, separadas por tema.
  cores?: Partial<Record<Tema, Cores>>;
}

// O visual com que um vídeo é gerado. Sem cores, valem as originais do tema.
export interface Visual {
  tema: Tema;
  assunto: Assunto;
  cores?: Cores;
}

// É um erro de regra como os do roteiro: a tela mostra a mensagem.
export class ErroDeCanal extends ErroDeRoteiro {}

export function visualDe({ tema = TEMA_PADRAO, assunto = ASSUNTO_PADRAO, cores }: VisualGravado): Visual {
  return { tema, assunto, cores: cores?.[tema] };
}

export function temaValido(tema: string): Tema {
  if (!Object.hasOwn(TEMAS, tema)) throw new ErroDeCanal("escolha um dos temas");
  return tema as Tema;
}

export function assuntoValido(assunto: string): Assunto {
  if (!Object.hasOwn(ASSUNTOS, assunto)) throw new ErroDeCanal("escolha um dos assuntos");
  return assunto as Assunto;
}

// Luminância relativa e contraste como na WCAG 2.
function luminancia(cor: string): number {
  const [r, g, b] = [1, 3, 5].map((inicio) => {
    const canal = parseInt(cor.slice(inicio, inicio + 2), 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contraste(uma: string, outra: string): number {
  const [clara, escura] = [luminancia(uma), luminancia(outra)].sort((a, b) => b - a);
  return (clara! + 0.05) / (escura! + 0.05);
}

const COR = /^#[0-9a-f]{6}$/;

function corValida(cor: string): string {
  const minuscula = cor.toLowerCase();
  if (!COR.test(minuscula)) throw new ErroDeCanal(`"${cor}" não é uma cor no formato #rrggbb`);
  return minuscula;
}

function exigirLegivel(nome: string, cor: string, fundo: string): void {
  if (contraste(cor, fundo) < CONTRASTE_MINIMO) {
    throw new ErroDeCanal(
      `a cor do ${nome} fica ilegível sobre o fundo: o contraste precisa ser de 4,5:1 ou mais`,
    );
  }
}

// Devolve undefined quando são as originais do tema: não há o que guardar.
export function coresValidas(tema: Tema, pedidas: Cores): Cores | undefined {
  const cores = {
    fundo: corValida(pedidas.fundo),
    texto: corValida(pedidas.texto),
    destaque: corValida(pedidas.destaque),
  };
  exigirLegivel("texto", cores.texto, cores.fundo);
  exigirLegivel("destaque", cores.destaque, cores.fundo);
  const originais: Cores = TEMAS[tema].cores;
  const iguais = Object.entries(cores).every(([nome, cor]) => originais[nome as keyof Cores] === cor);
  return iguais ? undefined : cores;
}
