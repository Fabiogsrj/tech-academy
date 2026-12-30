// Só desenha: o que aparece em cada quadro é decidido em cena.ts.
import { createElement, type CSSProperties } from "react";
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { cenaNo, type Bloco, type Elemento, type Linha, type Traco } from "../cena.js";
import {
  ALTURA_DA_LINHA,
  AREAS,
  ESPACO_DO_BLOCO,
  ESPACO_ENTRE_LADOS,
  RECUO_DO_CODIGO,
  type Area,
} from "../layout.js";
import type { Plano } from "../plano.js";

const FUNDO = "#0d1117";
const TEXTO = "#e6edf3";
const VERDE = "#3fb950";
// DejaVu (licença livre) vem instalada na imagem de render.
const FONTE = "'DejaVu Sans Mono', monospace";

export function Video(plano: Plano) {
  const { titulo, codigo, bloco, legenda, logo } = cenaNo(plano, useCurrentFrame());
  return (
    <AbsoluteFill style={{ backgroundColor: FUNDO, color: TEXTO, fontFamily: FONTE }}>
      {titulo && <Caixa area={AREAS.titulo} elemento={titulo} estilo={{ fontWeight: "bold" }} />}
      {codigo && <Caixa area={AREAS.codigo} elemento={codigo} estiloDoConteudo={CAIXA_DE_CODIGO} />}
      {bloco && <BlocoVisual {...bloco} />}
      {legenda && <Caixa area={AREAS.legenda} elemento={legenda} />}
      {logo && <TelaFinal arquivo={logo} />}
      {plano.audios.map(({ arquivo, de }) => (
        <Sequence key={arquivo} from={de}>
          <Audio src={staticFile(arquivo)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}

// "contain": a imagem inteira dentro da área, centrada e sem distorção.
function TelaFinal({ arquivo }: { arquivo: string }) {
  const { x, y, largura, altura } = AREAS.logo;
  return (
    <Img
      src={staticFile(arquivo)}
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: largura,
        height: altura,
        objectFit: "contain",
      }}
    />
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
        <Linhas elemento={elemento} />
      </div>
    </div>
  );
}

function Linhas({ elemento }: { elemento: Elemento }) {
  return elemento.blocos.map((linhas, bloco) => (
    <div key={bloco}>
      {linhas.map((linha, indice) => (
        <LinhaDigitada key={indice} {...linha} />
      ))}
    </div>
  ));
}

function BlocoVisual({ icone, ladoDoIcone, disposicao, textos }: Bloco) {
  const area = AREAS.codigo;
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
        alignItems: "center",
        justifyContent: "center",
        gap: ESPACO_DO_BLOCO,
      }}
    >
      <Icone tracos={icone} lado={ladoDoIcone} />
      <div
        style={{
          display: "flex",
          flexDirection: disposicao === "lado a lado" ? "row" : "column",
          alignItems: "center",
          gap: disposicao === "lado a lado" ? ESPACO_ENTRE_LADOS : 0,
        }}
      >
        {textos.map((texto, indice) => (
          <div
            key={indice}
            style={{
              fontSize: texto.tamanho,
              lineHeight: ALTURA_DA_LINHA,
              ...(disposicao === "destaque" && { color: VERDE, fontWeight: "bold" }),
            }}
          >
            <Linhas elemento={texto} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Icone({ tracos, lado }: { tracos: Traco[]; lado: number }) {
  return (
    <svg
      width={lado}
      height={lado}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ color: VERDE, flexShrink: 0 }}
    >
      {tracos.map(({ forma, atributos, desenhado }, indice) =>
        createElement(forma, {
          ...atributos,
          key: indice,
          // Com o comprimento valendo 1, o tracejado revela a fração desenhada.
          pathLength: 1,
          strokeDasharray: "1 1",
          strokeDashoffset: 1 - desenhado,
          visibility: desenhado > 0 ? "visible" : "hidden",
        }),
      )}
    </svg>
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
