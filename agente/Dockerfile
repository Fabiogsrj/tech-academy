# Imagem do agente da fábrica. Roda como usuário não-root, sem socket do
# Docker e sem credencial git (push e PR são feitos pelo fabrica.sh no host).
# Protegido por CODEOWNERS.
FROM node:24.24.0-bookworm-slim

ARG CLAUDE_CODE_VERSION=2.1.358

RUN apt-get update \
 && apt-get install -y --no-install-recommends git ca-certificates bash procps \
 && rm -rf /var/lib/apt/lists/* \
 && npm install -g "@anthropic-ai/claude-code@${CLAUDE_CODE_VERSION}" \
 && npm cache clean --force

# 0755: o BuildKit aplica o modo também à pasta criada; sem "x" o usuário node
# não consegue abrir o arquivo.
COPY --chmod=0755 resumo.mjs /opt/fabrica/resumo.mjs

ENV HOME=/tmp/agente \
    GIT_AUTHOR_NAME="fabrica-agente" \
    GIT_AUTHOR_EMAIL="fabrica-agente@users.noreply.github.com" \
    GIT_COMMITTER_NAME="fabrica-agente" \
    GIT_COMMITTER_EMAIL="fabrica-agente@users.noreply.github.com" \
    GIT_CONFIG_COUNT=1 \
    GIT_CONFIG_KEY_0=safe.directory \
    GIT_CONFIG_VALUE_0=* \
    DISABLE_AUTOUPDATER=1

USER node
ENTRYPOINT ["claude"]
