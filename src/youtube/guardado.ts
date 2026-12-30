// dados/youtube/: a credencial do aplicativo, colocada pela pessoa em
// cliente.json, e a autorização de cada canal. A do canal "Padrão" continua em
// autorizacao.json, onde já estava antes dos tenants.
import { chmodSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CANAL_PADRAO } from "../roteiro/roteiro.js";
import { ErroDoYouTube } from "./erros.js";

export interface Cliente {
  id: string;
  segredo: string;
}

export function abrirGuardado(pasta: string) {
  const diretorio = join(pasta, "youtube");
  const arquivoDoCliente = join(diretorio, "cliente.json");
  // O id do canal vira nome de arquivo: quem chama já conferiu que ele existe.
  const arquivoDaAutorizacao = (canal: string) =>
    join(diretorio, canal === CANAL_PADRAO ? "autorizacao.json" : `autorizacao-${canal}.json`);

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
    autorizacao: (canal: string): string | undefined =>
      ler(arquivoDaAutorizacao(canal))?.renovacao,
    autorizar(canal: string, renovacao: string): void {
      const arquivo = arquivoDaAutorizacao(canal);
      mkdirSync(diretorio, { recursive: true });
      chmodSync(diretorio, 0o700);
      const temporario = `${arquivo}.tmp`;
      rmSync(temporario, { force: true });
      writeFileSync(temporario, JSON.stringify({ versao: 1, renovacao }), { mode: 0o600 });
      renameSync(temporario, arquivo);
    },
    desautorizar: (canal: string) => rmSync(arquivoDaAutorizacao(canal), { force: true }),
  };
}
