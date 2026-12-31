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
import { FONTE_DE_CODIGO, type Estilo } from "../temas.js";

export function Video(plano: Plano) {
  const { estilo, titulo, codigo, bloco, legenda, logo } = cenaNo(plano, useCurrentFrame());
  const { fundo, texto, destaque, fonte, recorte } = estilo;
  const comum = { destaque, recorte };
  return (
    <AbsoluteFill style={{ backgroundColor: fundo, color: texto, fontFamily: fonte }}>
      {titulo && (
        <Caixa {...comum} area={AREAS.titulo} elemento={titulo} estilo={{ fontWeight: "bold" }} />
      )}
      {codigo && (
        <Caixa
          {...comum}
          area={AREAS.codigo}
          elemento={codigo}
          estiloDoConteudo={caixaDeCodigo(estilo)}
        />
      )}
      {bloco && <BlocoVisual {...bloco} {...comum} />}
      {legenda && <Caixa {...comum} area={AREAS.legenda} elemento={legenda} />}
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

const caixaDeCodigo = ({ destaque, caixa }: Estilo): CSSProperties => ({
  padding: RECUO_DO_CODIGO,
  color: destaque,
  backgroundColor: caixa,
  boxShadow: `inset 0 0 0 2px ${destaque}`,
  borderRadius: 16,
  fontFamily: FONTE_DE_CODIGO,
});

// O que todo elemento precisa saber do tema.
type DoTema = Pick<Estilo, "destaque" | "recorte">;

interface PropsDaCaixa extends DoTema {
  area: Area;
  elemento: Elemento;
  estilo?: CSSProperties;
  estiloDoConteudo?: CSSProperties;
}

function Caixa({ area, elemento, estilo, estiloDoConteudo, destaque, recorte }: PropsDaCaixa) {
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
        overflow: recorte,
        ...estilo,
      }}
    >
      <div style={{ ...estiloDoConteudo, ...elemento.movimento }}>
        <Linhas elemento={elemento} destaque={destaque} />
      </div>
    </div>
  );
}

function Linhas({ elemento, destaque }: { elemento: Elemento; destaque: string }) {
  return elemento.blocos.map((linhas, bloco) => (
    <div key={bloco}>
      {linhas.map((linha, indice) => (
        <LinhaDigitada key={indice} {...linha} destaque={destaque} />
      ))}
    </div>
  ));
}

function BlocoVisual(props: Bloco & DoTema) {
  const { icone, ladoDoIcone, movimentoDoIcone, disposicao, textos, destaque, recorte } = props;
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
        overflow: recorte,
      }}
    >
      <Icone
        tracos={icone}
        lado={ladoDoIcone}
        estilo={{ color: destaque, ...movimentoDoIcone }}
      />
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
              ...(disposicao === "destaque" && { color: destaque, fontWeight: "bold" }),
              ...texto.movimento,
            }}
          >
            <Linhas elemento={texto} destaque={destaque} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Icone({ tracos, lado, estilo }: { tracos: Traco[]; lado: number; estilo: CSSProperties }) {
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
      style={{ flexShrink: 0, ...estilo }}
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

function LinhaDigitada({ digitado, resto, cursor, destaque }: Linha & { destaque: string }) {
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
              backgroundColor: destaque,
            }}
          />
        )}
        <span style={{ visibility: "hidden" }}>{resto}</span>
      </span>
    </div>
  );
}
