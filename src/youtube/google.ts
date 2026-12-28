// As chamadas ao Google: autorizar o canal e enviar o vídeo.
import { createHash } from "node:crypto";
import { AutorizacaoRecusada, ErroDoYouTube } from "./erros.js";
import type { Cliente } from "./guardado.js";

export const ESCOPO = "https://www.googleapis.com/auth/youtube.upload";
const PAGINA_DE_AUTORIZACAO = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = "https://oauth2.googleapis.com/token";
const ENVIO =
  "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status";

export interface PedidoDeAutorizacao {
  retorno: string;
  estado: string;
  verificador: string;
}

export function urlDeAutorizacao(cliente: Cliente, pedido: PedidoDeAutorizacao): string {
  const desafio = createHash("sha256").update(pedido.verificador).digest("base64url");
  const campos = new URLSearchParams({
    client_id: cliente.id,
    redirect_uri: pedido.retorno,
    response_type: "code",
    scope: ESCOPO,
    state: pedido.estado,
    code_challenge: desafio,
    code_challenge_method: "S256",
    // Sem os dois, o Google não devolve a autorização que dura além de uma hora.
    access_type: "offline",
    prompt: "consent",
  });
  return `${PAGINA_DE_AUTORIZACAO}?${campos}`;
}

async function motivoDe(resposta: Response): Promise<string> {
  const corpo: any = await resposta.json().catch(() => undefined);
  const motivo = corpo?.error?.message ?? corpo?.error_description ?? corpo?.error;
  return motivo ?? `erro ${resposta.status}`;
}

export function criarGoogle(buscar: typeof fetch) {
  async function chamar(url: string, pedido: RequestInit): Promise<Response> {
    try {
      return await buscar(url, pedido);
    } catch {
      throw new ErroDoYouTube("não deu para falar com o Google; confira a internet");
    }
  }

  async function conferir(resposta: Response): Promise<Response> {
    if (resposta.status === 401) throw new AutorizacaoRecusada();
    if (!resposta.ok) throw new ErroDoYouTube(await motivoDe(resposta));
    return resposta;
  }

  const pedirToken = (cliente: Cliente, campos: Record<string, string>) =>
    chamar(TOKEN, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: cliente.id,
        client_secret: cliente.segredo,
        ...campos,
      }).toString(),
    });

  return {
    // Devolve a autorização que se guarda.
    async autorizar(cliente: Cliente, codigo: string, pedido: PedidoDeAutorizacao) {
      const resposta = await pedirToken(cliente, {
        grant_type: "authorization_code",
        code: codigo,
        code_verifier: pedido.verificador,
        redirect_uri: pedido.retorno,
      });
      if (!resposta.ok) throw new ErroDoYouTube(await motivoDe(resposta));
      const { refresh_token, scope }: any = await resposta.json();
      // Na página do Google dá para desmarcar a permissão e mesmo assim voltar.
      if (!refresh_token || !String(scope).split(" ").includes(ESCOPO)) {
        throw new ErroDoYouTube("o Google não deu a permissão de enviar vídeos");
      }
      return refresh_token as string;
    },

    // Troca a autorização guardada por um acesso que vale por pouco tempo.
    async acesso(cliente: Cliente, renovacao: string): Promise<string> {
      const resposta = await pedirToken(cliente, {
        grant_type: "refresh_token",
        refresh_token: renovacao,
      });
      if (resposta.ok) return ((await resposta.json()) as any).access_token;
      // O código vem em "error"; a descrição às vezes é só "Bad Request".
      const corpo: any = await resposta.clone().json().catch(() => undefined);
      if (corpo?.error === "invalid_grant") throw new AutorizacaoRecusada();
      const motivo = await motivoDe(resposta);
      if (motivo.includes("invalid_grant") || /expired|revoked/i.test(motivo)) {
        throw new AutorizacaoRecusada();
      }
      throw new ErroDoYouTube(motivo);
    },

    // Envia como privado e devolve o id do vídeo no YouTube.
    async enviar(
      acesso: string,
      dados: { titulo: string; descricao: string },
      mp4: Buffer,
    ): Promise<string> {
      const autorizado = { authorization: `Bearer ${acesso}` };
      const tipo = "video/mp4";
      const sessao = await conferir(
        await chamar(ENVIO, {
          method: "POST",
          headers: {
            ...autorizado,
            "content-type": "application/json; charset=UTF-8",
            "x-upload-content-type": tipo,
            "x-upload-content-length": String(mp4.length),
          },
          body: JSON.stringify({
            snippet: { title: dados.titulo, description: dados.descricao },
            status: {
              privacyStatus: "private",
              selfDeclaredMadeForKids: false,
              containsSyntheticMedia: false,
            },
          }),
        }),
      );
      const destino = sessao.headers.get("location");
      if (!destino) throw new ErroDoYouTube("o YouTube não abriu o envio");
      try {
        const resposta = await conferir(
          await chamar(destino, {
            method: "PUT",
            headers: { ...autorizado, "content-type": tipo },
            body: new Uint8Array(mp4),
          }),
        );
        const { id }: any = await resposta.json();
        if (!id) throw new ErroDoYouTube("o YouTube não devolveu o vídeo");
        return id;
      } catch (erro) {
        // Os bytes já saíram: o vídeo pode ter chegado mesmo com erro.
        if (erro instanceof AutorizacaoRecusada) throw erro;
        const motivo = (erro as Error).message;
        throw new ErroDoYouTube(`${motivo}; confira o canal antes de tentar de novo`);
      }
    },
  };
}
