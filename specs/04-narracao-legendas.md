# Narração e legendas

Objetivo
  Gerar, a partir de um roteiro aprovado, o áudio e os tempos das legendas.

Regras
  R1. Só roteiro aprovado é narrado; a voz é local e gratuita.
  R2. A voz é escolhida por vídeo, entre as instaladas.
  R3. Cada frase é narrada separadamente, na ordem do roteiro.
  R4. A legenda aparece em blocos de até 5 palavras; o tempo da frase é
      dividido entre os blocos em proporção ao número de letras e algarismos
      (sinais e pontuação não contam).
  R5. O dicionário "escrito → como falar" vale para a voz, por palavra inteira,
      sem diferenciar maiúsculas; a legenda mantém a grafia do roteiro.
  R6. Áudio total acima de 60 s é recusado, informando a duração real.
  R7. Narração de um roteiro que foi editado não é reaproveitada.

Critérios de aceitação
  R1. QUANDO o roteiro é rascunho ou arquivado, DEVE recusar.
                                                            Origem: derivado de R1
  R2. QUANDO a voz escolhida não está instalada, DEVE recusar e dizer qual.
                                                            Origem: suposição do agente
  R3. QUANDO há 3 frases, DEVE gerar 3 trechos em ordem.    Origem: derivado de R3
  R4. QUANDO a frase tem 12 palavras, DEVE gerar blocos de 5, 5 e 2, sem
      intervalo nem sobreposição, somando a duração da frase.
                                                            Origem: suposição do agente
  R4. QUANDO um bloco é só "2026.", DEVE receber tempo pelo peso 4.
                                                            Origem: pessoa
  R4. QUANDO a frase não tem letra nem algarismo, o único bloco DEVE ficar com
      o tempo todo dela.
                                                            Origem: suposição do agente
  R5. QUANDO "API" está no dicionário como "a pê i", DEVE falar assim e
      legendar "API".                                       Origem: derivado de R5
  R5. QUANDO o texto tem "APIs" e o dicionário só "API", DEVE não trocar.
                                                            Origem: suposição do agente
  R6. QUANDO o áudio tem 60 s, DEVE aceitar; acima disso, recusar.
                                                            Origem: pessoa
  R7. QUANDO o roteiro é editado e aprovado de novo, DEVE narrar de novo.
                                                            Origem: derivado de R7

Fora de escopo
  Música, efeitos sonoros, clonagem de voz, voz por IA paga, ajuste de
  velocidade.

Pare e pergunte antes de
  Trocar o programa de voz, adicionar voz sem licença conferida ou mudar o
  formato de dados/.

Aprovado por: Fabiogsrj 27/12
