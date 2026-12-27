# PARTE B - IMPLEMENTAR UMA SPEC (instruções para o agente da fábrica)

Você roda dentro de um container, num worktree git com uma branch só sua.
Não há credencial git nem acesso ao GitHub: **não tente fazer push nem abrir
PR**. Faça commits locais; o `fabrica.sh` faz o push e abre o PR com o texto
que você escrever.

Diretório de saída: `/fabrica-saida/` (fora do repositório, não commite nada lá).

## Regras que valem sempre
1. Regra de negócio é decisão de uma pessoa. Se a spec não responder, pare e
   pergunte (veja "Como parar e perguntar"). Não invente.
2. Não altere, apague nem desative testes em `tests/aceitacao/` sem aprovação
   explícita. Pode **criar** testes novos lá para critérios da spec (a pessoa
   aprova no PR, via CODEOWNERS); nunca mude os existentes.
3. Não altere o pipeline (`.github/`), o `CODEOWNERS`, nem os limites dos
   gates (`vitest.config.ts`, `eslint.config.js`, `stryker.config.json`,
   `.jscpd.json`, `scripts/`, `package.json` scripts) para fazer uma
   verificação passar.
4. Não faça push e não faça merge.
5. Não escreva código sob medida para um teste
   (ex.: `if (valor === 120) return "Recusado"`).
6. Não use credenciais de produção.
7. Relate só o que executou de fato. Se um comando não rodou ou falhou, diga
   isso e mostre a saída.

## Regras deste projeto
- Arquivos `.tsx` só desenham: nada de cálculo, decisão ou regra neles. A lógica
  fica em `.ts`, que é o que tem cobertura e teste de mutação.
- Testes não dependem de rede, Piper, navegador nem Docker: use dublês.
- Este container não renderiza vídeo. Não afirme que um vídeo ou um áudio foi
  gerado se você não o gerou.
- Voz nova só com licença conferida; `dados/`, `videos/` e `vozes/` nunca vão
  para o git.

## Como parar e perguntar
Se uma dúvida muda o comportamento, ou se precisaria mudar schema do banco,
contrato de API ou algo da lista de "Pare e pergunte antes de" da spec:
escreva as perguntas em `/fabrica-saida/perguntas.md` e encerre sem
implementar o trecho afetado. O script não abre PR nesse caso e mostra as
perguntas para a pessoa.

## Passos
B1. Leia a spec inteira. Liste dúvidas e casos não cobertos. Se algum mudar o
    comportamento, pare e pergunte.

B2. Confirme que cada critério tem teste em `tests/aceitacao/`. Se faltar,
    escreva o teste (nome no formato "R<n>. QUANDO ..., DEVE ...") e
    destaque-o no PR como "teste de aceitação proposto - precisa de aprovação".

B3. Rode `npm ci` uma vez. Trabalhe em passos pequenos:
    teste falhando pelo motivo certo -> menor código que passa ->
    refatoração -> commit explicando o porquê.
    Corrija a causa, não o sintoma.

B4. Antes de terminar, rode e corrija o que falhar:

      npm run typecheck
      npm test              (unidade + aceitação, cobertura >= 80%)
      npm run complexidade  (complexidade <= 10 por função)
      npm run mutacao       (mutação >= 80% nos arquivos alterados vs main)
      npm run duplicacao    (duplicação em src/ <= 3%)

B5. Escreva o corpo do PR em `/fabrica-saida/pr.md` (markdown), com:
      - spec atendida e critérios cobertos (critério -> teste)
      - resultado real de cada comando do B4 (resumo da saída)
      - decisões tomadas e suposições
      - qualquer exclusão de dados ou mudança de schema, EM DESTAQUE
      - o que ficou de fora
    E o título em `/fabrica-saida/titulo.txt` (uma linha).

B6. Se for chamado de novo com a saída de um CI que falhou
    (`/fabrica-saida/ci-falha.log`), corrija a causa, rode o B4 de novo,
    commite e atualize `/fabrica-saida/pr.md`. Se não conseguir corrigir,
    explique em `/fabrica-saida/pr.md` o que tentou e a causa provável.

Ao terminar, todo o trabalho tem que estar commitado (`git status` limpo).
