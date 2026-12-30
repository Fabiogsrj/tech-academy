// O que o cartão de cada roteiro mostra e quais ações ele oferece.
import type { Estado } from "../roteiro/roteiro.js";
import type { Video } from "../video/videos.js";
import { jaEnviado } from "../youtube/youtube.js";
import { contagem } from "./contagem.js";
import type { RoteiroListado } from "./modelos.js";

interface Link {
  rotulo: string;
  destino: string;
}

// O arquivado não tem botão principal: a spec só define o de rascunho e o de aprovado.
function links(id: string, estado: Estado): { principal?: Link; outros: Link[] } {
  const revisar = { rotulo: "Revisar", destino: `/roteiros/${id}/revisao` };
  const videos = { rotulo: "Vídeos", destino: `/roteiros/${id}/videos` };
  if (estado === "rascunho") return { principal: revisar, outros: [videos] };
  if (estado === "arquivado") return { outros: [videos] };
  // Só abre a página de vídeos, onde se escolhe a voz: nada é gerado aqui.
  return { principal: { ...videos, rotulo: "Gerar vídeo" }, outros: [revisar, videos] };
}

// O que muda o roteiro é um envio de formulário, não um link.
function mudanca(id: string, estado: Estado): Link {
  return estado === "arquivado"
    ? { rotulo: "Desarquivar", destino: `/roteiros/${id}/desarquivar` }
    : { rotulo: "Arquivar", destino: `/roteiros/${id}/arquivar` };
}

export function cartaoDoRoteiro(roteiro: RoteiroListado, videos: Video[]) {
  const { id, titulo, texto, rotulo, estado } = roteiro;
  const dele = videos.filter((v) => v.roteiro === id);
  return {
    id,
    titulo,
    canal: rotulo,
    estado,
    // O arquivado não abre o editor.
    editar: estado === "arquivado" ? undefined : `/roteiros/${id}`,
    contagem: contagem(texto),
    videos: `${dele.length} ${dele.length === 1 ? "vídeo" : "vídeos"}`,
    // Conta vídeos, não cópias: reenviar o mesmo não soma.
    enviados: `${dele.filter(jaEnviado).length} no YouTube`,
    ...links(id, estado),
    mudanca: mudanca(id, estado),
  };
}

export type Cartao = ReturnType<typeof cartaoDoRoteiro>;
