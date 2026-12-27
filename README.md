# tech-academy

Repositório montado como *software factory* com aprovação humana.
Veja [docs/FABRICA.md](docs/FABRICA.md).

    nvm use && npm ci && npm run gates

## Tela de roteiros
    npm run tela

Compila para `dist/` e abre em <http://127.0.0.1:3000> (outra porta:
`PORTA=4000 npm run tela`). Só aceita acesso do próprio computador. Os
roteiros ficam em `dados/`.

## Vídeos
Num roteiro aprovado, o link **Vídeos** pede uma versão com a voz escolhida. A
fila gera um por vez; os MP4 ficam em `videos/` e a fila e o dicionário de
pronúncia (página **Pronúncia**) em `dados/`.

Para gerar, o sistema precisa, na máquina em que a tela roda, das vozes em
`vozes/` (`./scripts/baixar-vozes.sh`), do programa `piper` no PATH e das
bibliotecas do navegador do Remotion (a lista está em `render/Dockerfile`).
Sem isso, o pedido aparece como **falhou**, com o motivo.
