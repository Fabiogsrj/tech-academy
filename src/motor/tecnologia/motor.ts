import { criarMotor, type Motor } from "../motor.js";
import { planejar } from "./plano.js";
import { renderizadorRemotion, type Renderizar } from "./remotion.js";

export function motorDeTecnologia(renderizar: Renderizar = renderizadorRemotion()): Motor {
  return criarMotor((roteiro, narracao, destino, logo, visual) =>
    renderizar(planejar(roteiro.titulo, narracao, logo, visual), destino),
  );
}
