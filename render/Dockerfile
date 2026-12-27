# Imagem de geração de vídeo: bibliotecas do navegador do Remotion + Piper (voz).
# Usada pelo sistema para narrar e renderizar. Não é a imagem do agente.
# Protegido por CODEOWNERS.
FROM node:24.24.0-bookworm-slim

ARG PIPER_VERSION=1.9.2

RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates fonts-dejavu-core \
      python3 python3-venv libnss3 libdbus-1-3 libatk1.0-0 libatk-bridge2.0-0 \
      libgbm1 libasound2 libxrandr2 libxkbcommon0 libxfixes3 libxcomposite1 \
      libxdamage1 libpango-1.0-0 libcairo2 libcups2 \
 && rm -rf /var/lib/apt/lists/* \
 && python3 -m venv /opt/piper \
 && /opt/piper/bin/pip install --no-cache-dir "piper-tts==${PIPER_VERSION}"

ENV PATH="/opt/piper/bin:${PATH}" HOME=/tmp

USER node
