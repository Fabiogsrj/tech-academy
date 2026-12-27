#!/usr/bin/env bash
# Software factory: leva uma spec aprovada até um PR.
#   uso: ./fabrica.sh specs/<nome>.md
#        ./fabrica.sh --retomar <branch ou pasta do worktree>
# Ambiente: credencial do agente (CLAUDE_CODE_OAUTH_TOKEN da assinatura, ou
# ANTHROPIC_API_KEY da API; se as duas existirem, usa o OAuth) e
# FABRICA_BOT_TOKEN (push/PR da conta bot).
# Opcionais: FABRICA_REPO (owner/repo), FABRICA_MODEL, FABRICA_TIMEOUT (ex.: 2h),
# FABRICA_MEMORIA (limite do container do agente; padrão 2500m).
# Protegido por CODEOWNERS.
set -euo pipefail

MAX_CORRECOES=2
BASE_BRANCH=main
IMAGEM=tech-academy-agente:local
MEMORIA="${FABRICA_MEMORIA:-2500m}"

falha() { echo "fabrica: $*" >&2; exit 1; }
info()  { echo "fabrica: $*"; }

# ---------------------------------------------------------------- 1. validar
USO="uso: $0 specs/<nome>.md | $0 --retomar <branch ou pasta do worktree>"
RETOMAR=""
if [[ "${1:-}" == --retomar ]]; then
  [[ $# -eq 2 ]] || falha "$USO"
  RETOMAR="$(basename "$2")"
  [[ "$RETOMAR" =~ ^(.+)-[0-9]{8}-[0-9]{6}$ ]] || falha "não é um worktree da fábrica: $2"
  # A aprovação é sempre lida da spec do repositório, nunca da cópia no
  # worktree, que o agente pode ter alterado.
  set -- "$(git rev-parse --show-toplevel)/specs/${BASH_REMATCH[1]}.md"
fi
[[ $# -eq 1 ]] || falha "$USO"
SPEC_ARG="$1"
[[ -f "$SPEC_ARG" ]] || falha "spec não encontrada: $SPEC_ARG"
[[ "$(basename "$SPEC_ARG")" != _* ]] || falha "$SPEC_ARG é um modelo, não uma spec"

APROVACAO="$(sed -n 's/^[[:space:]]*Aprovado por:[[:space:]]*//p' "$SPEC_ARG" | head -1 | sed 's/[[:space:]]*$//')"
if [[ -z "$APROVACAO" || "$APROVACAO" == \<* ]]; then
  falha "spec sem aprovação: preencha 'Aprovado por: <nome e data>' em $SPEC_ARG"
fi

# Só uma credencial vai ao container: com as duas, o Claude Code prefere a API key.
if [[ -n "${CLAUDE_CODE_OAUTH_TOKEN:-}" ]]; then
  AGENTE_CRED=CLAUDE_CODE_OAUTH_TOKEN
elif [[ -n "${ANTHROPIC_API_KEY:-}" ]]; then
  AGENTE_CRED=ANTHROPIC_API_KEY
else
  falha "defina CLAUDE_CODE_OAUTH_TOKEN (gere com 'claude setup-token') ou ANTHROPIC_API_KEY"
fi
[[ -n "${FABRICA_BOT_TOKEN:-}" ]] || falha "defina FABRICA_BOT_TOKEN (PAT da conta bot)"
# Token copiado em duas linhas costuma chegar com espaço, e o erro que aparece
# depois ("Not logged in") não diz isso.
for var in "$AGENTE_CRED" FABRICA_BOT_TOKEN; do
  [[ "${!var}" != *[[:space:]]* ]] || falha "$var contém espaço ou quebra de linha; copie o token de novo"
done
command -v docker >/dev/null || falha "docker não encontrado"
command -v gh >/dev/null || falha "gh não encontrado"

REPO_DIR="$(git rev-parse --show-toplevel)"
GIT_COMMON_DIR="$(cd "$(git rev-parse --git-common-dir)" && pwd)"
SPEC_REL="$(realpath --relative-to="$REPO_DIR" "$SPEC_ARG")"
[[ "$SPEC_REL" == specs/* ]] || falha "a spec precisa estar em specs/"
NOME="$(basename "$SPEC_REL" .md)"

if [[ -z "${FABRICA_REPO:-}" ]]; then
  FABRICA_REPO="$(git -C "$REPO_DIR" remote get-url origin | sed -E 's#^.*[:/]([^/]+/[^/]+)$#\1#; s#\.git$##')"
fi
info "spec $SPEC_REL aprovada por: $APROVACAO"
info "repositório $FABRICA_REPO (agente autenticado por $AGENTE_CRED)"

# git no host sem hooks nem fsmonitor: o agente escreveu dentro do .git.
git_host() {
  git -C "$WT" -c core.hooksPath=/dev/null -c core.fsmonitor=false "$@"
}

# Token só no ambiente do processo (não aparece em argv).
git_push_bot() {
  local auth
  auth="$(printf 'x-access-token:%s' "$FABRICA_BOT_TOKEN" | base64 -w0)"
  GIT_CONFIG_COUNT=2 \
  GIT_CONFIG_KEY_0="credential.helper" GIT_CONFIG_VALUE_0="" \
  GIT_CONFIG_KEY_1="http.https://github.com/.extraheader" \
  GIT_CONFIG_VALUE_1="AUTHORIZATION: basic $auth" \
  GIT_TERMINAL_PROMPT=0 \
    git_host push "https://github.com/$FABRICA_REPO.git" "HEAD:refs/heads/$BRANCH"
}

gh_bot() { GH_TOKEN="$FABRICA_BOT_TOKEN" gh "$@"; }

# ------------------------------------------------------- 2. worktree e branch
WT_ROOT="$(dirname "$REPO_DIR")/$(basename "$REPO_DIR")-worktrees"
BRANCH="fabrica/${RETOMAR:-$NOME-$(date +%Y%m%d-%H%M%S)}"
WT="$WT_ROOT/$BRANCH"
SAIDA="$WT_ROOT/.saida/$BRANCH"
mkdir -p "$WT_ROOT" "$SAIDA"

git -C "$REPO_DIR" fetch origin "$BASE_BRANCH"
if [[ -z "$RETOMAR" ]]; then
  git -C "$REPO_DIR" worktree add -b "$BRANCH" "$WT" "origin/$BASE_BRANCH"
  info "worktree $WT (branch $BRANCH)"

  # A spec aprovada entra na branch como primeiro commit.
  if ! cmp -s "$SPEC_ARG" "$WT/$SPEC_REL" 2>/dev/null; then
    mkdir -p "$WT/$(dirname "$SPEC_REL")"
    cp "$SPEC_ARG" "$WT/$SPEC_REL"
    git_host add "$SPEC_REL"
    git_host commit -m "spec: $NOME (aprovada por $APROVACAO)"
  fi
else
  [[ -d "$WT" ]] || falha "worktree não encontrado: $WT"
  [[ "$(git_host symbolic-ref --short HEAD)" == "$BRANCH" ]] || falha "$WT não está na branch $BRANCH"
  info "retomando $WT (branch $BRANCH)"
  # A main pode ter andado; o CI exige a branch atualizada.
  git_host merge --no-edit "origin/$BASE_BRANCH" \
    || falha "não foi possível trazer a $BASE_BRANCH para a branch; resolva em $WT"
  # Depois do merge, para que uma spec corrigida na main chegue à branch.
  # Uma alteração feita pelo agente continua sendo recusada.
  cmp -s "$SPEC_ARG" "$WT/$SPEC_REL" \
    || falha "a spec do worktree difere de $SPEC_REL do repositório; comece uma execução nova"
  rm -f "$SAIDA/perguntas.md"
fi
BASE_SHA="$(git_host rev-parse "origin/$BASE_BRANCH")"

# ------------------------------------------------------------- 3. o agente
# A imagem base é pública: o build usa uma configuração temporária do Docker,
# sem auxiliar de credenciais (que pode não funcionar, ex.: WSL sem libsecret).
construir_imagem() {
  local cfg host buildx status=0
  # O BuildKit (COPY --chmod) é um plugin, e o caminho dele pode vir da
  # configuração do usuário (cliPluginsExtraDirs), que a temporária não tem.
  buildx="$(docker info --format '{{range .ClientInfo.Plugins}}{{if eq .Name "buildx"}}{{.Path}}{{end}}{{end}}')"
  [[ -n "$buildx" ]] || falha "plugin buildx do Docker não encontrado"
  host="${DOCKER_HOST:-$(docker context inspect -f '{{.Endpoints.docker.Host}}')}"
  cfg="$(mktemp -d)"
  echo '{"auths":{"https://index.docker.io/v1/":{}}}' > "$cfg/config.json"
  mkdir "$cfg/cli-plugins"
  ln -s "$buildx" "$cfg/cli-plugins/docker-buildx"
  DOCKER_CONFIG="$cfg" DOCKER_HOST="$host" docker build -q -t "$IMAGEM" "$REPO_DIR/agente" >/dev/null || status=$?
  rm -rf "$cfg"
  return "$status"
}
construir_imagem

# Container do agente em execução; removido em qualquer saída (inclusive Ctrl+C),
# para o agente não continuar consumindo a cota.
CID=""
remover_container() {
  if [[ -n "$CID" ]]; then docker rm -f "$CID" >/dev/null 2>&1 || true; CID=""; fi
}
trap remover_container EXIT

rodar_agente() {
  local prompt_file="$SAIDA/prompt.md"
  {
    cat "$REPO_DIR/agente/PARTE_B.md"
    printf '\n\n---\n\n# Spec a implementar (%s)\n\n' "$SPEC_REL"
    cat "$WT/$SPEC_REL"
    printf '\n\n---\n\n%s\n' "$1"
  } > "$prompt_file"

  # Montagens: worktree e .git do repo (mesmo caminho absoluto, exigido pelo
  # worktree), .git/config e hooks somente leitura, e o diretório de saída.
  # Nada de socket do Docker; nenhuma credencial git; só a credencial do agente.
  mkdir -p "$GIT_COMMON_DIR/hooks"
  # create + start + logs, e não `docker run`: em alguns ambientes (Rancher
  # Desktop no WSL) a saída anexada se perde. O prompt vai pelo diretório montado.
  local -a cmd=(docker create
    --user "$(id -u):$(id -g)"
    --cap-drop ALL --security-opt no-new-privileges
    # Se passar do limite, o container falha em vez de travar a VM. (O WSL não
    # limita swap: o Docker avisa e aplica só o limite de memória.)
    --memory "$MEMORIA" --memory-swap "$MEMORIA"
    -e "$AGENTE_CRED"
    -v "$WT:$WT"
    -v "$GIT_COMMON_DIR:$GIT_COMMON_DIR"
    -v "$GIT_COMMON_DIR/config:$GIT_COMMON_DIR/config:ro"
    -v "$GIT_COMMON_DIR/hooks:$GIT_COMMON_DIR/hooks:ro"
    -v "$SAIDA:/fabrica-saida"
    -w "$WT"
    --entrypoint bash
    "$IMAGEM"
    -o pipefail -c 'claude "$@" < /fabrica-saida/prompt.md | tee -a /fabrica-saida/agente.jsonl | node /opt/fabrica/resumo.mjs' claude
    -p --dangerously-skip-permissions --output-format stream-json --verbose)
  if [[ -n "${FABRICA_MODEL:-}" ]]; then cmd+=(--model "$FABRICA_MODEL"); fi

  CID="$("${cmd[@]}")"
  docker start "$CID" >/dev/null

  local -a seguir=(docker logs -f "$CID")
  if [[ -n "${FABRICA_TIMEOUT:-}" ]]; then seguir=(timeout "$FABRICA_TIMEOUT" "${seguir[@]}"); fi
  "${seguir[@]}" 2>&1 | tee -a "$SAIDA/agente.log" \
    || falha "o agente não terminou (tempo esgotado?). Log: $SAIDA/agente.log  Worktree: $WT"

  local status
  status="$(docker wait "$CID")"
  remover_container
  if [[ "$status" == 137 ]]; then
    falha "o agente passou do limite de memória ($MEMORIA). Retome com: $0 --retomar $BRANCH"
  fi
  [[ "$status" == 0 ]] \
    || falha "o agente terminou com erro (código $status). Log: $SAIDA/agente.log  Worktree: $WT"
}

conferir_saida_agente() {
  if [[ -s "$SAIDA/perguntas.md" ]]; then
    echo; echo "==== O agente parou e pergunta:"; cat "$SAIDA/perguntas.md"
    falha "responda na spec (e aprove de novo) e rode a fábrica outra vez. Worktree: $WT"
  fi
  [[ -z "$(git_host status --porcelain)" ]] || falha "o agente deixou alterações sem commit em $WT"
  [[ -s "$SAIDA/pr.md" ]] || falha "o agente não escreveu $SAIDA/pr.md"
}

info "rodando o agente (log em $SAIDA/agente.log)"
info "se parar no meio, continue com: $0 --retomar $BRANCH"
if [[ -z "$RETOMAR" ]]; then
  rodar_agente "Implemente a spec acima seguindo a PARTE B."
else
  rodar_agente "Uma execução anterior foi interrompida neste worktree. Veja 'git log origin/$BASE_BRANCH..HEAD' e 'git status', aproveite o que já está certo, conclua o que falta e siga o B4 e o B5."
fi
conferir_saida_agente
[[ "$(git_host rev-list --count "$BASE_SHA..HEAD")" -gt 0 ]] || falha "nenhum commit novo; PR não aberto"

# ------------------------------------------------------------- 4. abrir o PR
git_push_bot
TITULO="$(head -1 "$SAIDA/titulo.txt" 2>/dev/null || true)"
[[ -n "$TITULO" ]] || TITULO="fabrica: $NOME"
PR_URL="$(gh_bot pr list --repo "$FABRICA_REPO" --head "$BRANCH" --state open --json url --jq '.[0].url // ""')"
if [[ -n "$PR_URL" ]]; then
  gh_bot pr edit "$PR_URL" --repo "$FABRICA_REPO" --body-file "$SAIDA/pr.md" >/dev/null
  info "PR atualizado: $PR_URL"
else
  PR_URL="$(gh_bot pr create --repo "$FABRICA_REPO" --base "$BASE_BRANCH" --head "$BRANCH" \
    --title "$TITULO" --body-file "$SAIDA/pr.md")"
  info "PR aberto: $PR_URL"
fi

# ------------------------------------------------- 5. CI, até 2 correções
esperar_ci() {
  local sha tentativas=0
  sha="$(git_host rev-parse HEAD)"
  # espera o GitHub registrar os checks do commit atual
  until [[ "$(gh_bot api "repos/$FABRICA_REPO/commits/$sha/check-runs" --jq '.total_count' 2>/dev/null || echo 0)" -gt 0 ]]; do
    (( ++tentativas > 60 )) && falha "o CI não iniciou para $sha"
    sleep 10
  done
  gh_bot pr checks "$PR_URL" --repo "$FABRICA_REPO" --watch --interval 20 >/dev/null
}

coletar_falha_ci() {
  local sha
  sha="$(git_host rev-parse HEAD)"
  : > "$SAIDA/ci-falha.log"
  gh_bot pr checks "$PR_URL" --repo "$FABRICA_REPO" >> "$SAIDA/ci-falha.log" 2>&1 || true
  for id in $(gh_bot run list --repo "$FABRICA_REPO" --commit "$sha" --status failure --json databaseId --jq '.[].databaseId'); do
    gh_bot run view "$id" --repo "$FABRICA_REPO" --log-failed 2>&1 | tail -n 400 >> "$SAIDA/ci-falha.log" || true
  done
}

correcoes=0
until esperar_ci; do
  if (( correcoes >= MAX_CORRECOES )); then
    gh_bot pr comment "$PR_URL" --repo "$FABRICA_REPO" \
      --body "A fábrica parou: o CI continua falhando depois de $MAX_CORRECOES correções. Precisa de uma pessoa." || true
    falha "CI falhou após $MAX_CORRECOES correções. PR: $PR_URL  Worktree: $WT"
  fi
  correcoes=$((correcoes + 1))
  info "CI falhou; correção $correcoes de $MAX_CORRECOES"
  coletar_falha_ci
  ANTES="$(git_host rev-parse HEAD)"
  rodar_agente "O CI do PR falhou. A saída está em /fabrica-saida/ci-falha.log. Siga o B6 (correção $correcoes de $MAX_CORRECOES)."
  conferir_saida_agente
  [[ "$(git_host rev-parse HEAD)" != "$ANTES" ]] || falha "o agente não commitou correção. PR: $PR_URL"
  git_push_bot
  gh_bot pr edit "$PR_URL" --repo "$FABRICA_REPO" --body-file "$SAIDA/pr.md" >/dev/null
done

info "CI verde. PR pronto para revisão humana: $PR_URL"
