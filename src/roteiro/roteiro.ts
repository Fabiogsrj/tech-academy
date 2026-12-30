import { contarPalavras } from "./texto.js";

export const LIMITE_TITULO = 100;
export const LIMITE_PALAVRAS = 150;

// O canal do que foi gravado sem canal (spec 11, R10).
export const CANAL_PADRAO = "padrao";
export const canalDe = ({ canal }: { canal?: string }) => canal ?? CANAL_PADRAO;

export type Estado = "rascunho" | "aprovado" | "arquivado";

export interface DadosRoteiro {
  titulo: string;
  texto: string;
  fonte?: string;
  canal?: string;
}

export interface Roteiro extends DadosRoteiro {
  id: string;
  estado: Estado;
}

export class ErroDeRoteiro extends Error {}

const ARQUIVADO = "o roteiro está arquivado; desarquive antes";

export function novoRoteiro(id: string, dados: DadosRoteiro): Roteiro {
  return { id, ...validar(dados), estado: "rascunho" };
}

export function editarRoteiro(roteiro: Roteiro, dados: DadosRoteiro): Roteiro {
  recusarArquivado(roteiro);
  const novos = validar({ ...dados, canal: dados.canal ?? roteiro.canal });
  const mudou =
    novos.titulo !== roteiro.titulo ||
    novos.texto !== roteiro.texto ||
    canalDe(novos) !== canalDe(roteiro);
  return { id: roteiro.id, ...novos, estado: mudou ? "rascunho" : roteiro.estado };
}

export function aprovarRoteiro(roteiro: Roteiro): Roteiro {
  const motivo = motivoParaNaoAprovar(roteiro);
  if (motivo) throw new ErroDeRoteiro(motivo);
  return { ...roteiro, estado: "aprovado" };
}

export function motivoParaNaoAprovar({ estado, texto }: Roteiro): string | undefined {
  if (estado === "arquivado") return ARQUIVADO;
  const total = contarPalavras(texto);
  if (total > LIMITE_PALAVRAS) {
    return `o texto tem ${total} palavras; o limite é ${LIMITE_PALAVRAS}`;
  }
  return undefined;
}

export function arquivarRoteiro(roteiro: Roteiro): Roteiro {
  if (roteiro.estado === "arquivado") {
    throw new ErroDeRoteiro("o roteiro já está arquivado");
  }
  return { ...roteiro, estado: "arquivado" };
}

export function desarquivarRoteiro(roteiro: Roteiro): Roteiro {
  if (roteiro.estado !== "arquivado") {
    throw new ErroDeRoteiro("o roteiro não está arquivado");
  }
  return { ...roteiro, estado: "rascunho" };
}

function recusarArquivado(roteiro: Roteiro): void {
  if (roteiro.estado === "arquivado") {
    throw new ErroDeRoteiro(ARQUIVADO);
  }
}

function validar({ titulo, texto, fonte, canal }: DadosRoteiro): DadosRoteiro {
  const dados: DadosRoteiro = { titulo: titulo.trim(), texto: texto.trim() };
  if (dados.titulo === "") throw new ErroDeRoteiro("o título é obrigatório");
  if (dados.texto === "") throw new ErroDeRoteiro("o texto é obrigatório");
  // Conta por código Unicode: um emoji vale um caractere, não dois.
  if ([...dados.titulo].length > LIMITE_TITULO) {
    throw new ErroDeRoteiro(`o título passa de ${LIMITE_TITULO} caracteres`);
  }
  const link = fonte?.trim();
  if (link) dados.fonte = link;
  if (canal === "") throw new ErroDeRoteiro("escolha o canal");
  if (canal !== undefined) dados.canal = canal;
  return dados;
}
