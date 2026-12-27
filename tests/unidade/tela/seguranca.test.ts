import { describe, expect, it } from "vitest";
import { pedidoPermitido } from "../../../src/tela/seguranca.js";

describe("pedidoPermitido", () => {
  it.each(["127.0.0.1:3000", "localhost:3000"])("aceita %s", (host) => {
    expect(pedidoPermitido("GET", { host }, 3000)).toBe(true);
    expect(pedidoPermitido("POST", { host, origin: `http://${host}` }, 3000)).toBe(true);
  });

  it.each([undefined, "exemplo.com:3000", "localhost:4000", "localhost"])(
    "recusa o host %s até para leitura",
    (host) => {
      expect(pedidoPermitido("GET", { host }, 3000)).toBe(false);
    },
  );

  it.each([
    undefined,
    "null",
    "https://localhost:3000",
    "http://localhost:4000",
    "http://127.0.0.1:3000",
  ])("recusa um envio com origem %s", (origin) => {
    expect(pedidoPermitido("POST", { host: "localhost:3000", origin }, 3000)).toBe(false);
  });
});
