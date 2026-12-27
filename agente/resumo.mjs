// Transforma o stream-json do `claude -p` em linhas legíveis, ao vivo.
// O stream completo fica em /fabrica-saida/agente.jsonl. Protegido por CODEOWNERS.
import { createInterface } from "node:readline";

const LIMITE = 160;

const umaLinha = (texto) => {
  const limpo = String(texto ?? "").replace(/\s+/g, " ").trim();
  return limpo.length > LIMITE ? `${limpo.slice(0, LIMITE)}…` : limpo;
};

const inicio = Date.now();
// Tempo decorrido (mm:ss): o relógio do container está em UTC.
const decorrido = () => {
  const s = Math.floor((Date.now() - inicio) / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
const mostrar = (texto) => console.log(`[${decorrido()}] ${texto}`);

const textoDoResultado = (conteudo) =>
  Array.isArray(conteudo) ? conteudo.map((p) => p.text ?? "").join(" ") : conteudo;

function descreverAcao({ name, input = {} }) {
  const alvo =
    input.command ?? input.file_path ?? input.pattern ?? input.description ?? "";
  return `→ ${name} ${umaLinha(alvo)}`;
}

function tratar(evento) {
  const blocos = evento.message?.content;
  if (evento.type === "system" && evento.subtype === "init") {
    mostrar(`agente iniciado (modelo ${evento.model})`);
  } else if (evento.type === "assistant" && Array.isArray(blocos)) {
    for (const b of blocos) {
      if (b.type === "text" && b.text.trim()) mostrar(umaLinha(b.text));
      if (b.type === "tool_use") mostrar(descreverAcao(b));
    }
  } else if (evento.type === "user" && Array.isArray(blocos)) {
    for (const b of blocos) {
      if (b.type === "tool_result" && b.is_error) {
        mostrar(`  falhou: ${umaLinha(textoDoResultado(b.content))}`);
      }
    }
  } else if (evento.type === "result") {
    const estado = evento.is_error ? "com ERRO" : "ok";
    const segundos = Math.round((evento.duration_ms ?? 0) / 1000);
    mostrar(`fim ${estado} (${evento.num_turns} turnos, ${segundos}s)`);
    if (evento.result) console.log(evento.result);
  }
}

for await (const linha of createInterface({ input: process.stdin })) {
  let evento;
  try {
    evento = JSON.parse(linha);
  } catch {
    console.log(linha); // mensagem que não é JSON: repassa como veio
    continue;
  }
  tratar(evento);
}
