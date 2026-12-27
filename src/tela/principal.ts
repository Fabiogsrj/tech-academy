// Ponto de entrada de `npm run tela`. Os roteiros ficam em dados/.
import { abrirRoteiros } from "../roteiro/roteiros.js";
import { iniciar } from "./servidor.js";

await iniciar(abrirRoteiros(), Number(process.env.PORTA || 3000), console.log);
