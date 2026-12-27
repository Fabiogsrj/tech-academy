import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import type { Roteiros } from "../roteiro/roteiros.js";
import { estatico } from "./estaticos.js";
import { texto, type Resposta } from "./respostas.js";
import { responder } from "./rotas.js";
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
  roteiros: Roteiros,
  pastaScripts: string,
  pedido: IncomingMessage,
): Promise<Resposta> {
  const metodo = pedido.method!;
  if (!pedidoPermitido(metodo, pedido.headers, pedido.socket.localPort!)) {
    return texto("pedido recusado: só são aceitos acessos deste computador", 403);
  }
  const caminho = pedido.url!.split("?")[0]!;
  const arquivo = metodo === "GET" ? estatico(caminho, pastaScripts) : undefined;
  if (arquivo) return arquivo;
  const corpo = await lerCorpo(pedido);
  if (corpo === undefined) return texto("envio grande demais", 413);
  return responder({ roteiros, campos: new URLSearchParams(corpo) }, metodo, caminho);
}

function enviar(saida: ServerResponse, { status, corpo, tipo, destino }: Resposta): void {
  const local = destino ? { location: destino } : {};
  saida.writeHead(status, { ...CABECALHOS, "content-type": tipo, ...local });
  saida.end(corpo);
}

export function criarServidor(roteiros: Roteiros, pastaScripts = PASTA_COMPILADA): Server {
  return createServer((pedido, saida) => {
    atender(roteiros, pastaScripts, pedido)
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
): Promise<Server> {
  const servidor = criarServidor(roteiros);
  await escutar(servidor, porta);
  const { port } = servidor.address() as AddressInfo;
  avisar(`Roteiros em http://${ENDERECO}:${port} (Ctrl+C para sair)`);
  return servidor;
}
