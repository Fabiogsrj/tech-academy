# Envio para o YouTube

Objetivo
  Enviar um vídeo pronto para o canal da pessoa, como privado, pela tela.

Regras
  R1. A pessoa conecta o canal pela tela, na página de autorização do Google. O
      sistema pede só a permissão de enviar vídeos (youtube.upload).
  R2. A credencial do aplicativo é colocada pela pessoa em
      dados/youtube/cliente.json. A autorização fica em dados/youtube/, legível
      só pelo dono, e não aparece na tela, em log nem no repositório.
  R3. Só vídeo pronto é enviado, pelo botão "Enviar ao YouTube", depois de uma
      tela de confirmação com título e descrição. Nada é enviado sozinho.
  R4. Todo envio é privado. A pessoa publica no YouTube Studio.
  R5. O título é o título do roteiro, sem crases. A descrição é o texto do
      roteiro, sem crases, seguido de "Fonte: <link>" se houver.
  R6. O vídeo usa o título e o texto com que foi gerado, mesmo que o roteiro
      seja editado depois.
  R7. O envio declara que o vídeo não é para crianças e que não tem conteúdo
      sintético realista.
  R8. A tela mostra: enviando, enviado (com o link no YouTube Studio) ou falhou
      (com o motivo). Nada é reenviado sozinho.
  R9. Enviar de novo um vídeo já enviado exige confirmar que cria outra cópia.
  R10. Autorização ausente ou vencida leva a pessoa a conectar de novo.
  R11. Pela tela se desconecta o canal, o que apaga a autorização guardada.

Critérios de aceitação
  R1. QUANDO a resposta de autorização não corresponde ao pedido feito, DEVE
      recusar.                                              Origem: suposição do agente
  R3. QUANDO o vídeo não está pronto, DEVE não permitir enviar.
                                                            Origem: derivado de R3
  R4. QUANDO um vídeo é enviado, DEVE pedir visibilidade privada.
                                                            Origem: pessoa
  R5. QUANDO o roteiro tem fonte, DEVE terminar a descrição com "Fonte: <link>".
                                                            Origem: suposição do agente
  R5. QUANDO o título ou o texto tem "<" ou ">", DEVE removê-los.
                                                            Origem: suposição do agente
  R6. QUANDO o roteiro é editado depois do vídeo, DEVE enviar o conteúdo antigo.
                                                            Origem: derivado de R6
  R8. QUANDO o YouTube recusa o envio, DEVE mostrar falhou com o motivo.
                                                            Origem: derivado de R8
  R8. QUANDO o sistema reinicia durante um envio, DEVE mostrar falhou e avisar
      para conferir o canal antes de tentar de novo.        Origem: suposição do agente
  R10. QUANDO o Google recusa a autorização guardada, DEVE pedir para conectar.
                                                            Origem: derivado de R10
  Os testes usam um YouTube de mentira, sem rede. O envio real é conferido por
  uma pessoa.                                               Origem: derivado

Fora de escopo
  Publicar, agendar, miniatura, tags, playlist, editar ou apagar no YouTube,
  mais de um canal.

Pare e pergunte antes de
  Pedir outra permissão ao Google, usar biblioteca nova ou mudar o formato de
  dados/ além de acrescentar os dados do envio.

Aprovado por: Fabiogsrj 28/12
