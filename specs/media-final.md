# Média final do aluno

Objetivo
  Calcular a média das notas de um aluno e dizer a situação dele.

Regras
  R1. A média é a média aritmética simples das notas, sem arredondamento.
  R2. A situação segue a regra já existente de classificação de nota,
      aplicada à média.
  R3. É preciso informar pelo menos uma nota; lista vazia é recusada.
  R4. Se qualquer nota estiver fora de 0 a 10, o cálculo é recusado.

Critérios de aceitação
  R1. QUANDO as notas são 8 e 6, DEVE devolver média 7.
      Origem: suposição do agente
  R2. QUANDO as notas são 8 e 6, DEVE devolver a situação "aprovado".
      Origem: suposição do agente
  R2. QUANDO as notas são 4 e 5, DEVE devolver média 4.5 e "reprovado".
      Origem: suposição do agente
  R3. QUANDO a lista de notas está vazia, DEVE recusar.
      Origem: suposição do agente
  R4. QUANDO as notas são 8 e 11, DEVE recusar, mesmo que a média seja
      menor que 10.
      Origem: suposição do agente

Fora de escopo
  Pesos por nota, arredondamento, persistência, interface.

Pare e pergunte antes de
  Mudar schema do banco ou contrato da API.

Aprovado por: Fabio Santos, 26/12/2026
