// Só desenho das páginas do YouTube.
import { Botao, Pagina } from "./paginas.js";

interface Canal {
  conectado: boolean;
  autorizar?: string;
  erro?: string;
}

export function PaginaYouTube({ conectado, autorizar, erro }: Canal) {
  return (
    <Pagina titulo="YouTube" erro={erro}>
      <p>{conectado ? "Canal conectado." : "Nenhum canal conectado."}</p>
      {autorizar ? (
        <p>
          <a href={autorizar}>Abrir a página de autorização do Google</a>
        </p>
      ) : (
        <Botao acao="/youtube/conectar" rotulo={conectado ? "Conectar de novo" : "Conectar canal"} />
      )}
      {conectado && <Botao acao="/youtube/desconectar" rotulo="Desconectar" />}
    </Pagina>
  );
}

interface Confirmacao {
  id: string;
  roteiro: string;
  titulo: string;
  descricao: string;
  jaEnviado: boolean;
}

export function PaginaConfirmarEnvio(props: Confirmacao) {
  return (
    <Pagina titulo="Enviar ao YouTube">
      <p>O vídeo vai como privado. Para publicar, use o YouTube Studio.</p>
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
        <button type="submit">Enviar</button>
      </form>
      <p>
        <a href={`/roteiros/${props.roteiro}/videos`}>Cancelar</a>
      </p>
    </Pagina>
  );
}
