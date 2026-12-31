import type { Forma } from "./icones.js";
import type { Disposicao, Ilustracao } from "./ilustracao.js";
import { ALTURA, LARGURA, QUADROS_POR_SEGUNDO } from "./formato.js";
import type { Momento, Plano } from "./plano.js";
import { estiloDe, TEMA_PADRAO, TEMAS, type DefinicaoDoTema, type Estilo } from "./temas.js";

const QUADROS_DE_DIGITACAO = 30;
// Surgir e deslizar são mais rápidos que digitar.
const QUADROS_DE_ENTRADA = 15;

// Estilo CSS de quem está entrando; vazio para quem já está no lugar.
export interface Movimento {
  opacity?: number;
  transform?: string;
}

export interface Linha {
  digitado: string;
  // Ocupa o lugar sem aparecer, para o texto não se mexer enquanto é digitado.
  resto: string;
  cursor: boolean;
}

export interface Elemento {
  tamanho: number;
  blocos: Linha[][];
  movimento: Movimento;
}

export interface Traco extends Forma {
  // Quanto do traço já foi desenhado, de 0 a 1.
  desenhado: number;
}

export interface Bloco {
  icone: Traco[];
  ladoDoIcone: number;
  movimentoDoIcone: Movimento;
  disposicao?: Disposicao;
  textos: Elemento[];
}

export interface Cena {
  estilo: Estilo;
  titulo?: Elemento;
  codigo?: Elemento;
  bloco?: Bloco;
  legenda?: Elemento;
  // O arquivo da logo, na tela final.
  logo?: string;
}

export function metadados({ quadros }: Plano) {
  return {
    durationInFrames: quadros,
    fps: QUADROS_POR_SEGUNDO,
    width: LARGURA,
    height: ALTURA,
  };
}

export function cenaNo(plano: Plano, quadro: number): Cena {
  const visual = plano.visual ?? { tema: TEMA_PADRAO };
  const tema: DefinicaoDoTema = TEMAS[visual.tema];
  const atual = <T extends { de: number; ate: number }>(momentos: T[]) =>
    momentos.find((m) => quadro >= m.de && quadro < m.ate);
  const visivel = (momentos: Momento[]) => {
    const momento = atual(momentos);
    return momento && escrever(momento, quadro, tema);
  };
  const ilustracao = atual(plano.ilustracoes);
  return {
    estilo: estiloDe(visual),
    titulo: visivel([plano.titulo]),
    codigo: visivel(plano.codigos),
    bloco: ilustracao && desenhar(ilustracao, quadro, tema),
    legenda: visivel(plano.legendas),
    logo: logoNo(plano, quadro),
  };
}

function logoNo({ logo }: Plano, quadro: number): string | undefined {
  return logo && quadro >= logo.de ? logo.arquivo : undefined;
}

// Fração já feita no quadro: tudo em até 1 s, ou na primeira metade do tempo se
// for mais curto. Antes da hora, nada.
function feito(
  { de, ate }: { de: number; ate: number },
  quadro: number,
  maximo = QUADROS_DE_DIGITACAO,
): number {
  const janela = Math.max(1, Math.min(Math.floor((ate - de) / 2), maximo));
  return Math.max(0, Math.min(quadro - de + 1, janela)) / janela;
}

// Letras já digitadas de um texto que acompanha a fala: a primeira aparece junto
// com o bloco e a última quando ele termina de ser falado.
function noRitmoDaFala(total: number, de: number, ate: number, quadro: number): number {
  const janela = Math.max(1, ate - de);
  const passados = Math.min(quadro - de + 1, janela);
  return 1 + Math.floor(((total - 1) * passados) / janela);
}

function movimento(
  momento: { de: number; ate: number },
  quadro: number,
  { entrada }: DefinicaoDoTema,
): Movimento {
  const parte = feito(momento, quadro, QUADROS_DE_ENTRADA);
  if (entrada === "surgir") return { opacity: parte };
  // Entra pela esquerda.
  if (entrada === "deslizar") return { transform: `translateX(${Math.round((parte - 1) * 100)}%)` };
  return {};
}

// Nos temas que desenham, o ícone se faz um traço depois do outro; nos outros,
// entra inteiro, como o texto.
function desenhar(ilustracao: Ilustracao, quadro: number, tema: DefinicaoDoTema): Bloco {
  const { icone, ladoDoIcone, disposicao, textos } = ilustracao;
  const tracos = (tema.desenhaIcones ? feito(ilustracao, quadro) : 1) * icone.length;
  return {
    icone: icone.map((forma, i) => ({ ...forma, desenhado: Math.max(0, Math.min(tracos - i, 1)) })),
    ladoDoIcone,
    movimentoDoIcone: movimento(ilustracao, quadro, tema),
    disposicao,
    textos: textos.map((texto) => escrever(texto, quadro, tema)),
  };
}

// Digitar e escrever revelam letra a letra (só o Terminal tem cursor); surgir e
// deslizar mostram o texto inteiro, em movimento.
function escrever(momento: Momento, quadro: number, tema: DefinicaoDoTema): Elemento {
  const porLetra = tema.entrada === "digitar" || tema.entrada === "escrever";
  const elemento = digitar(momento, porLetra ? quadro : momento.ate, tema.entrada === "digitar");
  return { ...elemento, movimento: movimento(momento, quadro, tema) };
}

function digitar(momento: Momento, quadro: number, temCursor: boolean): Omit<Elemento, "movimento"> {
  const { tamanho, blocos } = momento;
  const total = [...blocos.flat().join("")].length;
  const { de, digitadoAte } = momento;
  let faltam =
    digitadoAte === undefined
      ? Math.ceil(total * feito(momento, quadro))
      : noRitmoDaFala(total, de, digitadoAte, quadro);
  let comCursor: Linha | undefined;

  const digitados = blocos.map((linhas) =>
    linhas.map((texto) => {
      const letras = [...texto];
      const linha = {
        digitado: letras.slice(0, faltam).join(""),
        resto: letras.slice(faltam).join(""),
        cursor: false,
      };
      // O cursor fica na última linha que já começou a ser digitada.
      if (faltam > 0) comCursor = linha;
      faltam = Math.max(0, faltam - letras.length);
      return linha;
    }),
  );
  if (comCursor) comCursor.cursor = temCursor;
  return { tamanho, blocos: digitados };
}
