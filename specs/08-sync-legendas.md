# Legendas sincronizadas com a voz

Objetivo
  Fazer a legenda aparecer junto com a fala, sem adiantar nem atrasar por causa
  da digitação e das pausas.

Regras
  R1. O trecho falado de cada frase vai do primeiro ao último som do áudio dela;
      o silêncio antes e depois não conta.
  R2. O tempo do trecho falado é dividido entre os blocos como na spec 4, em
      proporção ao número de letras e algarismos. Muda a R4 da spec 4, que
      dividia o tempo da frase inteira.
  R3. O primeiro bloco aparece quando a fala começa. O último continua na tela
      até a frase seguinte começar a ser falada, ou até o fim do vídeo.
  R4. A legenda é digitada no ritmo da fala: a última letra do bloco aparece
      quando o bloco termina de ser falado. Título e código continuam como na
      spec 5.
  R5. É silêncio o que fica abaixo de 2% do volume máximo possível do áudio.
  R6. O áudio não é cortado nem alterado, e a duração do vídeo não muda.

Critérios de aceitação
  R1. QUANDO o áudio tem 0,25 s de silêncio, 1 s de som e 0,5 s de silêncio,
      DEVE considerar fala de 0,25 s a 1,25 s.             Origem: derivado de R1
  R1. QUANDO há uma pausa no meio da frase, DEVE mantê-la dentro do trecho
      falado.                                               Origem: suposição do agente
  R1. QUANDO o áudio da frase é todo silêncio, DEVE usar a duração inteira.
                                                            Origem: suposição do agente
  R3. QUANDO há pausa entre duas frases, DEVE manter o último bloco até a fala
      seguinte.                                             Origem: suposição do agente
  R4. QUANDO um bloco vai do quadro 30 ao 90, DEVE terminar de ser digitado no
      quadro 89, com metade das letras no quadro 59.        Origem: derivado de R4
  R6. QUANDO a narração tem 20 s, DEVE continuar planejando 600 quadros.
                                                            Origem: derivado de R6
  A sincronia é conferida por uma pessoa assistindo ao vídeo.
                                                            Origem: derivado

Fora de escopo
  Marcar o tempo exato de cada palavra, reconhecimento de fala, mudar a voz, a
  velocidade ou o tamanho dos blocos.

Pare e pergunte antes de
  Usar ferramenta ou biblioteca nova, ou mudar o formato de dados/.

Aprovado por: Fabiogsrj 28/12
