// O que os formulários de tema, assunto e cores de um canal mostram.
import { ASSUNTOS, visualDe, type VisualGravado } from "../canal/visual.js";
import { TEMAS, type Cores } from "../motor/tecnologia/temas.js";

const ROTULOS: [keyof Cores, string][] = [
  ["fundo", "Cor do fundo"],
  ["texto", "Cor do texto"],
  ["destaque", "Cor de destaque"],
];

export function visualDoFormulario(canal: VisualGravado) {
  const { tema, assunto, cores } = visualDe(canal);
  const atuais: Cores = cores ?? TEMAS[tema].cores;
  return {
    tema,
    assunto,
    nomeDoTema: TEMAS[tema].nome,
    temas: Object.entries(TEMAS).map(([id, { nome }]) => ({ id, rotulo: nome })),
    assuntos: Object.entries(ASSUNTOS).map(([id, rotulo]) => ({ id, rotulo })),
    cores: ROTULOS.map(([nome, rotulo]) => ({ nome, rotulo, valor: atuais[nome] })),
    coresTrocadas: cores !== undefined,
  };
}

export type VisualDoFormulario = ReturnType<typeof visualDoFormulario>;
