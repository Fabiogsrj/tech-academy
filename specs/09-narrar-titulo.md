# Narração do título

Objetivo
  Falar o título no começo do vídeo, antes do texto do roteiro.

Regras
  R1. A narração começa pelo título, falado como uma frase própria, seguido do
      texto. Muda a spec 4, que narrava só o texto.
  R2. O título fica grande na tela enquanto é falado, e o texto começa quando ele
      sai. Muda a R3 da spec 5, que o mostrava por 2 segundos fixos.
  R3. Não há legenda nem bloco visual da spec 7 durante o título.
  R4. O dicionário de pronúncia vale para o título.
  R5. O tempo do título conta no limite de 60 s.
  R6. As crases do título não são faladas nem mostradas.
  R7. O limite de 150 palavras continua valendo só para o texto.

Critérios de aceitação
  R1. QUANDO o título é "Algoritmos de ordenação" e o texto tem 3 frases, DEVE
      narrar 4 trechos, o título primeiro.                  Origem: derivado de R1
  R2. QUANDO o áudio do título tem silêncio nas pontas, DEVE contá-lo no tempo
      em que o título fica na tela; o texto começa depois.  Origem: pessoa
  R2. QUANDO o título é falado em 1,5 s, DEVE mostrá-lo do quadro 0 ao 44.
                                                            Origem: derivado de R2
  R3. QUANDO o título está na tela, DEVE não haver legenda nem ícone.
                                                            Origem: suposição do agente
  R4. QUANDO o dicionário tem uma palavra do título, DEVE falar a pronúncia e
      mostrar a grafia original.                            Origem: derivado de R4
  R5. QUANDO título e texto somam mais de 60 s, DEVE recusar.
                                                            Origem: derivado de R5
  R6. QUANDO o título é "O que é `npm ci`", DEVE falar e mostrar "O que é npm ci".
                                                            Origem: suposição do agente
  R7. QUANDO o texto tem 150 palavras, DEVE permitir aprovar, qualquer que seja
      o título.                                             Origem: derivado de R7

Testes de aceitação existentes
  Autorizado alterar os das specs 4, 5, 6 e 8, só para refletir esta spec: o
  título como primeiro trecho falado, os tempos, quadros e totais somando o
  áudio dele, e o título na tela enquanto é falado. Cada teste continua
  verificando o mesmo comportamento; nenhum é apagado nem desativado.

Fora de escopo
  Vinheta, música, nome do canal, outra voz para o título, ligar ou desligar a
  narração do título pela tela.

Pare e pergunte antes de
  Mudar o formato de dados/.

Aprovado por: Fabiogsrj 28/12
