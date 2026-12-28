// O título e a descrição que vão para o YouTube.
import { semCrases } from "../roteiro/codigo.js";
import type { Conteudo } from "../video/videos.js";

// O YouTube não aceita "<" nem ">" no título e na descrição.
const limpar = (texto: string) => semCrases(texto).replace(/[<>]/g, "");

export function paraOYouTube({ titulo, texto, fonte }: Conteudo) {
  const rodape = fonte ? `\n\nFonte: ${fonte.replace(/[<>]/g, "")}` : "";
  return { titulo: limpar(titulo), descricao: `${limpar(texto)}${rodape}` };
}
