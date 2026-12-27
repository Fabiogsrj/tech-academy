import { createElement, type FunctionComponent } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PaginaErro } from "./paginas.js";

export interface Resposta {
  status: number;
  corpo: string | Buffer;
  tipo: string;
  destino?: string;
  cabecalhos?: Record<string, string>;
}

export function pagina<P extends object>(
  componente: FunctionComponent<P>,
  props: P,
  status = 200,
): Resposta {
  const corpo = `<!doctype html>${renderToStaticMarkup(createElement(componente, props))}`;
  return { status, corpo, tipo: "text/html; charset=utf-8" };
}

export function naoEncontrada(): Resposta {
  return pagina(PaginaErro, { mensagem: "página não encontrada" }, 404);
}

export function texto(corpo: string, status = 200, tipo = "text/plain; charset=utf-8"): Resposta {
  return { status, corpo, tipo };
}

// 303: depois de um envio, o navegador busca a página e recarregar não reenvia.
export function redirecionar(destino: string): Resposta {
  return { ...texto("", 303), destino };
}
