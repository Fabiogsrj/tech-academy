// Google e YouTube de mentira: responde no lugar do fetch, sem rede.
export interface Chamada {
  url: string;
  metodo: string;
  cabecalhos: Record<string, string>;
  corpo: string;
}

export function googleDeMentira() {
  const chamadas: Chamada[] = [];
  const opcoes = {
    escopo: "https://www.googleapis.com/auth/youtube.upload",
    // Quando true, o Google não aceita mais a autorização guardada.
    autorizacaoRecusada: false,
    // Motivo com que o YouTube recusa o envio.
    recusa: undefined as string | undefined,
    // Quando definido, o envio espera ser resolvido.
    segurar: undefined as Promise<void> | undefined,
  };
  let enviados = 0;

  const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status });

  function token(campos: URLSearchParams): Response {
    if (campos.get("grant_type") === "authorization_code") {
      return json({ access_token: "acesso", refresh_token: "segredo-renovar", scope: opcoes.escopo });
    }
    if (opcoes.autorizacaoRecusada) return json({ error: "invalid_grant" }, 400);
    return json({ access_token: "segredo-acesso" });
  }

  async function responder({ url, metodo, corpo }: Chamada): Promise<Response> {
    if (url === "https://oauth2.googleapis.com/token") return token(new URLSearchParams(corpo));
    if (metodo === "POST") {
      if (opcoes.recusa) return json({ error: { message: opcoes.recusa } }, 403);
      return new Response("", { headers: { location: "https://envio.invalido/sessao" } });
    }
    await opcoes.segurar;
    return json({ id: `yt-${++enviados}` }, 201);
  }

  const buscar = (async (entrada: string | URL, init: RequestInit = {}) => {
    const chamada = {
      url: String(entrada),
      metodo: init.method ?? "GET",
      cabecalhos: { ...(init.headers as Record<string, string>) },
      corpo: Buffer.isBuffer(init.body) ? init.body.toString() : String(init.body ?? ""),
    };
    chamadas.push(chamada);
    return responder(chamada);
  }) as typeof fetch;

  // Os dados pedidos em cada envio iniciado.
  const pedidos = () =>
    chamadas
      .filter((c) => c.url.includes("/upload/youtube/"))
      .map((c) => JSON.parse(c.corpo));

  return { buscar, chamadas, opcoes, pedidos };
}
