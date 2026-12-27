# Software Factory: como funciona este repositório

## Fluxo
1. Uma pessoa escreve `specs/<nome>.md` a partir de `specs/_modelo.md`, define as
   regras, aprova os critérios e preenche `Aprovado por: <nome e data>`.
2. A pessoa roda `./fabrica.sh specs/<nome>.md`.
3. O agente (Claude Code em container) trabalha num worktree próprio
   (`fabrica/<nome>-<timestamp>`), escreve testes e código e commita.
4. O script faz push com a conta bot e abre o PR.
5. O CI roda os gates. Se falhar, o script devolve a saída ao agente
   (no máximo 2 vezes) e depois para e avisa.
6. Uma pessoa revisa e aprova o merge.

## Gates (todos obrigatórios na main)
| Job        | Comando                | Falha quando                                        |
|------------|------------------------|-----------------------------------------------------|
| testes     | `npm run typecheck && npm test` | erro de tipo, teste falhando ou cobertura < 80% |
| complexidade | `npm run complexidade` | alguma função de `src/` com complexidade > 10       |
| mutacao    | `npm run mutacao`      | score de mutação < 80% nos arquivos alterados vs main |
| duplicacao | `npm run duplicacao`   | duplicação em `src/` > 3%                           |

`npm run gates` roda todos localmente. Limites ficam em `vitest.config.ts`,
`eslint.config.js`, `stryker.config.json` e `.jscpd.json` (protegidos por
CODEOWNERS).

Observações:
- O CRAP do plano original virou **complexidade ≤ 10 + cobertura ≥ 80%**.
- `npm run mutacao` imita `--since:main`: muta só os arquivos de `src/`
  alterados desde `origin/main`. Na main (ou com `MUTACAO_COMPLETO=1`) roda tudo.
- Duplicação medida no setup: 0,00%. Limite inicial proposto: 3%.

## Proteção da main (rulesets do GitHub)
- **main**: sem deleção e sem force-push; merge só por PR com 1 aprovação,
  revisão de CODEOWNER, aprovação descartada em novo push e os 4 checks verdes.
  Bypass: só o papel Admin, e só **via PR** (o GitHub não deixa o autor aprovar
  o próprio PR; push direto continua recusado).
- **branches**: fora de `fabrica/**` e da main, criar, atualizar e apagar
  branches é só para Admin. A conta bot (Write) só empurra para `fabrica/**`.
  A main fica **fora** deste ruleset: a regra de atualização bloquearia o merge
  normal de um PR aprovado ("Cannot update this protected ref").
- Consequência: com o PR aprovado e verde, quem tem Write (inclusive o bot)
  consegue fazer o merge. O agente não tem token e o script nunca faz merge.
- PR aberto pelo bot: aprove normalmente. PR aberto pelo próprio dono do repo:
  o merge usa o bypass de Admin (`gh pr merge <n> --merge --admin`).

## Conta bot (setup manual)
1. Crie uma conta GitHub separada (ex.: `fabiogsrj-bot`) com 2FA.
2. Na conta principal, convide o bot como colaborador **Write** neste repo.
3. Aceite o convite logado como bot.
4. Ainda como bot, crie um **PAT classic** (github.com/settings/tokens/new)
   marcando **somente** `public_repo`, sem `workflow`, com expiração curta
   (ex.: 90 dias). O tipo fine-grained não alcança um repositório pessoal de
   outro usuário em que a conta é só colaboradora. Se o repo voltar a ser
   privado, `public_repo` deixa de bastar.
5. Guarde o token num gerenciador de senhas, nunca no repo nem em `.env`.

## Rodando a fábrica
Pré-requisitos: Docker, `gh`, `FABRICA_BOT_TOKEN` e uma credencial do agente:

- **Assinatura Claude (Pro/Max)**: gere com `claude setup-token` e exporte
  `CLAUDE_CODE_OAUTH_TOKEN`. O uso entra nos limites do seu plano (compartilhados
  com Claude.ai e Claude Code); se a cota acabar no meio, o agente para, o PR
  não é aberto e o worktree fica para continuar depois.
- **API (cobrança por uso)**: crie a chave em platform.claude.com, num
  workspace próprio com limite de gasto, e exporte `ANTHROPIC_API_KEY`.

Se as duas estiverem definidas, o script usa só o `CLAUDE_CODE_OAUTH_TOKEN`.
Para não deixar segredos no histórico do shell:

    read -rs CLAUDE_CODE_OAUTH_TOKEN && export CLAUDE_CODE_OAUTH_TOKEN
    read -rs FABRICA_BOT_TOKEN && export FABRICA_BOT_TOKEN

    ./fabrica.sh specs/<nome>.md

O `export` vale só no terminal em que foi feito. O token do `claude setup-token`
começa com `sk-ant-oat` e é longo: se quebrar em duas linhas no terminal, confira
que foi copiado sem espaço (o script recusa tokens com espaço).

Depois de `PR aberto:`, o script espera o CI em silêncio; não interrompa.

O container recebe só o worktree e a credencial do agente: sem token git e sem
socket do Docker. Push e PR são feitos pelo script, no host, com o token do bot.
O `.git/config` e os hooks são montados somente leitura, e o script roda git no
host com `core.hooksPath=/dev/null`, para o agente não conseguir executar
código no host.

Saídas de cada execução ficam em `../tech-academy-worktrees/.saida/<branch>/`
(prompt, `agente.log` legível, `agente.jsonl` completo, `pr.md`, `perguntas.md`, `ci-falha.log`). Se o agente
parar com perguntas, o script mostra as perguntas e não abre PR.

### Retomar uma execução interrompida
    ./fabrica.sh --retomar fabrica/<nome>-<data>-<hora>

Reaproveita o worktree e os commits, traz a main para a branch e pede ao agente
para concluir. O script mostra esse comando no começo de cada execução.
A aprovação é lida da spec do repositório.

Se o agente parou com perguntas, atualize a spec por PR, faça o merge, rode
`git pull` e retome.

### Memória
O container do agente é limitado a 2500 MB (`FABRICA_MEMORIA` para
mudar; no WSL o swap não é limitado), e a mutação usa 2 processos (`concurrency` no `stryker.config.json`).
Sem esses limites, o Stryker abria um processo por núcleo e travava uma VM de
WSL com 3,8 GB.

Opcionais: `FABRICA_MODEL` (modelo do agente), `FABRICA_TIMEOUT` (ex.: `2h`),
`FABRICA_REPO` (`owner/repo`, padrão: o remote `origin`).

## Voz e vídeo
- `./scripts/baixar-vozes.sh` baixa as vozes pt_BR (`cadu` e `jeff`, dados em
  CC0) para `vozes/`, numa revisão fixa e conferindo o SHA-256.
- `docker build -t tech-academy-render render/` cria a imagem com o Piper e as
  bibliotecas do navegador de renderização.
- Animação: [Remotion](https://www.remotion.dev/docs/license/faq), gratuito para
  indivíduo ou equipe de até 3 pessoas. Voz: Piper (GPL-3.0), executado como
  programa separado.
- `.tsx` passa por typecheck, complexidade e duplicação, mas **não** por
  cobertura nem mutação: confira o visual assistindo.

## Para quem revisa o PR
- A regra de negócio está certa, além de os testes passarem?
- Há exclusão de dados ou mudança de schema inesperada?
- Há código feito sob medida para um teste?
- Registre defeitos que escaparem para produção.
