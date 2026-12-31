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

## Tenants e canais
Na página **Tenants** se criam e renomeiam tenants (marca ou cliente) e os canais
de cada um. Todo roteiro pertence a um canal, escolhido ao criar; trocar o canal
de um roteiro aprovado o devolve a rascunho. O que já existia fica no tenant
"Padrão", canal "Padrão". Não se apaga tenant nem canal. Os cadastros ficam em
`dados/tenants.json`.

Na mesma página, cada canal pode ter uma logo (PNG ou JPG de até 2 MB), guardada
em `dados/logos/`. Os vídeos gerados depois disso terminam com 2 segundos da logo
ao centro, sem fala, além do limite de 60 s da narração. Trocar ou remover a logo
não muda vídeos já gerados.

## Tema, cores e assunto
Ainda em **Tenants**, cada canal escolhe:

- o **tema**: Terminal (o de sempre), Claro, Quadro-negro ou Revista;
- as **cores** de fundo, texto e destaque, guardadas por tema, com a opção de
  voltar às originais. Contraste menor que 4,5:1 com o fundo é recusado;
- o **assunto**, que define os ícones: Computação, Ciência, História ou Finanças.

O vídeo usa o que o canal tem quando a geração começa; os prontos não mudam.
Canal sem escolha usa Terminal e Computação. Os temas estão em
`src/motor/tecnologia/temas.ts`.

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
licença ISC). As tabelas "palavra → ícone" estão em
`src/motor/tecnologia/`: `icones.json` (Computação), `icones-ciencia.json`,
`icones-historia.json` e `icones-financas.json`.

## YouTube
Num vídeo pronto, **Enviar ao YouTube** mostra o título e a descrição e, depois
da confirmação, envia como **privado**. Publicar é no YouTube Studio.

Preparação, uma vez, no [Google Cloud Console](https://console.cloud.google.com):

1. Crie um projeto, ative a **YouTube Data API v3** e configure a tela de
   consentimento (com a sua conta como usuário de teste).
2. Crie um cliente OAuth do tipo **App para computador** e baixe o JSON.
3. Salve como `dados/youtube/cliente.json`. Pelo `tela.sh`, é
   `~/tech-academy-dados/dados/youtube/cliente.json`.
4. Na tela, abra **YouTube** e conecte cada canal, no navegador do mesmo computador.
   A credencial é uma só; a autorização é por canal. O sistema não consegue
   conferir qual canal do YouTube foi autorizado: confira no primeiro envio.

Enquanto o projeto do Google estiver em modo de teste, a autorização vence em
7 dias e é preciso conectar de novo. **Desconectar** apaga a autorização deste
computador; para revogar também no Google, use
<https://myaccount.google.com/permissions>.

Vídeos gerados antes desta função não guardaram o título e o texto: para
enviá-los, gere outro.
