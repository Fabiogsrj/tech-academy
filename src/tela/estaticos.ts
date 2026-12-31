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

// Tema escuro com as cores dos vídeos. Nada daqui busca coisa fora da tela.
export const ESTILO = `
:root {
  color-scheme: dark;
  --fundo: #0d1117;
  --caixa: #161b22;
  --texto: #e6edf3;
  --destaque: #3fb950;
  --borda: #30363d;
  --apagado: #9da7b3;
  --erro: #ff7b72;
}
* { box-sizing: border-box; }
body { display: flex; min-height: 100vh; margin: 0; background: var(--fundo); color: var(--texto); font-family: sans-serif; line-height: 1.5; overflow-wrap: anywhere; }
nav { display: flex; flex-direction: column; flex: 0 0 12rem; gap: 0.25rem; padding: 1rem 0.5rem; background: var(--caixa); border-right: 1px solid var(--borda); }
nav a { padding: 0.4rem 0.75rem; border-left: 3px solid transparent; color: var(--texto); text-decoration: none; }
nav a[aria-current="page"] { border-left-color: var(--destaque); color: var(--destaque); font-weight: bold; }
main { flex: 1; min-width: 0; max-width: 50rem; padding: 1rem 1.5rem 3rem; }
a { color: var(--destaque); }
ul { padding: 0; list-style: none; }
.cartao, .caixa, main > form:has(label), main > ol { margin: 0 0 1rem; padding: 1rem; background: var(--caixa); border: 1px solid var(--borda); border-radius: 8px; }
main > ol { padding-left: 2.5rem; }
.cartao h3 { margin: 0; }
.cartao p { margin: 0.25rem 0; }
.acoes, li.video, li.entrada { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
.acoes { margin-top: 0.75rem; }
li.video > .erro, li.video > p { flex-basis: 100%; }
.detalhe { color: var(--apagado); }
.estado { padding: 0.1rem 0.5rem; border: 1px solid var(--borda); border-radius: 1rem; font-size: 0.9rem; }
.estado.aprovado { border-color: var(--destaque); }
label { display: block; margin-top: 0.75rem; }
input:not([type="checkbox"]), textarea, select { width: 100%; padding: 0.5rem; background: var(--fundo); color: var(--texto); border: 1px solid var(--borda); border-radius: 6px; font: inherit; }
input[type="color"] { width: 4rem; height: 2.5rem; padding: 0.2rem; }
button, .botao { display: inline-block; padding: 0.4rem 0.9rem; background: var(--caixa); color: var(--texto); border: 1px solid var(--apagado); border-radius: 6px; font: inherit; text-decoration: none; cursor: pointer; }
form > button { margin-top: 0.75rem; }
.acoes form > button, li.video form > button, li.entrada form > button { margin-top: 0; }
button.principal, .botao.principal { background: var(--destaque); border-color: var(--destaque); color: var(--fundo); font-weight: bold; }
a:focus-visible, button:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible { outline: 2px solid var(--texto); outline-offset: 2px; }
.texto { white-space: pre-wrap; }
video { display: block; max-width: 100%; max-height: 80vh; }
.erro, .impedimento { color: var(--erro); }
.erro[role="alert"] { padding: 0.5rem 0.75rem; border: 1px solid var(--erro); border-radius: 6px; }
/* O vermelho do contador (spec 2) só se lê sobre fundo claro. */
.contador.excedido { display: inline-block; padding: 0.1rem 0.5rem; border-radius: 4px; background: #ffe3e3; color: #c00000; font-weight: bold; }
@media (max-width: 40rem) {
  body { flex-direction: column; }
  nav { flex: none; flex-direction: row; flex-wrap: wrap; border-right: 0; border-bottom: 1px solid var(--borda); }
  main { padding: 1rem; }
}
`;

export function estatico(caminho: string, pastaScripts: string): Resposta | undefined {
  if (caminho === "/estilo.css") return texto(ESTILO, 200, "text/css; charset=utf-8");
  if (!SCRIPTS.includes(caminho)) return undefined;
  const corpo = readFileSync(join(pastaScripts, caminho), "utf8");
  return texto(corpo, 200, "text/javascript; charset=utf-8");
}
