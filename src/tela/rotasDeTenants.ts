// Criar e renomear tenants e canais.
import { ErroDeCanal } from "../canal/canais.js";
import { PaginaTenants } from "./paginasDeTenants.js";
import { pagina, redirecionar, type Resposta } from "./respostas.js";
import type { Pedido } from "./rotas.js";

function tenants({ canais }: Pedido, erro?: string): Resposta {
  return pagina(PaginaTenants, { tenants: canais.listar(), erro }, erro ? 422 : 200);
}

function mudar(pedido: Pedido, acao: () => void): Resposta {
  try {
    acao();
    return redirecionar("/tenants");
  } catch (erro) {
    if (!(erro instanceof ErroDeCanal)) throw erro;
    return tenants(pedido, erro.message);
  }
}

const campo = ({ campos }: Pedido, nome: string) => campos.get(nome) ?? "";

type Alteracao = (pedido: Pedido, id: string) => void;

// Chave: o caminho com o id trocado por ":id".
const ALTERACOES: Partial<Record<string, Alteracao>> = {
  "/tenants": (pedido) => {
    pedido.canais.criarTenant(campo(pedido, "nome"), campo(pedido, "canal"));
  },
  "/tenants/:id": (pedido, id) => pedido.canais.renomearTenant(id, campo(pedido, "nome")),
  "/tenants/:id/canais": (pedido, id) => {
    pedido.canais.criarCanal(id, campo(pedido, "nome"));
  },
  "/canais/:id": (pedido, id) => pedido.canais.renomearCanal(id, campo(pedido, "nome")),
};

// Devolve undefined quando o caminho não é de tenant nem de canal.
export function responderTenants(
  pedido: Pedido,
  metodo: string,
  caminho: string,
): Resposta | undefined {
  if (metodo === "GET") return caminho === "/tenants" ? tenants(pedido) : undefined;
  const partes = /^\/(tenants|canais)\/([^/]+)(\/canais)?$/.exec(caminho);
  const chave = partes ? `/${partes[1]}/:id${partes[3] ?? ""}` : caminho;
  const alterar = ALTERACOES[chave];
  if (metodo !== "POST" || !alterar) return undefined;
  return mudar(pedido, () => alterar(pedido, partes?.[2] ?? ""));
}
