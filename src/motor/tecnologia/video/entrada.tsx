// Ponto de entrada do pacote que o Remotion abre no navegador.
import { Composition, registerRoot } from "remotion";
import { metadados } from "../cena.js";
import { PLANO_VAZIO } from "../formato.js";
import { COMPOSICAO } from "../composicao.js";
import { Video } from "./Video.js";

function Raiz() {
  return (
    <Composition
      id={COMPOSICAO}
      component={Video}
      defaultProps={PLANO_VAZIO}
      {...metadados(PLANO_VAZIO)}
      calculateMetadata={({ props }) => metadados(props)}
    />
  );
}

registerRoot(Raiz);
