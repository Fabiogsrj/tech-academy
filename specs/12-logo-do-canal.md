# Logo do canal no final do vídeo

Objetivo
  Terminar o vídeo com a logo do canal. Depende da spec 11.

Regras
  R1. Cada canal pode ter uma logo, que se escolhe, troca e remove pela tela.
  R2. A logo é PNG ou JPG de até 2 MB e fica em dados/logos/.
  R3. O vídeo de um canal com logo termina com uma tela de 2 segundos, depois da
      narração, sem fala, com a logo ao centro, inteira e sem distorção.
  R4. Sem logo, o vídeo termina como hoje.
  R5. Trocar ou remover a logo não muda vídeos já gerados.
  R6. Os 2 segundos não contam no limite de 60 s da narração (spec 4).

Critérios de aceitação
  R2. QUANDO o conteúdo do arquivo não é PNG nem JPG, seja qual for o nome, DEVE
      recusar.                                              Origem: suposição do agente
  R2. QUANDO o arquivo passa de 2 MB, DEVE recusar.         Origem: suposição do agente
  R3. QUANDO o canal tem logo, DEVE durar a narração mais 2 s.
                                                            Origem: pessoa
  R4. QUANDO o canal não tem logo, DEVE durar o mesmo de hoje.
                                                            Origem: derivado de R4
  R6. QUANDO a narração tem 60 s e há logo, DEVE gerar o vídeo de 62 s.
                                                            Origem: derivado de R6
  A aparência da tela final é conferida por uma pessoa.     Origem: derivado

Fora de escopo
  Animação ou som na tela final, texto ou link nela, logo durante o vídeo, SVG.

Pare e pergunte antes de
  Usar biblioteca nova ou aceitar outro formato de imagem.

Aprovado por: Fabiogsrj 28/12
