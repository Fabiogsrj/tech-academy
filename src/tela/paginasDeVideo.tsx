// Só desenho das páginas de vídeo e pronúncia.
import type { Entrada } from "../narracao/dicionario.js";
import type { Roteiro } from "../roteiro/roteiro.js";
import type { Versao } from "./modelosDeVideo.js";
import { Botao, Pagina } from "./paginas.js";

interface Lista {
  versoes: Versao[];
  atualizarEm?: number;
  erro?: string;
}

// Só abre a confirmação: nada é enviado aqui.
function EnviarAoYouTube({ id }: { id: string }) {
  return (
    <form method="get" action={`/videos/${id}/youtube`}>
      <button type="submit">Enviar ao YouTube</button>
    </form>
  );
}

function NoYouTube({ versao: { youtube, noStudio, conexao } }: { versao: Versao }) {
  return (
    <>
      {youtube && <p>{`YouTube: ${youtube.estado}`}</p>}
      {youtube?.motivo && <p className="erro">{youtube.motivo}</p>}
      {youtube?.reconectar && <a href={conexao}>Conectar o canal</a>}
      {noStudio.map((link) => (
        <a key={link} href={link}>
          Abrir no YouTube Studio
        </a>
      ))}
    </>
  );
}

function Versoes({ versoes }: { versoes: Versao[] }) {
  return (
    <>
      {versoes.length === 0 && <p>Nenhum vídeo.</p>}
      <ul id="videos">
        {versoes.map((v) => (
          <li key={v.id} className="cartao video">
            <span>
              <a href={`/roteiros/${v.roteiro}/videos`}>{v.titulo}</a>
            </span>
            <span>{v.data}</span>
            <span>voz {v.voz}</span>
            <strong>{v.estado}</strong>
            {v.motivo && <p className="erro">{v.motivo}</p>}
            {v.pronto && (
              <>
                <a href={`/videos/${v.id}`}>Assistir</a>
                <a href={`/videos/${v.id}/baixar`}>Baixar</a>
              </>
            )}
            {v.falhou && <Botao acao={`/videos/${v.id}/tentar`} rotulo="Tentar de novo" />}
            {v.apagavel && <a href={`/videos/${v.id}/apagar`}>Apagar</a>}
            {v.pronto && <EnviarAoYouTube id={v.id} />}
            <NoYouTube versao={v} />
          </li>
        ))}
      </ul>
    </>
  );
}

export function PaginaVideos({ versoes, atualizarEm, erro }: Lista) {
  return (
    <Pagina titulo="Vídeos" secao="/videos" erro={erro} atualizarEm={atualizarEm}>
      <Versoes versoes={versoes} />
    </Pagina>
  );
}

function Pedir({ roteiro, vozes }: { roteiro: Roteiro; vozes: string[] }) {
  if (vozes.length === 0) return <p className="impedimento">Nenhuma voz instalada.</p>;
  return (
    <form method="post" action={`/roteiros/${roteiro.id}/videos`}>
      <label htmlFor="voz">Voz</label>
      <select id="voz" name="voz">
        {vozes.map((voz) => (
          <option key={voz} value={voz}>
            {voz}
          </option>
        ))}
      </select>
      <button type="submit" className="principal">
          Pedir vídeo
        </button>
    </form>
  );
}

type DoRoteiro = Lista & { roteiro: Roteiro; podePedir: boolean; vozes: string[] };

export function PaginaVideosDoRoteiro(props: DoRoteiro) {
  const { roteiro, podePedir, vozes } = props;
  return (
    <Pagina
      titulo={`Vídeos: ${roteiro.titulo}`}
      secao="/videos"
      erro={props.erro}
      atualizarEm={props.atualizarEm}
    >
      {podePedir ? (
        <Pedir roteiro={roteiro} vozes={vozes} />
      ) : (
        <p className="impedimento">Só dá para pedir vídeo de um roteiro aprovado.</p>
      )}
      <Versoes versoes={props.versoes} />
    </Pagina>
  );
}

export function PaginaAssistir({ versao }: { versao: Versao }) {
  return (
    <Pagina titulo={versao.titulo} secao="/videos">
      <p>
        {versao.data} · voz {versao.voz}
      </p>
      <video controls src={`/videos/${versao.id}/arquivo`} />
      <EnviarAoYouTube id={versao.id} />
      <p>
        <a href={`/videos/${versao.id}/baixar`}>Baixar</a>{" "}
        <a href={`/roteiros/${versao.roteiro}/videos`}>Voltar</a>
      </p>
    </Pagina>
  );
}

export function PaginaApagar({ versao }: { versao: Versao }) {
  return (
    <Pagina titulo="Apagar vídeo" secao="/videos">
      <p>
        Apagar a versão de {versao.data}, voz {versao.voz}, de “{versao.titulo}”? O arquivo não
        poderá ser recuperado.
      </p>
      <Botao acao={`/videos/${versao.id}/apagar`} rotulo="Apagar" />
      <p>
        <a href={`/roteiros/${versao.roteiro}/videos`}>Cancelar</a>
      </p>
    </Pagina>
  );
}

export function PaginaPronuncia({ entradas, erro }: { entradas: Entrada[]; erro?: string }) {
  return (
    <Pagina titulo="Pronúncia" secao="/pronuncia" erro={erro}>
      <p>Vale para a voz nas próximas gerações; a legenda mantém a grafia do roteiro.</p>
      <form method="post" action="/pronuncia">
        <label htmlFor="escrito">Como se escreve</label>
        <input id="escrito" name="escrito" />
        <label htmlFor="falar">Como falar</label>
        <input id="falar" name="falar" />
        <button type="submit" className="principal">
          Cadastrar
        </button>
      </form>
      {entradas.length === 0 && <p>Nenhuma entrada.</p>}
      <ul>
        {entradas.map((e) => (
          <li key={e.escrito} className="cartao entrada">
            <span>
              {e.escrito} → {e.falar}
            </span>
            <form method="post" action="/pronuncia/remover">
              <input type="hidden" name="escrito" value={e.escrito} />
              <button type="submit">Remover</button>
            </form>
          </li>
        ))}
      </ul>
    </Pagina>
  );
}
