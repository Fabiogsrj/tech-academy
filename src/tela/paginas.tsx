// Só desenho. O React escapa todo texto, então título e texto saem como texto puro.
import type { ReactNode } from "react";
import type { DadosRoteiro, Roteiro } from "../roteiro/roteiro.js";
import type { Contagem } from "./contagem.js";
import type { filtroDaLista, Opcao, RoteiroListado } from "./modelos.js";

interface Moldura {
  titulo: string;
  erro?: string;
  // Segundos até a página se recarregar sozinha.
  atualizarEm?: number;
  children: ReactNode;
}

export function Pagina({ titulo, erro, atualizarEm, children }: Moldura) {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {atualizarEm && <meta httpEquiv="refresh" content={String(atualizarEm)} />}
        <title>{titulo}</title>
        <link rel="stylesheet" href="/estilo.css" />
      </head>
      <body>
        <nav>
          <a href="/">Roteiros</a> <a href="/arquivados">Arquivados</a>{" "}
          <a href="/roteiros/novo">Novo roteiro</a> <a href="/videos">Vídeos</a>{" "}
          <a href="/pronuncia">Pronúncia</a> <a href="/youtube">YouTube</a>{" "}
          <a href="/tenants">Tenants</a>
        </nav>
        <h1>{titulo}</h1>
        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}
        {children}
      </body>
    </html>
  );
}

export function Botao({ acao, rotulo, canal }: { acao: string; rotulo: string; canal?: string }) {
  return (
    <form method="post" action={acao}>
      {canal && <input type="hidden" name="canal" value={canal} />}
      <button type="submit">{rotulo}</button>
    </form>
  );
}

interface Selecao {
  nome: string;
  opcoes: Opcao[];
  escolhido?: string;
  vazio: string;
}

function Selecao({ nome, opcoes, escolhido, vazio }: Selecao) {
  return (
    <select id={nome} name={nome} defaultValue={escolhido ?? ""}>
      <option value="">{vazio}</option>
      {opcoes.map((o) => (
        <option key={o.id} value={o.id}>
          {o.rotulo}
        </option>
      ))}
    </select>
  );
}

type Filtragem = ReturnType<typeof filtroDaLista>;

function Filtro({ acao, filtro }: { acao: string; filtro: Filtragem }) {
  return (
    <form method="get" action={acao}>
      <label htmlFor="tenant">Tenant</label>
      <Selecao nome="tenant" opcoes={filtro.tenants} escolhido={filtro.tenant} vazio="Todos" />
      <label htmlFor="canal">Canal</label>
      <Selecao nome="canal" opcoes={filtro.canais} escolhido={filtro.canal} vazio="Todos" />
      <button type="submit">Filtrar</button>
    </form>
  );
}

type DaLista = { id: string; titulo: string; roteiros: RoteiroListado[] };

function Lista({ id, titulo, roteiros }: DaLista) {
  return (
    <section id={id}>
      <h2>{titulo}</h2>
      {roteiros.length === 0 && <p>Nenhum roteiro.</p>}
      <ul>
        {roteiros.map((r) => (
          <li key={r.id}>
            <a href={`/roteiros/${r.id}`}>{r.titulo}</a>
            <span>{r.rotulo}</span>
            <a href={`/roteiros/${r.id}/revisao`}>Revisar</a>
            <a href={`/roteiros/${r.id}/videos`}>Vídeos</a>
            <Botao acao={`/roteiros/${r.id}/arquivar`} rotulo="Arquivar" />
          </li>
        ))}
      </ul>
    </section>
  );
}

interface Inicial {
  rascunhos: RoteiroListado[];
  aprovados: RoteiroListado[];
  filtro: Filtragem;
  erro?: string;
}

export function PaginaInicial(props: Inicial) {
  return (
    <Pagina titulo="Roteiros" erro={props.erro}>
      <Filtro acao="/" filtro={props.filtro} />
      <Lista id="rascunhos" titulo="Rascunhos" roteiros={props.rascunhos} />
      <Lista id="aprovados" titulo="Aprovados" roteiros={props.aprovados} />
    </Pagina>
  );
}

type Arquivados = { arquivados: RoteiroListado[]; filtro: Filtragem };

export function PaginaArquivados({ arquivados, filtro }: Arquivados) {
  return (
    <Pagina titulo="Arquivados">
      <Filtro acao="/arquivados" filtro={filtro} />
      {arquivados.length === 0 && <p>Nenhum roteiro.</p>}
      <ul>
        {arquivados.map((r) => (
          <li key={r.id}>
            <span>{r.titulo}</span>
            <span>{r.rotulo}</span>
            <a href={`/roteiros/${r.id}/videos`}>Vídeos</a>
            <Botao acao={`/roteiros/${r.id}/desarquivar`} rotulo="Desarquivar" />
          </li>
        ))}
      </ul>
    </Pagina>
  );
}

export interface Formulario {
  titulo: string;
  acao: string;
  valores: DadosRoteiro;
  contagem: Contagem;
  salvo?: Roteiro;
  erro?: string;
  canais: Opcao[];
}

export function PaginaFormulario(props: Formulario) {
  const { titulo, acao, valores, contagem, salvo, erro, canais } = props;
  return (
    <Pagina titulo={titulo} erro={erro}>
      {salvo && <p>Estado: {salvo.estado}</p>}
      <form method="post" action={acao}>
        <label htmlFor="canal">Canal</label>
        <Selecao nome="canal" opcoes={canais} escolhido={valores.canal} vazio="Escolha o canal" />
        <label htmlFor="titulo">Título</label>
        <input id="titulo" name="titulo" defaultValue={valores.titulo} />
        <label htmlFor="texto">Texto</label>
        <textarea id="texto" name="texto" rows={12} defaultValue={valores.texto} />
        <p id="contador" className={contagem.classe} aria-live="polite">
          {contagem.rotulo}
        </p>
        <label htmlFor="fonte">Link da fonte (opcional)</label>
        <input id="fonte" name="fonte" defaultValue={valores.fonte} />
        <button type="submit">Salvar</button>
      </form>
      {salvo && (
        <>
          <p>
            <a href={`/roteiros/${salvo.id}/revisao`}>Revisar a versão salva</a>{" "}
            <a href={`/roteiros/${salvo.id}/videos`}>Vídeos</a>
          </p>
          <Botao acao={`/roteiros/${salvo.id}/arquivar`} rotulo="Arquivar" />
        </>
      )}
      <script type="module" src="/tela/cliente/contador.js" />
    </Pagina>
  );
}

export function PaginaArquivado({ roteiro }: { roteiro: Roteiro }) {
  return (
    <Pagina titulo={roteiro.titulo}>
      <p>Este roteiro está arquivado. Desarquive para editar.</p>
      <p className="texto">{roteiro.texto}</p>
      <Botao acao={`/roteiros/${roteiro.id}/desarquivar`} rotulo="Desarquivar" />
    </Pagina>
  );
}

export interface Revisao {
  roteiro: Roteiro;
  frases: string[];
  versao: string;
  impedimento?: string;
  erro?: string;
  canal: string;
}

export function PaginaRevisao(props: Revisao) {
  const { roteiro, frases, versao, impedimento, erro, canal } = props;
  return (
    <Pagina titulo={`Revisão: ${roteiro.titulo}`} erro={erro}>
      <p>Canal: {canal}</p>
      {roteiro.fonte && <p>Fonte: {roteiro.fonte}</p>}
      <ol>
        {frases.map((frase, posicao) => (
          <li key={posicao}>{frase}</li>
        ))}
      </ol>
      {impedimento ? (
        <p className="impedimento">Não dá para aprovar: {impedimento}.</p>
      ) : (
        <form method="post" action={`/roteiros/${roteiro.id}/aprovar`}>
          <input type="hidden" name="versao" value={versao} />
          <button type="submit">Aprovar</button>
        </form>
      )}
      <p>
        <a href={`/roteiros/${roteiro.id}`}>Editar</a>
      </p>
    </Pagina>
  );
}

export function PaginaErro({ mensagem }: { mensagem: string }) {
  return <Pagina titulo="Erro" erro={mensagem} children={null} />;
}
