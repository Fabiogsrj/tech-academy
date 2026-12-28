#!/usr/bin/env bash
# Sobe a tela dentro da imagem de render, que já tem o Piper e as bibliotecas do
# navegador do Remotion. Uso: ./scripts/tela.sh   (PORTA=4000 para trocar)
# Para sair: Ctrl+C.
# Roteiros e vídeos ficam fora do projeto, em ~/tech-academy-dados
# (PASTA_DE_DADOS para trocar).
set -euo pipefail

cd "$(dirname "$0")/.."
IMAGEM=tech-academy-render:latest
NOME=tech-academy-tela
# Rede própria: containers de outras redes não alcançam a tela, que tem acesso ao
# canal do YouTube.
REDE=tech-academy-tela
PORTA="${PORTA:-3000}"
MEMORIA="${MEMORIA:-2500m}"
# Porta só de dentro do container, para onde o Docker publica.
PONTE=$((PORTA == 8080 ? 8081 : 8080))

falha() { echo "tela: $*" >&2; exit 1; }

PASTA="${PASTA_DE_DADOS:-$HOME/tech-academy-dados}"
mkdir -p "$PASTA/dados" "$PASTA/videos"
PASTA="$(cd "$PASTA" && pwd)"
[[ "$PASTA" != "$PWD" ]] || falha "PASTA_DE_DADOS não pode ser a pasta do projeto"
# Criados aqui para o Docker não os criar como root ao montar por cima.
mkdir -p dados videos

# Traz o que foi gravado dentro do projeto, só para uma pasta ainda vazia. O
# original não é apagado.
if [[ -z "$(ls -A "$PASTA/dados")" && -n "$(ls -A dados)" ]]; then
  cp -a dados/. "$PASTA/dados/"
  # Só os vídeos da tela; subpastas de videos/ são testes avulsos.
  find videos -maxdepth 1 -name '*.mp4' -exec cp -n -t "$PASTA/videos" {} +
  echo "tela: dados copiados de $PWD para $PASTA"
fi

compgen -G "vozes/*.onnx" >/dev/null || falha "nenhuma voz instalada; rode ./scripts/baixar-vozes.sh"
# Duas telas sobre o mesmo dados/ atrapalham a fila uma da outra.
[[ -z "$(docker ps -q --filter "name=^${NOME}$")" ]] || falha "a tela já está rodando (docker stop $NOME)"
docker rm "$NOME" >/dev/null 2>&1 || true

docker build -q -t "$IMAGEM" render >/dev/null
docker network inspect "$REDE" >/dev/null 2>&1 || docker network create "$REDE" >/dev/null

# O Remotion abre uma aba por metade dos núcleos; limitar os núcleos limita a memória.
nucleos="$(nproc)"
ultimo=$((nucleos > 4 ? 3 : nucleos - 1))

# O servidor só escuta em 127.0.0.1, que de fora do container não se alcança.
# A ponte repassa a porta publicada para ele, sem abrir o servidor para a rede.
PONTE_JS='const net = require("node:net");
const [ponte, porta] = process.argv.slice(1).map(Number);
net.createServer((fora) => {
  const dentro = net.connect(porta, "127.0.0.1");
  fora.on("error", () => dentro.destroy());
  dentro.on("error", () => fora.destroy());
  fora.pipe(dentro).pipe(fora);
}).listen(ponte, "0.0.0.0");'

trap 'docker rm -f "$NOME" >/dev/null 2>&1 || true' EXIT
# shellcheck disable=SC2016  # as variáveis são expandidas dentro do container
docker create --name "$NOME" --init --user "$(id -u):$(id -g)" --network "$REDE" \
  --cap-drop ALL --security-opt no-new-privileges \
  --memory "$MEMORIA" --cpuset-cpus "0-$ultimo" \
  -p "127.0.0.1:$PORTA:$PONTE" -e PORTA="$PORTA" -e PONTE="$PONTE" -e PONTE_JS="$PONTE_JS" \
  -v "$PWD:$PWD" -v "$PASTA/dados:$PWD/dados" -v "$PASTA/videos:$PWD/videos" -w "$PWD" "$IMAGEM" bash -c '
    set -e
    if [[ ! -f node_modules/.package-lock.json || package-lock.json -nt node_modules/.package-lock.json ]]; then
      npm ci
    fi
    node -e "$PONTE_JS" "$PONTE" "$PORTA" &
    exec npm run tela' >/dev/null
docker start "$NOME" >/dev/null
echo "tela: dados em $PASTA"
# "docker run" anexado perde a saída nesta máquina; os logs não.
docker logs -f "$NOME"
