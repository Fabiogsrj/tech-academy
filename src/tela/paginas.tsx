// Só desenho. O React escapa todo texto, então título e texto saem como texto puro.
import type { ReactNode } from "react";
import type { DadosRoteiro, Roteiro } from "../roteiro/roteiro.js";
import type { Contagem } from "./contagem.js";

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
          <a href="/pronuncia">Pronúncia</a> <a href="/youtube">YouTube</a>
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

export function Botao({ acao, rotulo }: { acao: string; rotulo: string }) {
  return (
    <form method="post" action={acao}>
      <button type="submit">{rotulo}</button>
    </form>
  );
}

function Lista({ id, titulo, roteiros }: { id: string; titulo: string; roteiros: Roteiro[] }) {
  return (
    <section id={id}>
      <h2>{titulo}</h2>
      {roteiros.length === 0 && <p>Nenhum roteiro.</p>}
      <ul>
        {roteiros.map((r) => (
          <li key={r.id}>
            <a href={`/roteiros/${r.id}`}>{r.titulo}</a>
            <a href={`/roteiros/${r.id}/revisao`}>Revisar</a>
            <a href={`/roteiros/${r.id}/videos`}>Vídeos</a>
            <Botao acao={`/roteiros/${r.id}/arquivar`} rotulo="Arquivar" />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PaginaInicial(props: { rascunhos: Roteiro[]; aprovados: Roteiro[]; erro?: string }) {
  return (
    <Pagina titulo="Roteiros" erro={props.erro}>
      <Lista id="rascunhos" titulo="Rascunhos" roteiros={props.rascunhos} />
      <Lista id="aprovados" titulo="Aprovados" roteiros={props.aprovados} />
    </Pagina>
  );
}

export function PaginaArquivados({ arquivados }: { arquivados: Roteiro[] }) {
  return (
    <Pagina titulo="Arquivados">
      {arquivados.length === 0 && <p>Nenhum roteiro.</p>}
      <ul>
        {arquivados.map((r) => (
          <li key={r.id}>
            <span>{r.titulo}</span>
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
}

export function PaginaFormulario({ titulo, acao, valores, contagem, salvo, erro }: Formulario) {
  return (
    <Pagina titulo={titulo} erro={erro}>
      {salvo && <p>Estado: {salvo.estado}</p>}
      <form method="post" action={acao}>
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
}

export function PaginaRevisao({ roteiro, frases, versao, impedimento, erro }: Revisao) {
  return (
    <Pagina titulo={`Revisão: ${roteiro.titulo}`} erro={erro}>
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
