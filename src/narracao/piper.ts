import { execFile } from "node:child_process";
import { promisify } from "node:util";

export type Sintetizar = (modelo: string, texto: string, destino: string) => Promise<void>;

export type Executar = (programa: string, argumentos: string[]) => Promise<unknown>;

// Piper roda como programa separado (licença GPL). O "--" impede que um texto
// começado por "-" seja lido como opção.
export function sintetizadorPiper(executar: Executar = promisify(execFile)): Sintetizar {
  return async (modelo, texto, destino) => {
    await executar("piper", ["-m", modelo, "-f", destino, "--", texto]);
  };
}
