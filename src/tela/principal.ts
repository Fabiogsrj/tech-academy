// Ponto de entrada de `npm run tela`. Os roteiros ficam em dados/, os vídeos em
// videos/ e as vozes em vozes/.
import { abrirRoteiros } from "../roteiro/roteiros.js";
import { criarEstudio } from "../video/estudio.js";
import { gerador } from "../video/gerar.js";
import { iniciar } from "./servidor.js";

const roteiros = abrirRoteiros();
const estudio = criarEstudio({ roteiros, gerar: gerador() });
await iniciar(roteiros, Number(process.env.PORTA || 3000), console.log, estudio);
