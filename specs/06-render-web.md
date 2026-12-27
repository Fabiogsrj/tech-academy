# Geração do vídeo pela tela

Objetivo
  Pedir, acompanhar, assistir e baixar os vídeos de roteiros aprovados.

Regras
  R1. Num roteiro aprovado se escolhe a voz e se pede o vídeo.
  R2. Gera um vídeo por vez; os demais esperam na fila, na ordem pedida.
  R3. A tela mostra o estado: na fila, gerando, pronto ou falhou.
  R4. Falha mostra o motivo e permite "Tentar de novo"; nada repete sozinho.
  R5. Vídeo pronto pode ser assistido na tela e baixado.
  R6. Todas as versões são mantidas, com data e voz; a pessoa apaga a que não
      quiser, com confirmação.
  R7. Depois de reiniciar, a fila continua e o que estava gerando vira falhou.
  R8. Pela tela se cadastra e remove o dicionário de pronúncia.

Critérios de aceitação
  R1. QUANDO o roteiro não está aprovado, DEVE não permitir pedir.
                                                            Origem: derivado de R1
  R2. QUANDO há dois pedidos, DEVE gerar um e deixar o outro na fila.
                                                            Origem: pessoa
  R2. QUANDO um pedido falha, DEVE seguir para o próximo.   Origem: derivado de R2
  R4. QUANDO o áudio passa de 60 s, DEVE mostrar falhou com a duração real.
                                                            Origem: derivado de R4
  R6. QUANDO gera duas vezes o mesmo roteiro, DEVE listar as duas versões.
                                                            Origem: pessoa
  R6. QUANDO o roteiro é editado depois, DEVE manter os vídeos já prontos.
                                                            Origem: suposição do agente
  R6. QUANDO apaga uma versão, DEVE remover só o arquivo dela.
                                                            Origem: derivado de R6
  R7. QUANDO reinicia durante uma geração, DEVE marcar falhou e continuar a
      fila.                                                 Origem: suposição do agente
  R8. QUANDO uma entrada é removida, DEVE deixar de valer nas próximas gerações.
                                                            Origem: suposição do agente

Fora de escopo
  Publicar no YouTube, agendar, cancelar uma geração em andamento, gerar em
  paralelo.

Pare e pergunte antes de
  Apagar arquivo sem pedido da pessoa ou mudar o formato de dados/.

Aprovado por: Fabiogsrj 27/12
