import { gravarLista, lerLista } from "../arquivo/json.js";
import type { Roteiro } from "./roteiro.js";

// Formato gravado em dados/. Mudá-lo depois de existir roteiro real exige
// aprovação (spec 01).
export const lerRoteiros = (caminho: string) => lerLista<Roteiro>(caminho, "roteiros");

export const gravarRoteiros = (caminho: string, roteiros: Roteiro[]) =>
  gravarLista(caminho, "roteiros", roteiros);
