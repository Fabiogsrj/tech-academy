import { readdirSync } from "node:fs";

// Uma voz está instalada quando tem o modelo e a configuração dele.
export function listarVozes(pasta: string): string[] {
  let arquivos: string[];
  try {
    arquivos = readdirSync(pasta);
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw erro;
  }
  return arquivos
    .filter((nome) => nome.endsWith(".onnx") && arquivos.includes(`${nome}.json`))
    .map((nome) => nome.slice(0, -".onnx".length))
    .sort();
}
