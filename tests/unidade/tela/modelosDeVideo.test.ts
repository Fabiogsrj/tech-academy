import { describe, expect, it } from "vitest";
import { listaDeVideos, nomeDoArquivo, versaoDoVideo } from "../../../src/tela/modelosDeVideo.js";
import type { EstadoDoVideo, Video } from "../../../src/video/videos.js";

const video = (estado: EstadoDoVideo, roteiro = "r1"): Video => ({
  id: "abc",
  roteiro,
  voz: "voz-a",
  pedidoEm: new Date(2026, 11, 27, 14, 5, 9).toISOString(),
  estado,
});

describe("modelos das páginas de vídeo", () => {
  it.each([
    ["na fila", false, false, false],
    ["gerando", false, false, false],
    ["pronto", true, false, true],
    ["falhou", false, true, true],
  ] as const)("%s: o que a pessoa pode fazer", (estado, pronto, falhou, apagavel) => {
    expect(versaoDoVideo(video(estado), "T")).toMatchObject({ estado, pronto, falhou, apagavel });
  });

  it("mostra data com hora, voz, título e motivo", () => {
    expect(versaoDoVideo({ ...video("falhou"), motivo: "quebrou" }, "Título")).toMatchObject({
      id: "abc",
      roteiro: "r1",
      titulo: "Título",
      voz: "voz-a",
      data: "27/12/2026, 14:05:09",
      motivo: "quebrou",
    });
  });

  it.each([
    ["na fila", 5],
    ["gerando", 5],
    ["pronto", undefined],
    ["falhou", undefined],
  ] as const)("com um vídeo %s, atualiza em %s", (estado, segundos) => {
    expect(listaDeVideos([video("pronto"), video(estado)], []).atualizarEm).toBe(segundos);
  });

  it("usa o título do roteiro, ou o id se ele sumiu", () => {
    const roteiro = { id: "r1", titulo: "Meu", texto: "Um.", estado: "aprovado" as const };
    const { versoes } = listaDeVideos([video("pronto"), video("pronto", "r2")], [roteiro]);
    expect(versoes.map((v) => v.titulo)).toEqual(["Meu", "r2"]);
  });

  it.each([
    ["É Lançamento: Node 24!", "e-lancamento-node-24-12345678.mp4"],
    ['"aspas"\r\n', "aspas-12345678.mp4"],
    ["🎉", "video-12345678.mp4"],
  ])("nome do arquivo de %j", (titulo, nome) => {
    expect(nomeDoArquivo(titulo, "12345678-9abc")).toBe(nome);
  });
});
