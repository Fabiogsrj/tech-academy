import { readFileSync } from "node:fs";
import { join } from "node:path";
import { texto, type Resposta } from "./respostas.js";

// Lista fechada: nada além disto é lido do disco a pedido do navegador.
export const SCRIPTS = [
  "/tela/cliente/contador.js",
  "/tela/contagem.js",
  "/roteiro/roteiro.js",
  "/roteiro/texto.js",
];

export const ESTILO = `
body { font-family: sans-serif; max-width: 45rem; margin: 1rem auto; padding: 0 1rem; }
nav a, li a, li span { margin-right: 1rem; }
li form { display: inline; }
label { display: block; margin-top: 1rem; }
input:not([type="checkbox"]), textarea, select { width: 100%; box-sizing: border-box; font: inherit; }
button { margin-top: 0.5rem; }
.texto { white-space: pre-wrap; }
video { display: block; max-width: 100%; max-height: 80vh; }
.erro, .impedimento, .contador.excedido { color: #c00000; }
.contador.excedido { font-weight: bold; }
`;

export function estatico(caminho: string, pastaScripts: string): Resposta | undefined {
  if (caminho === "/estilo.css") return texto(ESTILO, 200, "text/css; charset=utf-8");
  if (!SCRIPTS.includes(caminho)) return undefined;
  const corpo = readFileSync(join(pastaScripts, caminho), "utf8");
  return texto(corpo, 200, "text/javascript; charset=utf-8");
}
