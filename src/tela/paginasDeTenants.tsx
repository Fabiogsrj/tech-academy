// Só desenho da página de tenants e canais.
import { Fragment } from "react";
import type { Canal, Tenant } from "../canal/canais.js";
import { Botao, Pagina } from "./paginas.js";

interface Nome {
  id: string;
  acao: string;
  rotulo: string;
  botao: string;
  valor?: string;
}

function Nome({ id, acao, rotulo, botao, valor }: Nome) {
  return (
    <form method="post" action={acao}>
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} name="nome" defaultValue={valor} />
      <button type="submit">{botao}</button>
    </form>
  );
}

type CanalListado = Canal & { temLogo: boolean };
type TenantListado = Omit<Tenant, "canais"> & { canais: CanalListado[] };

function Logo({ canal }: { canal: CanalListado }) {
  const id = `logo-${canal.id}`;
  return (
    <>
      <form method="post" action={`/canais/${canal.id}/logo`} encType="multipart/form-data">
        <label htmlFor={id}>
          Logo de {canal.nome} (PNG ou JPG, até 2 MB): {canal.temLogo ? "escolhida" : "nenhuma"}
        </label>
        <input id={id} name="logo" type="file" accept="image/png,image/jpeg" />
        <button type="submit">{canal.temLogo ? "Trocar logo" : "Escolher logo"}</button>
      </form>
      {canal.temLogo && <Botao acao={`/canais/${canal.id}/logo/remover`} rotulo="Remover logo" />}
    </>
  );
}

function DoTenant({ tenant }: { tenant: TenantListado }) {
  return (
    <section className="caixa">
      <h2>{tenant.nome}</h2>
      <Nome
        id={`tenant-${tenant.id}`}
        acao={`/tenants/${tenant.id}`}
        rotulo="Nome do tenant"
        botao="Renomear tenant"
        valor={tenant.nome}
      />
      {tenant.canais.map((canal) => (
        <Fragment key={canal.id}>
          <Nome
            id={`canal-${canal.id}`}
            acao={`/canais/${canal.id}`}
            rotulo="Nome do canal"
            botao="Renomear canal"
            valor={canal.nome}
          />
          <Logo canal={canal} />
        </Fragment>
      ))}
      <Nome
        id={`novo-${tenant.id}`}
        acao={`/tenants/${tenant.id}/canais`}
        rotulo="Novo canal"
        botao="Criar canal"
      />
    </section>
  );
}

export function PaginaTenants({ tenants, erro }: { tenants: TenantListado[]; erro?: string }) {
  return (
    <Pagina titulo="Tenants e canais" secao="/tenants" erro={erro}>
      {tenants.map((tenant) => (
        <DoTenant key={tenant.id} tenant={tenant} />
      ))}
      <h2>Novo tenant</h2>
      <form method="post" action="/tenants">
        <label htmlFor="nome">Nome do tenant</label>
        <input id="nome" name="nome" />
        <label htmlFor="canal">Nome do primeiro canal</label>
        <input id="canal" name="canal" />
        <button type="submit" className="principal">
          Criar tenant
        </button>
      </form>
    </Pagina>
  );
}
