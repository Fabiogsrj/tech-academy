import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { abrirCanais, type Canais } from "../canal/canais.js";
import type { Roteiros } from "../roteiro/roteiros.js";
import { criarEstudio, type Estudio } from "../video/estudio.js";
import { gerador } from "../video/gerar.js";
import { criarYouTube, type YouTube } from "../youtube/youtube.js";
import { estatico } from "./estaticos.js";
import { texto, type Resposta } from "./respostas.js";
import { responder } from "./rotas.js";
import { responderYouTube } from "./rotasDoYouTube.js";
import { CABECALHOS, pedidoPermitido } from "./seguranca.js";

// Só a interface local: outros computadores da rede não conseguem conectar.
const ENDERECO = "127.0.0.1";
export const LIMITE_CORPO = 1_000_000;

// O JavaScript do navegador sai da compilação, ao lado deste arquivo.
const PASTA_COMPILADA = fileURLToPath(new URL("..", import.meta.url));

async function lerCorpo(pedido: IncomingMessage): Promise<string | undefined> {
  const partes: Buffer[] = [];
  let tamanho = 0;
  // Lê até o fim mesmo quando passa do limite, para a resposta chegar.
  for await (const parte of pedido) {
    tamanho += (parte as Buffer).length;
    if (tamanho <= LIMITE_CORPO) partes.push(parte as Buffer);
  }
  return tamanho > LIMITE_CORPO ? undefined : Buffer.concat(partes).toString("utf8");
}

async function atender(
  { roteiros, canais, estudio, youtube }: Sistema,
  pastaScripts: string,
  pedido: IncomingMessage,
): Promise<Resposta> {
  const metodo = pedido.method!;
  if (!pedidoPermitido(metodo, pedido.headers, pedido.socket.localPort!)) {
    return texto("pedido recusado: só são aceitos acessos deste computador", 403);
  }
  const [caminho = "", ...resto] = pedido.url!.split("?");
  const consulta = new URLSearchParams(resto.join("?"));
  const arquivo = metodo === "GET" ? estatico(caminho, pastaScripts) : undefined;
  if (arquivo) return arquivo;
  const corpo = await lerCorpo(pedido);
  if (corpo === undefined) return texto("envio grande demais", 413);
  const campos = new URLSearchParams(corpo);
  const { range } = pedido.headers;
  const origem = `http://127.0.0.1:${pedido.socket.localPort}`;
  const doYouTube = responderYouTube(
    { youtube, campos, consulta, origem },
    metodo,
    caminho,
  );
  if (doYouTube) return doYouTube;
  const tela = { roteiros, canais, estudio, campos, consulta, intervalo: range };
  return responder(tela, metodo, caminho);
}

function enviar(saida: ServerResponse, resposta: Resposta): void {
  const { status, corpo, tipo, destino, cabecalhos } = resposta;
  const local = destino ? { location: destino } : {};
  saida.writeHead(status, { ...CABECALHOS, "content-type": tipo, ...local, ...cabecalhos });
  saida.end(corpo);
}

interface Sistema {
  roteiros: Roteiros;
  canais: Canais;
  estudio: Estudio;
  youtube: YouTube;
}

const estudioPadrao = (roteiros: Roteiros) => criarEstudio({ roteiros, gerar: gerador() });

export function criarServidor(
  roteiros: Roteiros,
  pastaScripts = PASTA_COMPILADA,
  estudio = estudioPadrao(roteiros),
  youtube = criarYouTube({ estudio }),
): Server {
  // Na mesma pasta dos vídeos e da autorização do YouTube.
  const canais = abrirCanais(estudio.pasta);
  return createServer((pedido, saida) => {
    atender({ roteiros, canais, estudio, youtube }, pastaScripts, pedido)
      .catch((erro: unknown) => {
        console.error(erro);
        return texto("erro interno; veja o terminal", 500);
      })
      .then((resposta) => enviar(saida, resposta));
  });
}

export function escutar(servidor: Server, porta: number): Promise<void> {
  return new Promise((resolver, rejeitar) => {
    servidor.once("error", rejeitar);
    servidor.listen(porta, ENDERECO, () => resolver());
  });
}

export async function iniciar(
  roteiros: Roteiros,
  porta: number,
  avisar: (mensagem: string) => void,
  // Sem padrão: retomar a fila altera dados/, e quem chama diz quais.
  estudio: Estudio,
  youtube = criarYouTube({ estudio }),
): Promise<Server> {
  const servidor = criarServidor(roteiros, PASTA_COMPILADA, estudio, youtube);
  await escutar(servidor, porta);
  // Só depois de ocupar a porta: uma segunda cópia do sistema, na mesma porta,
  // não pode marcar como falho o vídeo que a primeira está gerando.
  estudio.retomar();
  youtube.retomar();
  const { port } = servidor.address() as AddressInfo;
  avisar(`Roteiros em http://${ENDERECO}:${port} (Ctrl+C para sair)`);
  return servidor;
}
