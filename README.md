# tech-academy

Repositório montado como *software factory* com aprovação humana.
Veja [docs/FABRICA.md](docs/FABRICA.md).

    nvm use && npm ci && npm run gates

## Tela de roteiros
    ./scripts/tela.sh

Roda na imagem de render (Docker), que já tem o Piper e o navegador do
Remotion, então os vídeos funcionam. Sem Docker, `npm run tela` abre a tela,
mas gerar vídeo exige os dois instalados na máquina.

Compila para `dist/` e abre em <http://127.0.0.1:3000> (outra porta:
`PORTA=4000 ./scripts/tela.sh`). Só aceita acesso do próprio computador.

Pelo `tela.sh`, roteiros e vídeos ficam fora do projeto, em
`~/tech-academy-dados/` (`dados/` e `videos/`); `PASTA_DE_DADOS` escolhe outra.
Com `npm run tela`, ficam em `dados/` e `videos/` do projeto.

## Vídeos
Num roteiro aprovado, o link **Vídeos** pede uma versão com a voz escolhida. A
fila gera um por vez; os MP4 ficam em `videos/` e a fila e o dicionário de
pronúncia (página **Pronúncia**) em `dados/`.

Antes do primeiro vídeo, baixe as vozes. Fora do Docker, o sistema precisa,
na máquina em que a tela roda, das vozes em
`vozes/` (`./scripts/baixar-vozes.sh`), do programa `piper` no PATH e das
bibliotecas do navegador do Remotion (a lista está em `render/Dockerfile`).
Sem isso, o pedido aparece como **falhou**, com o motivo.

## Ilustrações
Cada frase ganha um ícone da [Lucide](https://lucide.dev) (`lucide-static`,
licença ISC). A tabela "palavra → ícone" está em
`src/motor/tecnologia/icones.json`.
