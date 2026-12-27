import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { gravarRoteiros, lerRoteiros } from "./arquivo.js";
import {
  aprovarRoteiro,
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
      const roteiro = novoRoteiro(randomUUID(), dados);
      gravarRoteiros(caminho, [...listar(), roteiro]);
      return roteiro;
    },
    editar: (id: string, dados: DadosRoteiro) => alterar(id, (r) => editarRoteiro(r, dados)),
    aprovar: (id: string) => alterar(id, aprovarRoteiro),
    arquivar: (id: string) => alterar(id, arquivarRoteiro),
    desarquivar: (id: string) => alterar(id, desarquivarRoteiro),
  };
}
