#!/usr/bin/env bash
# Baixa as vozes pt_BR do Piper para vozes/ (fora do git), numa revisão fixa e
# conferindo o SHA-256. Só entram vozes com licença conferida (dados em CC0).
# Protegido por CODEOWNERS.
set -euo pipefail

RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
REVISAO=6992629d6fdfcf57cbf19cae34e747a532a390f6
BASE="https://huggingface.co/rhasspy/piper-voices/resolve/$REVISAO/pt/pt_BR"

mkdir -p "$RAIZ/vozes"
cd "$RAIZ/vozes"
for voz in cadu jeff; do
  for arquivo in "pt_BR-$voz-medium.onnx" "pt_BR-$voz-medium.onnx.json"; do
    [[ -f "$arquivo" ]] || curl -fSL -o "$arquivo" "$BASE/$voz/medium/$arquivo"
  done
done
sha256sum -c "$RAIZ/render/vozes.sha256"
