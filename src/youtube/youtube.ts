// Conectar o canal e enviar os vídeos prontos. Nada é enviado nem reenviado
// sozinho.
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { abrirCanais } from "../canal/canais.js";
import { canalDe } from "../roteiro/roteiro.js";
import type { Estudio } from "../video/estudio.js";
import { abrirVideos, type Envio, type Video } from "../video/videos.js";
import { paraOYouTube } from "./conteudo.js";
import { AutorizacaoRecusada, ErroDoYouTube } from "./erros.js";
import { criarGoogle, urlDeAutorizacao, type PedidoDeAutorizacao } from "./google.js";
import { abrirGuardado } from "./guardado.js";

export const REINICIADO_NO_ENVIO =
  "o sistema foi reiniciado durante o envio; confira o canal no YouTube Studio antes de tentar de novo";

export interface Opcoes {
  estudio: Estudio;
  buscar?: typeof fetch;
  avisar?: (erro: unknown) => void;
}

export type YouTube = ReturnType<typeof criarYouTube>;

export const jaEnviado = (video: Video) => !!video.envios?.some((e) => e.estado === "enviado");

const aleatorio = () => randomBytes(32).toString("base64url");

export function criarYouTube({ estudio, buscar = fetch, avisar = console.error }: Opcoes) {
  const guardado = abrirGuardado(estudio.pasta);
  const videos = abrirVideos(estudio.pasta);
  const canais = abrirCanais(estudio.pasta);
  const google = criarGoogle(buscar);
  const andando = new Set<Promise<void>>();
  // Só em memória: reiniciar o sistema no meio da autorização pede outra.
  let pendente: (PedidoDeAutorizacao & { canal: string }) | undefined;

  const conectado = (canal: string) => guardado.autorizacao(canal) !== undefined;

  // O envio em andamento de um vídeo é sempre o último da lista dele.
  function registrar(id: string, envio: Envio): void {
    const video = videos.buscar(id);
    const anteriores = video.envios?.filter((e) => e.estado !== "enviando") ?? [];
    videos.atualizar({ ...video, envios: [...anteriores, envio] });
  }

  function falha(erro: unknown): Envio {
    const reconectar = erro instanceof AutorizacaoRecusada;
    const motivo = erro instanceof Error ? erro.message : String(erro);
    return { estado: "falhou", motivo, ...(reconectar && { reconectar }) };
  }

  async function transmitir(video: Video, renovacao: string): Promise<void> {
    const canal = canalDe(video);
    try {
      const acesso = await google.acesso(guardado.cliente(), renovacao);
      const mp4 = readFileSync(estudio.caminhoDe(video.id));
      const youtubeId = await google.enviar(acesso, paraOYouTube(video.conteudo!), mp4);
      registrar(video.id, { estado: "enviado", youtubeId });
    } catch (erro) {
      // Se a pessoa já conectou de novo, a autorização nova fica.
      if (erro instanceof AutorizacaoRecusada && guardado.autorizacao(canal) === renovacao) {
        guardado.desautorizar(canal);
      }
      registrar(video.id, falha(erro));
    }
  }

  // Recusa o que não pode ser enviado, seja na confirmação, seja no envio.
  function paraEnviar(id: string): Video {
    const video = estudio.buscar(id);
    if (video.estado !== "pronto") {
      throw new ErroDoYouTube("só um vídeo pronto pode ser enviado");
    }
    if (!video.conteudo) {
      throw new ErroDoYouTube(
        "este vídeo é anterior ao envio para o YouTube e não guardou o título e o texto; gere outro",
      );
    }
    if (video.envios?.some((e) => e.estado === "enviando")) {
      throw new ErroDoYouTube("este vídeo já está sendo enviado");
    }
    return video;
  }

  return {
    conectado,
    paraEnviar,
    canal: canais.buscar,
    canais: () => canais.todos().map((c) => ({ ...c, conectado: conectado(c.id) })),
    // Devolve o endereço da página de autorização do Google.
    conectar(canal: string, retorno: string): string {
      canais.buscar(canal);
      const cliente = guardado.cliente();
      pendente = { canal, retorno, estado: aleatorio(), verificador: aleatorio() };
      return urlDeAutorizacao(cliente, pendente);
    },
    async concluir(resposta: URLSearchParams): Promise<void> {
      const pedido = pendente;
      if (!pedido || resposta.get("state") !== pedido.estado) {
        throw new ErroDoYouTube("a resposta de autorização não corresponde ao pedido feito");
      }
      pendente = undefined;
      const codigo = resposta.get("code");
      if (!codigo) throw new ErroDoYouTube("o canal não foi autorizado na página do Google");
      const renovacao = await google.autorizar(guardado.cliente(), codigo, pedido);
      guardado.autorizar(pedido.canal, renovacao);
    },
    desconectar(canal: string): void {
      canais.buscar(canal);
      if (pendente?.canal === canal) pendente = undefined;
      guardado.desautorizar(canal);
    },
    enviar(id: string, outraCopia: boolean): Video {
      const video = paraEnviar(id);
      if (jaEnviado(video) && !outraCopia) {
        throw new ErroDoYouTube("este vídeo já foi enviado; confirme que quer criar outra cópia");
      }
      const canal = canalDe(video);
      const renovacao = guardado.autorizacao(canal);
      if (!renovacao) throw new AutorizacaoRecusada(canal);
      registrar(id, { estado: "enviando" });
      const envio = transmitir(video, renovacao)
        .catch(avisar)
        .finally(() => andando.delete(envio));
      andando.add(envio);
      return video;
    },
    // Resolve quando não há nada sendo enviado.
    parado: async (): Promise<void> => void (await Promise.all(andando)),
    // Chamado uma vez, quando o sistema sobe.
    retomar(): void {
      for (const video of videos.listar()) {
        if (video.envios?.some((e) => e.estado === "enviando")) {
          registrar(video.id, { estado: "falhou", motivo: REINICIADO_NO_ENVIO });
        }
      }
    },
  };
}
