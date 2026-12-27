// Roda no navegador: atualiza o contador enquanto a pessoa digita.
import { contagem } from "../contagem.js";

interface Campo {
  value: string;
  addEventListener(evento: "input", ouvir: () => void): void;
}

interface Saida {
  textContent: string | null;
  className: string;
}

export function ligarContador(pagina: { getElementById(id: string): unknown }): void {
  const campo = pagina.getElementById("texto") as Campo | null;
  const saida = pagina.getElementById("contador") as Saida | null;
  if (!campo || !saida) return;
  const atualizar = () => {
    const { rotulo, classe } = contagem(campo.value);
    saida.textContent = rotulo;
    saida.className = classe;
  };
  campo.addEventListener("input", atualizar);
  // O navegador pode restaurar o que foi digitado ao voltar para a página.
  atualizar();
}

if (typeof document !== "undefined") ligarContador(document);
