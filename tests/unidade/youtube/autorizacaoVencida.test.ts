import { describe, expect, it } from "vitest";
import { AutorizacaoRecusada } from "../../../src/youtube/erros.js";
import { criarGoogle } from "../../../src/youtube/google.js";

const cliente = { id: "id", segredo: "segredo" };

const googleQueResponde = (corpo: object) =>
  criarGoogle(async () => new Response(JSON.stringify(corpo), { status: 400 }));

describe("Autorização recusada pelo Google", () => {
  it("pede para conectar de novo com invalid_grant, seja qual for a descrição", async () => {
    const google = googleQueResponde({ error: "invalid_grant", error_description: "Bad Request" });
    await expect(google.acesso(cliente, "r")).rejects.toThrow(AutorizacaoRecusada);
  });

  it("mostra o motivo nos outros erros, sem desconectar", async () => {
    const google = googleQueResponde({ error: "invalid_client", error_description: "Bad Request" });
    await expect(google.acesso(cliente, "r")).rejects.toThrow("Bad Request");
  });
});
