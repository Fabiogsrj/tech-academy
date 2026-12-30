// O menu de todas as páginas e qual delas é a seção atual.
const SECOES = [
  { caminho: "/", rotulo: "Roteiros" },
  { caminho: "/arquivados", rotulo: "Arquivados" },
  { caminho: "/roteiros/novo", rotulo: "Novo roteiro" },
  { caminho: "/videos", rotulo: "Vídeos" },
  { caminho: "/pronuncia", rotulo: "Pronúncia" },
  { caminho: "/youtube", rotulo: "YouTube" },
  { caminho: "/tenants", rotulo: "Tenants" },
] as const;

export type Secao = (typeof SECOES)[number]["caminho"];

// Sem seção (página de erro), nada fica marcado.
export const menu = (atual?: Secao) =>
  SECOES.map((secao) => ({
    ...secao,
    atual: secao.caminho === atual ? ("page" as const) : undefined,
  }));
