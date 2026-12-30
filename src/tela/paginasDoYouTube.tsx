// Só desenho das páginas do YouTube.
import { Botao, Pagina } from "./paginas.js";

interface Canal {
  id: string;
  rotulo: string;
  conectado: boolean;
  autorizar?: string;
}

function Conexao({ id, rotulo, conectado, autorizar }: Canal) {
  return (
    <section className="caixa">
      <h2>{rotulo}</h2>
      <p>{conectado ? "Canal conectado." : "Canal não conectado."}</p>
      {autorizar ? (
        <p>
          <a href={autorizar}>Abrir a página de autorização do Google</a>
        </p>
      ) : (
        <Botao
          acao="/youtube/conectar"
          rotulo={conectado ? "Conectar de novo" : "Conectar canal"}
          canal={id}
        />
      )}
      {conectado && <Botao acao="/youtube/desconectar" rotulo="Desconectar" canal={id} />}
    </section>
  );
}

type Conexoes = { canais: Canal[]; aviso?: string; erro?: string };

export function PaginaYouTube({ canais, aviso, erro }: Conexoes) {
  return (
    <Pagina titulo="YouTube" secao="/youtube" erro={erro}>
      <p>
        O sistema não consegue conferir qual canal do YouTube foi autorizado: confira no primeiro
        envio.
      </p>
      {aviso && <p className="impedimento">{aviso}</p>}
      {canais.map((c) => (
        <Conexao key={c.id} {...c} />
      ))}
    </Pagina>
  );
}

interface Confirmacao {
  id: string;
  roteiro: string;
  titulo: string;
  descricao: string;
  jaEnviado: boolean;
  tenant: string;
  canal: string;
}

export function PaginaConfirmarEnvio(props: Confirmacao) {
  return (
    <Pagina titulo="Enviar ao YouTube" secao="/videos">
      <p>O vídeo vai como privado. Para publicar, use o YouTube Studio.</p>
      <p>{`Tenant: ${props.tenant}`}</p>
      <p>{`Canal: ${props.canal}`}</p>
      <h2>Título</h2>
      <p>{props.titulo}</p>
      <h2>Descrição</h2>
      <p className="texto">{props.descricao}</p>
      <form method="post" action={`/videos/${props.id}/youtube`}>
        {props.jaEnviado && (
          <p>
            <input type="checkbox" id="copia" name="copia" value="sim" required />{" "}
            <span>Este vídeo já foi enviado. Confirmo que quero criar outra cópia.</span>
          </p>
        )}
        <button type="submit" className="principal">
          Enviar
        </button>
      </form>
      <p>
        <a href={`/roteiros/${props.roteiro}/videos`}>Cancelar</a>
      </p>
    </Pagina>
  );
}
