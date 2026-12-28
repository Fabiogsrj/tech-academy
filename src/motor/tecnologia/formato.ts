// O que o navegador de renderização também usa. Não pode importar nada de Node
// (plano.ts lê os ícones do disco).
import type { Plano } from "./plano.js";

export const LARGURA = 1080;
export const ALTURA = 1920;
export const QUADROS_POR_SEGUNDO = 30;

export const PLANO_VAZIO: Plano = {
  quadros: 1,
  titulo: { de: 0, ate: 0, tamanho: 1, blocos: [] },
  codigos: [],
  ilustracoes: [],
  legendas: [],
  audios: [],
};
