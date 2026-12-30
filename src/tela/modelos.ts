// O que cada página mostra. As páginas (.tsx) só desenham o que sai daqui.
import { createHash } from "node:crypto";
import type { CanalDoTenant, Tenant } from "../canal/canais.js";
import {
  canalDe,
  ErroDeRoteiro,
  motivoParaNaoAprovar,
  type DadosRoteiro,
  type Roteiro,
} from "../roteiro/roteiro.js";
import type { Roteiros } from "../roteiro/roteiros.js";
import { dividirFrases } from "../roteiro/texto.js";

export function separarPorEstado<R extends Roteiro>(roteiros: R[]) {
  return {
    rascunhos: roteiros.filter((r) => r.estado === "rascunho"),
    aprovados: roteiros.filter((r) => r.estado === "aprovado"),
    arquivados: roteiros.filter((r) => r.estado === "arquivado"),
  };
}

export const rotuloDoCanal = ({ tenant, nome }: CanalDoTenant) => `${tenant} / ${nome}`;

export interface Opcao {
  id: string;
  rotulo: string;
}

export const opcoesDeCanal = (canais: CanalDoTenant[]): Opcao[] =>
  canais.map((c) => ({ id: c.id, rotulo: rotuloDoCanal(c) }));

export type RoteiroListado = Roteiro & { rotulo: string };

// O que veio no endereço; vazio é "todos".
export interface Filtro {
  tenant: string;
  canal: string;
}

export function listaDeRoteiros(
  roteiros: Roteiro[],
  canais: CanalDoTenant[],
  { tenant, canal }: Filtro,
) {
  const porId = new Map(canais.map((c) => [c.id, c]));
  const listados = roteiros
    .map((roteiro) => ({ roteiro, doCanal: porId.get(canalDe(roteiro))! }))
    .filter(({ doCanal }) => !tenant || doCanal.tenantId === tenant)
    .filter(({ doCanal }) => !canal || doCanal.id === canal)
    .map(({ roteiro, doCanal }) => ({ ...roteiro, rotulo: rotuloDoCanal(doCanal) }));
  return separarPorEstado(listados);
}

export function filtroDaLista(tenants: Tenant[], canais: CanalDoTenant[], escolhido: Filtro) {
  return {
    ...escolhido,
    tenants: tenants.map((t) => ({ id: t.id, rotulo: t.nome })),
    canais: opcoesDeCanal(canais),
  };
}

// Impressão do conteúdo que a pessoa viu; calculada na hora, nada é gravado.
export function versaoDe(roteiro: Roteiro): string {
  const { titulo, texto, fonte } = roteiro;
  const conteudo = JSON.stringify([titulo, texto, fonte ?? "", canalDe(roteiro)]);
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
    canal: campo("canal"),
  };
}
