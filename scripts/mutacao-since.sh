#!/usr/bin/env bash
# Gate (c): teste de mutação (StrykerJS), quebra abaixo de 80%.
# Equivalente a `dotnet stryker --since:main`: muta só os arquivos de src/
# alterados em relação à branch principal. Na própria main roda completo.
# Protegido por CODEOWNERS.
set -euo pipefail

BASE="${MUTACAO_BASE:-origin/main}"
BRANCH="$(git rev-parse --abbrev-ref HEAD)"

if [[ "${MUTACAO_COMPLETO:-0}" == "1" || "$BRANCH" == "main" ]]; then
  echo "mutacao: execução completa"
  exec npx stryker run
fi

if ! git rev-parse --verify --quiet "$BASE" >/dev/null; then
  echo "mutacao: base '$BASE' não encontrada (clone raso? use fetch-depth: 0)" >&2
  exit 2
fi

MERGE_BASE="$(git merge-base "$BASE" HEAD)"
# Alterados desde a base (commitados ou não) + arquivos novos ainda não rastreados.
mapfile -t ARQUIVOS < <(
  { git diff --name-only --diff-filter=AMR "$MERGE_BASE" -- 'src/*.ts'
    git ls-files --others --exclude-standard -- 'src/*.ts'
  } | grep -v '\.d\.ts$' | sort -u || true
)

if [[ ${#ARQUIVOS[@]} -eq 0 ]]; then
  echo "mutacao: nenhum arquivo de src/ alterado desde $BASE; nada a mutar"
  exit 0
fi

echo "mutacao: arquivos alterados desde $BASE:"
printf '  %s\n' "${ARQUIVOS[@]}"
LISTA="$(IFS=,; echo "${ARQUIVOS[*]}")"
exec npx stryker run --mutate "$LISTA"
