import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { abrirCanais } from "../canal/canais.js";
import { gravarRoteiros, lerRoteiros } from "./arquivo.js";
import {
  aprovarRoteiro,
  CANAL_PADRAO,
  arquivarRoteiro,
  desarquivarRoteiro,
  editarRoteiro,
  ErroDeRoteiro,
  novoRoteiro,
  type DadosRoteiro,
  type Roteiro,
} from "./roteiro.js";

export type Roteiros = ReturnType<typeof abrirRoteiros>;

// Lê do disco a cada operação: o que está gravado é a única fonte da verdade.
export function abrirRoteiros(pasta = "dados") {
  const caminho = join(pasta, "roteiros.json");
  const listar = () => lerRoteiros(caminho);
  const canais = abrirCanais(pasta);

  // O canal escolhido tem de existir; o vazio é recusado pela regra do roteiro.
  function conferirCanal({ canal }: DadosRoteiro): void {
    if (canal) canais.buscar(canal);
  }

  function buscar(id: string): Roteiro {
    const roteiro = listar().find((r) => r.id === id);
    if (!roteiro) throw new ErroDeRoteiro(`roteiro ${id} não encontrado`);
    return roteiro;
  }

  function alterar(id: string, mudar: (atual: Roteiro) => Roteiro): Roteiro {
    const novo = mudar(buscar(id));
    gravarRoteiros(caminho, listar().map((r) => (r.id === id ? novo : r)));
    return novo;
  }

  return {
    listar,
    buscar,
    criar(dados: DadosRoteiro): Roteiro {
      // A tela sempre manda o canal, mesmo vazio. Sem o campo, é o "Padrão".
      const canal = dados.canal ?? CANAL_PADRAO;
      const roteiro = novoRoteiro(randomUUID(), { ...dados, canal });
      conferirCanal(roteiro);
      gravarRoteiros(caminho, [...listar(), roteiro]);
      return roteiro;
    },
    editar(id: string, dados: DadosRoteiro): Roteiro {
      conferirCanal(dados);
      return alterar(id, (r) => editarRoteiro(r, dados));
    },
    aprovar: (id: string) => alterar(id, aprovarRoteiro),
    arquivar: (id: string) => alterar(id, arquivarRoteiro),
    desarquivar: (id: string) => alterar(id, desarquivarRoteiro),
  };
}
