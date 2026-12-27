# Motor de tecnologia

Objetivo
  Transformar roteiro aprovado e narração num Short animado, sem IA de vídeo.

Regras
  R1. O vídeo é vertical, 1080x1920, 30 quadros por segundo, em MP4, com o
      áudio e a duração da narração.
  R2. Estilo terminal: fundo escuro, fonte monoespaçada, texto sendo digitado e
      detalhes em verde.
  R3. O título aparece grande nos primeiros 2 segundos.
  R4. As legendas seguem os blocos e tempos da spec 4.
  R5. Trecho entre crases aparece como bloco de código enquanto a frase dele é
      narrada; as crases não são faladas nem legendadas.
  R6. Título, legendas e código ficam longe das bordas cobertas pelos botões do
      YouTube e não saem da tela.
  R7. Todo motor recebe roteiro aprovado e narração e devolve um MP4; novos
      motores não exigem mudar roteiro nem narração.

Critérios de aceitação
  R1. QUANDO a narração tem 20 s, DEVE planejar 600 quadros em 1080x1920.
                                                            Origem: derivado de R1
  R3. QUANDO o vídeo começa, DEVE mostrar o título até o quadro 60.
                                                            Origem: suposição do agente
  R4. QUANDO um bloco vai de 1 s a 2 s, DEVE ocupar os quadros 30 a 59.
                                                            Origem: derivado de R4
  R5. QUANDO a frase é "Rode `npm ci` agora.", DEVE mostrar "npm ci" como
      código e falar e legendar sem crases.                 Origem: derivado de R5
  R5. QUANDO há uma crase sem par, DEVE tratá-la como texto comum.
                                                            Origem: suposição do agente
  R6. QUANDO o código passa de 60 caracteres, DEVE quebrar em linhas.
                                                            Origem: suposição do agente
  R7. QUANDO o roteiro não está aprovado, o motor DEVE recusar.
                                                            Origem: derivado de R7
  R2 e R6 são conferidas por uma pessoa assistindo ao vídeo. Origem: derivado

Fora de escopo
  Barra de progresso, nome do canal, fonte no final, música, imagens, vídeo por
  IA, outros temas.

Pare e pergunte antes de
  Trocar a ferramenta de animação ou usar imagem, fonte ou ícone sem licença
  que permita uso no YouTube.

Aprovado por: Fabiogsrj 27/12
