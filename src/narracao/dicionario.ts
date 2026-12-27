// Dicionário de pronúncia cadastrado pela tela, em dados/pronuncia.json.
import { join } from "node:path";
import { gravarLista, lerLista } from "../arquivo/json.js";
import type { Dicionario } from "./pronuncia.js";

export interface Entrada {
  escrito: string;
  falar: string;
}

export class ErroDeDicionario extends Error {}

export function abrirDicionario(pasta = "dados") {
  const caminho = join(pasta, "pronuncia.json");
  const listar = () => lerLista<Entrada>(caminho, "entradas");
  const gravar = (entradas: Entrada[]) => gravarLista(caminho, "entradas", entradas);
  // A troca não diferencia maiúsculas, então "API" e "api" são a mesma entrada.
  const semA = (escrito: string) =>
    listar().filter((e) => e.escrito.toLowerCase() !== escrito.toLowerCase());

  return {
    listar,
    ler: (): Dicionario => Object.fromEntries(listar().map((e) => [e.escrito, e.falar])),
    cadastrar(escrito: string, falar: string): void {
      const nova = { escrito: escrito.trim(), falar: falar.trim() };
      if (nova.escrito === "" || nova.falar === "") {
        throw new ErroDeDicionario("preencha como se escreve e como se fala");
      }
      const entradas = [...semA(nova.escrito), nova];
      gravar(entradas.sort((a, b) => a.escrito.localeCompare(b.escrito, "pt-BR")));
    },
    remover: (escrito: string) => gravar(semA(escrito)),
  };
}
