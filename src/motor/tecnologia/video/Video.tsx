// Só desenha: o que aparece em cada quadro é decidido em cena.ts.
import type { CSSProperties } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { cenaNo, type Elemento, type Linha } from "../cena.js";
import { ALTURA_DA_LINHA, AREAS, RECUO_DO_CODIGO, type Area } from "../layout.js";
import type { Plano } from "../plano.js";

const FUNDO = "#0d1117";
const TEXTO = "#e6edf3";
const VERDE = "#3fb950";
// DejaVu (licença livre) vem instalada na imagem de render.
const FONTE = "'DejaVu Sans Mono', monospace";

export function Video(plano: Plano) {
  const { titulo, codigo, legenda } = cenaNo(plano, useCurrentFrame());
  return (
    <AbsoluteFill style={{ backgroundColor: FUNDO, color: TEXTO, fontFamily: FONTE }}>
      {titulo && <Caixa area={AREAS.titulo} elemento={titulo} estilo={{ fontWeight: "bold" }} />}
      {codigo && <Caixa area={AREAS.codigo} elemento={codigo} estiloDoConteudo={CAIXA_DE_CODIGO} />}
      {legenda && <Caixa area={AREAS.legenda} elemento={legenda} />}
      {plano.audios.map(({ arquivo, de }) => (
        <Sequence key={arquivo} from={de}>
          <Audio src={staticFile(arquivo)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}

const CAIXA_DE_CODIGO: CSSProperties = {
  padding: RECUO_DO_CODIGO,
  color: VERDE,
  backgroundColor: "#161b22",
  boxShadow: `inset 0 0 0 2px ${VERDE}`,
  borderRadius: 16,
};

interface PropsDaCaixa {
  area: Area;
  elemento: Elemento;
  estilo?: CSSProperties;
  estiloDoConteudo?: CSSProperties;
}

function Caixa({ area, elemento, estilo, estiloDoConteudo }: PropsDaCaixa) {
  return (
    <div
      style={{
        position: "absolute",
        left: area.x,
        top: area.y,
        width: area.largura,
        height: area.altura,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        fontSize: elemento.tamanho,
        lineHeight: ALTURA_DA_LINHA,
        ...estilo,
      }}
    >
      <div style={estiloDoConteudo}>
        {elemento.blocos.map((linhas, bloco) => (
          <div key={bloco}>
            {linhas.map((linha, indice) => (
              <LinhaDigitada key={indice} {...linha} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function LinhaDigitada({ digitado, resto, cursor }: Linha) {
  return (
    <div style={{ whiteSpace: "pre", position: "relative" }}>
      <span>{digitado}</span>
      <span style={{ position: "relative" }}>
        {cursor && (
          <span
            style={{
              position: "absolute",
              left: 0,
              top: "0.1em",
              width: "0.5em",
              height: "1em",
              backgroundColor: VERDE,
            }}
          />
        )}
        <span style={{ visibility: "hidden" }}>{resto}</span>
      </span>
    </div>
  );
}
