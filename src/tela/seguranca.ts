import type { IncomingHttpHeaders } from "node:http";

// O servidor só escuta em 127.0.0.1, mas o navegador da própria pessoa alcança
// esse endereço a pedido de qualquer site:
// - Host diferente: um nome de fora apontado para 127.0.0.1 (DNS rebinding);
// - Origin diferente num envio: um formulário de outro site (CSRF).
export function pedidoPermitido(
  metodo: string,
  { host, origin }: IncomingHttpHeaders,
  porta: number,
): boolean {
  if (host !== `127.0.0.1:${porta}` && host !== `localhost:${porta}`) return false;
  return metodo === "GET" || origin === `http://${host}`;
}

export const CABECALHOS = {
  "content-security-policy":
    "default-src 'none'; script-src 'self'; style-src 'self'; media-src 'self'; " +
    "form-action 'self'; " +
    "base-uri 'none'; frame-ancestors 'none'",
  "x-content-type-options": "nosniff",
  // "no-referrer" faria o navegador enviar "Origin: null" nos formulários.
  "referrer-policy": "same-origin",
  // Voltar no navegador não pode mostrar uma revisão antiga.
  "cache-control": "no-store",
};
