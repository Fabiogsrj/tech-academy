// Tenants (marca ou cliente) e os canais do YouTube de cada um, em
// dados/tenants.json. Não se apaga tenant nem canal.
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { gravarLista, lerLista } from "../arquivo/json.js";
import type { Cores, Tema } from "../motor/tecnologia/temas.js";
import { CANAL_PADRAO } from "../roteiro/roteiro.js";
import {
  assuntoValido,
  coresValidas,
  ErroDeCanal,
  temaValido,
  visualDe,
  type Visual,
  type VisualGravado,
} from "./visual.js";

export { ErroDeCanal };

export const LIMITE_NOME = 60;

export interface Canal extends VisualGravado {
  id: string;
  nome: string;
}

export interface Tenant {
  id: string;
  nome: string;
  canais: Canal[];
}

// Um canal junto com o tenant dele.
export interface CanalDoTenant extends Canal {
  tenantId: string;
  tenant: string;
}

// Onde fica o que existia antes dos tenants. Só vai para o disco na primeira
// criação ou renomeação.
const inicial = (): Tenant[] => [
  { id: "padrao", nome: "Padrão", canais: [{ id: CANAL_PADRAO, nome: "Padrão" }] },
];

const comparavel = (nome: string) => nome.normalize("NFC").toLocaleLowerCase("pt-BR");

// Devolve o nome aparado. Os "irmãos" são os outros nomes que não podem se repetir.
function validarNome(nome: string, irmaos: { id: string; nome: string }[], id: string): string {
  const limpo = nome.trim();
  if (limpo === "") throw new ErroDeCanal("o nome é obrigatório");
  // Conta por código Unicode, como o título do roteiro.
  if ([...limpo].length > LIMITE_NOME) {
    throw new ErroDeCanal(`o nome passa de ${LIMITE_NOME} caracteres`);
  }
  if (irmaos.some((i) => i.id !== id && comparavel(i.nome) === comparavel(limpo))) {
    throw new ErroDeCanal(`já existe o nome "${limpo}"`);
  }
  return limpo;
}

export type Canais = ReturnType<typeof abrirCanais>;

export function abrirCanais(pasta = "dados") {
  const caminho = join(pasta, "tenants.json");

  function listar(): Tenant[] {
    const gravados = lerLista<Tenant>(caminho, "tenants");
    return gravados.length > 0 ? gravados : inicial();
  }
  const gravar = (tenants: Tenant[]) => gravarLista(caminho, "tenants", tenants);

  const todos = (): CanalDoTenant[] =>
    listar().flatMap((t) => t.canais.map((c) => ({ ...c, tenantId: t.id, tenant: t.nome })));

  function buscar(id: string): CanalDoTenant {
    const canal = todos().find((c) => c.id === id);
    if (!canal) throw new ErroDeCanal("canal não encontrado");
    return canal;
  }

  function tenantDe(tenants: Tenant[], id: string): Tenant {
    const tenant = tenants.find((t) => t.id === id);
    if (!tenant) throw new ErroDeCanal("tenant não encontrado");
    return tenant;
  }

  function alterar(id: string, mudar: (canal: Canal) => void): void {
    const tenants = listar();
    const { canais } = tenantDe(tenants, buscar(id).tenantId);
    mudar(canais.find((c) => c.id === id)!);
    gravar(tenants);
  }

  // Sem cores, apaga as trocadas daquele tema.
  function guardarCores(id: string, tema: Tema, cores?: Cores): void {
    alterar(id, (canal) => {
      const { [tema]: _, ...outras } = canal.cores ?? {};
      canal.cores = cores ? { ...outras, [tema]: cores } : outras;
    });
  }

  return {
    listar,
    todos,
    buscar,
    visual: (id: string): Visual => visualDe(buscar(id)),
    definirVisual(id: string, tema: string, assunto: string): void {
      const visual = { tema: temaValido(tema), assunto: assuntoValido(assunto) };
      alterar(id, (canal) => Object.assign(canal, visual));
    },
    definirCores(id: string, tema: string, cores: Cores): void {
      const doTema = temaValido(tema);
      guardarCores(id, doTema, coresValidas(doTema, cores));
    },
    restaurarCores(id: string, tema: string): void {
      guardarCores(id, temaValido(tema));
    },
    // Um tenant nasce com o primeiro canal: não existe tenant sem canal.
    criarTenant(nome: string, canal: string): Tenant {
      const tenants = listar();
      const id = randomUUID();
      const tenant = {
        id,
        nome: validarNome(nome, tenants, id),
        canais: [{ id: randomUUID(), nome: validarNome(canal, [], "") }],
      };
      gravar([...tenants, tenant]);
      return tenant;
    },
    renomearTenant(id: string, nome: string): void {
      const tenants = listar();
      tenantDe(tenants, id).nome = validarNome(nome, tenants, id);
      gravar(tenants);
    },
    criarCanal(tenantId: string, nome: string): Canal {
      const tenants = listar();
      const { canais } = tenantDe(tenants, tenantId);
      const id = randomUUID();
      const canal = { id, nome: validarNome(nome, canais, id) };
      canais.push(canal);
      gravar(tenants);
      return canal;
    },
    renomearCanal(id: string, nome: string): void {
      const irmaos = () => tenantDe(listar(), buscar(id).tenantId).canais;
      alterar(id, (canal) => (canal.nome = validarNome(nome, irmaos(), id)));
    },
  };
}
