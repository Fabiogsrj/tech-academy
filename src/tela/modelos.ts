// O que cada página mostra. As páginas (.tsx) só desenham o que sai daqui.
import { createHash } from "node:crypto";
import {
  ErroDeRoteiro,
  motivoParaNaoAprovar,
  type DadosRoteiro,
  type Roteiro,
} from "../roteiro/roteiro.js";
import type { Roteiros } from "../roteiro/roteiros.js";
import { dividirFrases } from "../roteiro/texto.js";

export function separarPorEstado(roteiros: Roteiro[]) {
  return {
    rascunhos: roteiros.filter((r) => r.estado === "rascunho"),
    aprovados: roteiros.filter((r) => r.estado === "aprovado"),
    arquivados: roteiros.filter((r) => r.estado === "arquivado"),
  };
}

// Impressão do conteúdo que a pessoa viu; calculada na hora, nada é gravado.
export function versaoDe({ titulo, texto, fonte }: Roteiro): string {
  const conteudo = JSON.stringify([titulo, texto, fonte ?? ""]);
  return createHash("sha256").update(conteudo).digest("hex");
}

export function revisaoDe(roteiro: Roteiro) {
  const jaAprovado = roteiro.estado === "aprovado" ? "este roteiro já está aprovado" : undefined;
  return {
    roteiro,
    frases: dividirFrases(roteiro.texto),
    versao: versaoDe(roteiro),
    impedimento: motivoParaNaoAprovar(roteiro) ?? jaAprovado,
  };
}

// A conferência e a aprovação são síncronas: nenhum outro pedido entra no meio.
export function aprovarRevisado(roteiros: Roteiros, id: string, versao: string): Roteiro {
  if (versaoDe(roteiros.buscar(id)) !== versao) {
    throw new ErroDeRoteiro("o roteiro mudou depois que a revisão foi aberta; revise de novo");
  }
  return roteiros.aprovar(id);
}

export function dadosDoFormulario(campos: URLSearchParams): DadosRoteiro {
  const campo = (nome: string) => campos.get(nome) ?? "";
  return {
    titulo: campo("titulo"),
    // O navegador envia quebras de linha como \r\n. Sem normalizar, salvar um
    // aprovado sem mudar nada contaria como edição e o voltaria a rascunho.
    texto: campo("texto").replaceAll("\r\n", "\n"),
    fonte: campo("fonte"),
  };
}
