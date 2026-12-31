// Criar e renomear tenants e canais, e cuidar da logo de cada canal.
import { ErroDeCanal } from "../canal/canais.js";
import { LOGO_GRANDE } from "../canal/logos.js";
import { visualDoFormulario } from "./modelosDeVisual.js";
import { PaginaTenants } from "./paginasDeTenants.js";
import { pagina, redirecionar, type Resposta } from "./respostas.js";
import type { Pedido } from "./rotas.js";

type DosTenants = Pick<Pedido, "canais" | "logos">;

function tenants({ canais, logos }: DosTenants, erro?: string): Resposta {
  const listados = canais.listar().map((tenant) => ({
    ...tenant,
    canais: tenant.canais.map((c) => ({
      ...c,
      temLogo: logos.de(c.id) !== undefined,
      visual: visualDoFormulario(c),
    })),
  }));
  return pagina(PaginaTenants, { tenants: listados, erro }, erro ? 422 : 200);
}

// O envio passou tanto do limite que nem foi guardado para ler.
export const logoGrandeDemais = (pedido: DosTenants) => tenants(pedido, LOGO_GRANDE);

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
  // A busca recusa um canal que não existe antes de o id virar nome de arquivo.
  "/canais/:id/logo": (pedido, id) =>
    pedido.logos.guardar(pedido.canais.buscar(id).id, pedido.logo ?? Buffer.alloc(0)),
  "/canais/:id/logo/remover": (pedido, id) => pedido.logos.remover(pedido.canais.buscar(id).id),
  "/canais/:id/visual": (pedido, id) =>
    pedido.canais.definirVisual(id, campo(pedido, "tema"), campo(pedido, "assunto")),
  // O formulário diz de que tema são as cores: o canal pode ter mudado noutra aba.
  "/canais/:id/cores": (pedido, id) =>
    pedido.canais.definirCores(id, campo(pedido, "tema"), {
      fundo: campo(pedido, "fundo"),
      texto: campo(pedido, "texto"),
      destaque: campo(pedido, "destaque"),
    }),
  "/canais/:id/cores/originais": (pedido, id) =>
    pedido.canais.restaurarCores(id, campo(pedido, "tema")),
};

// Devolve undefined quando o caminho não é de tenant nem de canal.
export function responderTenants(
  pedido: Pedido,
  metodo: string,
  caminho: string,
): Resposta | undefined {
  if (metodo === "GET") return caminho === "/tenants" ? tenants(pedido) : undefined;
  const partes = /^\/(tenants|canais)\/([^/]+)(\/canais|\/logo|\/logo\/remover|\/visual|\/cores|\/cores\/originais)?$/.exec(caminho);
  const chave = partes ? `/${partes[1]}/:id${partes[3] ?? ""}` : caminho;
  const alterar = ALTERACOES[chave];
  if (metodo !== "POST" || !alterar) return undefined;
  return mudar(pedido, () => alterar(pedido, partes?.[2] ?? ""));
}
