// A logo de cada canal é o próprio arquivo dados/logos/<canal>.png ou .jpg: não
// há cadastro à parte para ficar em desacordo com o disco.
import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ErroDeCanal } from "./canais.js";

export const LIMITE_LOGO = 2_000_000;

// O formato se reconhece pelo começo do conteúdo; o nome do arquivo não vale.
const FORMATOS = [
  { extensao: "png", assinatura: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
  { extensao: "jpg", assinatura: Buffer.from([0xff, 0xd8, 0xff]) },
];

export const LOGO_GRANDE = "a logo passa de 2 MB";

function extensaoDe(conteudo: Buffer): string {
  if (conteudo.length === 0) throw new ErroDeCanal("escolha o arquivo da logo");
  if (conteudo.length > LIMITE_LOGO) throw new ErroDeCanal(LOGO_GRANDE);
  const formato = FORMATOS.find(({ assinatura }) =>
    conteudo.subarray(0, assinatura.length).equals(assinatura),
  );
  if (!formato) throw new ErroDeCanal("a logo tem de ser um arquivo PNG ou JPG");
  return formato.extensao;
}

export type Logos = ReturnType<typeof abrirLogos>;

// Quem chama garante que o canal existe: o id vira nome de arquivo.
export function abrirLogos(pasta = "dados") {
  const logos = join(pasta, "logos");
  const arquivo = (canal: string, extensao: string) => join(logos, `${canal}.${extensao}`);
  const de = (canal: string): string | undefined =>
    FORMATOS.map((f) => arquivo(canal, f.extensao)).find((caminho) => existsSync(caminho));
  const apagar = (canal: string, menos?: string) => {
    for (const { extensao } of FORMATOS) {
      if (extensao !== menos) rmSync(arquivo(canal, extensao), { force: true });
    }
  };

  return {
    de,
    remover: (canal: string) => apagar(canal),
    // Grava num temporário e renomeia: uma queda no meio não deixa logo pela metade.
    guardar(canal: string, conteudo: Buffer): void {
      const extensao = extensaoDe(conteudo);
      mkdirSync(logos, { recursive: true });
      const temporario = join(logos, `${canal}.tmp`);
      writeFileSync(temporario, conteudo);
      renameSync(temporario, arquivo(canal, extensao));
      apagar(canal, extensao);
    },
  };
}
