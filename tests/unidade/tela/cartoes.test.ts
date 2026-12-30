import { describe, expect, it } from "vitest";
import { cartaoDoRoteiro } from "../../../src/tela/cartoes.js";
import type { Envio, Video } from "../../../src/video/videos.js";

const roteiro = { id: "r1", titulo: "T", texto: "Um. Dois.", rotulo: "A / B" };
const cartao = (estado: "rascunho" | "aprovado" | "arquivado", videos: Video[] = []) =>
  cartaoDoRoteiro({ ...roteiro, estado }, videos);
const video = (id: string, envios?: Envio["estado"][], dono = "r1"): Video => ({
  id,
  roteiro: dono,
  voz: "v",
  pedidoEm: "2026-12-30T00:00:00Z",
  estado: "pronto",
  envios: envios?.map((estado) => ({ estado })),
});
const revisar = { rotulo: "Revisar", destino: "/roteiros/r1/revisao" };
const videos = { rotulo: "Vídeos", destino: "/roteiros/r1/videos" };

describe("cartão do roteiro", () => {
  it("mostra título, canal, estado e a contagem do formulário", () => {
    expect(cartao("rascunho")).toMatchObject({
      id: "r1",
      titulo: "T",
      canal: "A / B",
      estado: "rascunho",
      contagem: { rotulo: "2 palavras · duração estimada: 1 s", classe: "contador" },
    });
  });

  it("rascunho: revisar em destaque", () => {
    expect(cartao("rascunho")).toMatchObject({
      editar: "/roteiros/r1",
      principal: revisar,
      outros: [videos],
      mudanca: { rotulo: "Arquivar", destino: "/roteiros/r1/arquivar" },
    });
  });

  it("aprovado: gerar vídeo em destaque, sem perder o revisar", () => {
    expect(cartao("aprovado")).toMatchObject({
      editar: "/roteiros/r1",
      principal: { rotulo: "Gerar vídeo", destino: "/roteiros/r1/videos" },
      outros: [revisar, videos],
      mudanca: { rotulo: "Arquivar", destino: "/roteiros/r1/arquivar" },
    });
  });

  it("arquivado: sem destaque nem editor", () => {
    const arquivado = cartao("arquivado");
    expect(arquivado.principal).toBeUndefined();
    expect(arquivado.editar).toBeUndefined();
    expect(arquivado.outros).toEqual([videos]);
    expect(arquivado.mudanca).toEqual({
      rotulo: "Desarquivar",
      destino: "/roteiros/r1/desarquivar",
    });
  });

  it.each([
    [[], "0 vídeos", "0 no YouTube"],
    [[video("a")], "1 vídeo", "0 no YouTube"],
    [[video("a", ["falhou"]), video("b", ["enviando"])], "2 vídeos", "0 no YouTube"],
    [[video("a", ["enviado", "enviado"]), video("b")], "2 vídeos", "1 no YouTube"],
    [[video("a", ["enviado"], "r2")], "0 vídeos", "0 no YouTube"],
  ])("conta os vídeos dele e os enviados %#", (lista, total, enviados) => {
    expect(cartao("aprovado", lista)).toMatchObject({ videos: total, enviados });
  });
});
