// Escolhe o texto do bloco visual (spec 7, R6): o primeiro que servir entre
// comparação, número, lista e nome próprio.

export type Destaque =
  | { tipo: "lado a lado" | "destaque" | "lista" | "nome"; textos: string[] }
  | undefined;

const PALAVRAS_POR_ITEM = 3;
const ITENS_DE_UMA_LISTA = 3;

const conjunto = (palavras: string) => new Set(palavras.split(" "));

// Palavras que não fazem parte do que se compara, lista ou nomeia.
const IGNORAVEIS = conjunto(
  "a o as os um uma uns umas ao à aos às no na nos nas em por para pra com sem " +
    "e ou mas que se como quando porque pois então depois primeiro também já só " +
    "agora aqui ali antes cada muito mais menos não sim isso isto ele ela eles elas " +
    "você seu sua é são foi ser está estão tem têm há faz use usa usar usando " +
    "prefira prefere escolha compare entre sobre até",
);
// Ligam as partes de um nome ("banco de dados"), mas não começam nem terminam um.
const LIGACOES = conjunto("de do da dos das");

const ESCALAS = conjunto("mil milhão milhões bilhão bilhões");
const POR_EXTENSO = conjunto(
  "um uma dois duas três quatro cinco seis sete oito nove dez onze doze treze " +
    "quatorze catorze quinze dezesseis dezessete dezoito dezenove vinte trinta " +
    "quarenta cinquenta sessenta setenta oitenta noventa cem cento duzentos " +
    "duzentas trezentos trezentas quatrocentos quatrocentas quinhentos quinhentas " +
    "seiscentos seiscentas setecentos setecentas oitocentos oitocentas novecentos " +
    "novecentas meio meia",
);
const ALGARISMOS = /^\d+([.,]\d+)*%?$/;
const COM_MAIUSCULA = /^\p{Lu}[\p{L}\p{N}+#.-]*$/u;

const minuscula = (palavra: string) => palavra.toLowerCase();
const ignoravel = (palavra: string) => IGNORAVEIS.has(minuscula(palavra));
const ligacao = (palavra: string) => LIGACOES.has(minuscula(palavra));

// Tira a pontuação das pontas de cada palavra (mas mantém "C++", "C#" e "50%").
const palavrasDe = (trecho: string) =>
  trecho
    .split(/\s+/)
    .map((p) => p.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}%+#]+$/gu, ""))
    .filter((p) => p !== "");

// Frase → orações (ponto, dois-pontos, travessão, parênteses...) → partes
// (vírgulas) → palavras.
const oracoesDe = (frase: string): string[][][] =>
  frase
    .split(/[;:!?…]|\.(?=\s|$)|\s[-—–(]|\)(?=[\s,.;:!?]|$)|[—–]/)
    .map((oracao) => oracao.split(/,(?=\s|$)/).map(palavrasDe));

// Do começo até a primeira palavra que não faz parte do nome.
function atePalavraSolta(palavras: string[]): string[] {
  const corte = palavras.findIndex(ignoravel);
  return corte < 0 ? palavras : palavras.slice(0, corte);
}

function semPontasSoltas(palavras: string[]): string[] {
  const serve = (p: string) => !ignoravel(p) && !ligacao(p);
  const inicio = palavras.findIndex(serve);
  return inicio < 0 ? [] : palavras.slice(inicio, palavras.findLastIndex(serve) + 1);
}

const cabeNumItem = (palavras: string[]) =>
  palavras.length > 0 && palavras.length <= PALAVRAS_POR_ITEM;

// O conector começa na posição dada; devolve quantas palavras ele ocupa.
function tamanhoDoConector(palavras: string[], posicao: number): number {
  const [primeira, segunda, terceira] = palavras.slice(posicao, posicao + 3).map(minuscula);
  if (primeira === "versus" || primeira === "vs") return 1;
  return primeira === "em" && segunda === "vez" && terceira === "de" ? 3 : 0;
}

function ladosDa(palavras: string[]): string[] | undefined {
  const posicao = palavras.findIndex((_, i) => tamanhoDoConector(palavras, i) > 0);
  if (posicao < 0) return undefined;
  const antes = atePalavraSolta(palavras.slice(0, posicao).reverse()).reverse();
  let depois = palavras.slice(posicao + tamanhoDoConector(palavras, posicao));
  depois = atePalavraSolta(depois.slice(depois.findIndex((p) => !ignoravel(p))));
  const lados = [antes, depois].map(semPontasSoltas);
  return lados.every(cabeNumItem) ? lados.map((lado) => lado.join(" ")) : undefined;
}

function comparacao(oracoes: string[][][]): Destaque {
  for (const parte of oracoes.flat()) {
    const textos = ladosDa(parte);
    if (textos) return { tipo: "lado a lado", textos };
  }
  return undefined;
}

const daQuantidade = (palavra: string) =>
  ALGARISMOS.test(palavra) || ESCALAS.has(minuscula(palavra)) || POR_EXTENSO.has(minuscula(palavra));

// Sequências de palavras de número; o "e" só entra entre duas delas.
function sequenciasNumericas(palavras: string[]): string[][] {
  const sequencias: string[][] = [[]];
  palavras.forEach((palavra, i) => {
    const atual = sequencias.at(-1)!;
    if (daQuantidade(palavra)) atual.push(palavra);
    else if (palavra === "e" && atual.length > 0 && daQuantidade(palavras[i + 1] ?? "")) {
      atual.push(palavra);
    } else sequencias.push([]);
  });
  return sequencias;
}

// Com escala vale a sequência toda ("quinhentos bilhões"); sem ela, só algarismos.
function quantidadeDe(sequencia: string[]): string | undefined {
  if (sequencia.some((p) => ESCALAS.has(minuscula(p)))) return sequencia.join(" ");
  return sequencia.findLast((p) => ALGARISMOS.test(p));
}

function numero(oracoes: string[][][]): Destaque {
  const quantidades = oracoes.flat().flatMap(sequenciasNumericas).map(quantidadeDe);
  const ultima = quantidades.findLast((q) => q !== undefined);
  return ultima === undefined ? undefined : { tipo: "destaque", textos: [ultima] };
}

const separarNoE = (parte: string[]) =>
  parte
    .join(" ")
    .split(/(?:^| )e(?: |$)/i)
    .map(palavrasDe)
    .filter((item) => item.length > 0);

// O tamanho é contado antes de limpar: "já usa o Timsort" não vira item.
const itemDe = (palavras: string[]) =>
  cabeNumItem(palavras) ? semPontasSoltas(palavras).join(" ") : "";

function lista(oracoes: string[][][]): Destaque {
  for (const oracao of oracoes) {
    let itens: string[] = [];
    // O vazio no fim fecha a última sequência.
    for (const item of [...oracao.flatMap(separarNoE).map(itemDe), ""]) {
      if (item !== "") itens.push(item);
      else if (itens.length >= ITENS_DE_UMA_LISTA) return { tipo: "lista", textos: itens };
      else itens = [];
    }
  }
  return undefined;
}

const deNome = (palavra: string) => COM_MAIUSCULA.test(palavra) && !ignoravel(palavra);

// Onde o nome pode começar: quem começa a frase (e as maiúsculas coladas) não conta.
function depoisDoInicio(parte: string[]): string[] {
  if (!deNome(parte[0] ?? "")) return parte;
  const fim = parte.findIndex((p) => !deNome(p));
  return fim < 0 ? [] : parte.slice(fim);
}

function nomeProprio(oracoes: string[][][]): Destaque {
  const [primeira = [], ...outras] = oracoes.flat().filter((parte) => parte.length > 0);
  for (const parte of [depoisDoInicio(primeira), ...outras]) {
    const inicio = parte.findIndex(deNome);
    if (inicio < 0) continue;
    const nome = parte.slice(inicio);
    const fim = nome.findIndex((p) => !deNome(p));
    return { tipo: "nome", textos: [nome.slice(0, fim < 0 ? nome.length : fim).join(" ")] };
  }
  return undefined;
}

export function destaqueDe(frase: string): Destaque {
  const oracoes = oracoesDe(frase.normalize("NFC"));
  return comparacao(oracoes) ?? numero(oracoes) ?? lista(oracoes) ?? nomeProprio(oracoes);
}
