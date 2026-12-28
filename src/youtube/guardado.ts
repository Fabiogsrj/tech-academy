// dados/youtube/: a credencial do aplicativo, colocada pela pessoa em
// cliente.json, e a autorização do canal em autorizacao.json.
import { chmodSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ErroDoYouTube } from "./erros.js";

export interface Cliente {
  id: string;
  segredo: string;
}

export function abrirGuardado(pasta: string) {
  const diretorio = join(pasta, "youtube");
  const arquivoDoCliente = join(diretorio, "cliente.json");
  const arquivoDaAutorizacao = join(diretorio, "autorizacao.json");

  // O erro de JSON do Node cita um trecho do arquivo, que aqui é segredo: a
  // causa é descartada.
  function ler(caminho: string): Record<string, any> | undefined {
    try {
      return JSON.parse(readFileSync(caminho, "utf8"));
    } catch (erro) {
      if ((erro as NodeJS.ErrnoException).code === "ENOENT") return undefined;
      throw new ErroDoYouTube(`não deu para ler ${caminho}`);
    }
  }

  return {
    cliente(): Cliente {
      const arquivo = ler(arquivoDoCliente);
      // O Google usa "installed" no app para computador e "web" no da internet.
      const dados = arquivo?.installed ?? arquivo?.web;
      if (!dados?.client_id || !dados.client_secret) {
        throw new ErroDoYouTube(
          "falta a credencial do aplicativo do Google em dados/youtube/cliente.json",
        );
      }
      return { id: dados.client_id, segredo: dados.client_secret };
    },
    autorizacao: (): string | undefined => ler(arquivoDaAutorizacao)?.renovacao,
    autorizar(renovacao: string): void {
      mkdirSync(diretorio, { recursive: true });
      chmodSync(diretorio, 0o700);
      const temporario = `${arquivoDaAutorizacao}.tmp`;
      rmSync(temporario, { force: true });
      writeFileSync(temporario, JSON.stringify({ versao: 1, renovacao }), { mode: 0o600 });
      renameSync(temporario, arquivoDaAutorizacao);
    },
    desautorizar: () => rmSync(arquivoDaAutorizacao, { force: true }),
  };
}
