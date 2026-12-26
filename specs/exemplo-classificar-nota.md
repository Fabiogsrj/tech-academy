# Classificar nota (EXEMPLO de validação da fábrica)

Objetivo
  Dizer a situação de um aluno a partir da nota final.

Regras
  R1. Nota maior ou igual a 7 aprova.
  R2. Nota maior ou igual a 5 e menor que 7 vai para recuperação.
  R3. Nota menor que 5 reprova.
  R4. A nota vai de 0 a 10, inclusive; fora disso é recusada.
  R5. A mensagem de nota recusada informa o intervalo válido.

Critérios de aceitação
  R1. QUANDO a nota é 7, DEVE aprovar.
      Origem: pessoa
  R2. QUANDO a nota é 5 ou 6.9, DEVE ir para recuperação.
      Origem: pessoa
  R3. QUANDO a nota é 4.9, DEVE reprovar.
      Origem: pessoa
  R4. QUANDO a nota é 10.1 ou -0.1, DEVE recusar.
      Origem: pessoa
  R5. QUANDO a nota é recusada, DEVE informar "nota deve estar entre 0 e 10".
      Origem: pessoa

Fora de escopo
  Arredondamento de notas, conceitos (A/B/C), persistência.

Pare e pergunte antes de
  Mudar schema do banco ou contrato da API.

Aprovado por:
