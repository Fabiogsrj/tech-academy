// Só desenho da página de tenants e canais.
import type { Tenant } from "../canal/canais.js";
import { Pagina } from "./paginas.js";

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

function DoTenant({ tenant }: { tenant: Tenant }) {
  return (
    <section>
      <h2>{tenant.nome}</h2>
      <Nome
        id={`tenant-${tenant.id}`}
        acao={`/tenants/${tenant.id}`}
        rotulo="Nome do tenant"
        botao="Renomear tenant"
        valor={tenant.nome}
      />
      {tenant.canais.map((canal) => (
        <Nome
          key={canal.id}
          id={`canal-${canal.id}`}
          acao={`/canais/${canal.id}`}
          rotulo="Nome do canal"
          botao="Renomear canal"
          valor={canal.nome}
        />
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

export function PaginaTenants({ tenants, erro }: { tenants: Tenant[]; erro?: string }) {
  return (
    <Pagina titulo="Tenants e canais" erro={erro}>
      {tenants.map((tenant) => (
        <DoTenant key={tenant.id} tenant={tenant} />
      ))}
      <h2>Novo tenant</h2>
      <form method="post" action="/tenants">
        <label htmlFor="nome">Nome do tenant</label>
        <input id="nome" name="nome" />
        <label htmlFor="canal">Nome do primeiro canal</label>
        <input id="canal" name="canal" />
        <button type="submit">Criar tenant</button>
      </form>
    </Pagina>
  );
}
