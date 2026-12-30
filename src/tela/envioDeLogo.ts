// O envio da logo é o único que traz um arquivo, e o único que pode ser maior.
import { LIMITE_LOGO } from "../canal/logos.js";

const CAMINHO = /^\/canais\/[^/]+\/logo$/;

// Sobra para os cabeçalhos e separadores do formulário em volta do arquivo.
export const LIMITE_DO_ENVIO = LIMITE_LOGO + 100_000;

export const enviaLogo = (metodo: string, caminho: string) =>
  metodo === "POST" && CAMINHO.test(caminho);

// Devolve vazio quando o envio não traz o arquivo. O formulário é lido pelo
// próprio Node (Response.formData).
export async function arquivoEnviado(corpo: Buffer, tipo = ""): Promise<Buffer> {
  try {
    const resposta = new Response(new Uint8Array(corpo), { headers: { "content-type": tipo } });
    const enviado = (await resposta.formData()).get("logo");
    if (enviado instanceof Blob) return Buffer.from(await enviado.arrayBuffer());
  } catch (erro) {
    if (!(erro instanceof TypeError)) throw erro;
  }
  return Buffer.alloc(0);
}
