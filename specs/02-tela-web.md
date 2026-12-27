# Tela web de roteiros

Objetivo
  Criar, revisar e aprovar roteiros no navegador, só no próprio computador.

Regras
  R1. A página inicial separa rascunhos e aprovados; arquivados ficam numa aba
      à parte.
  R2. Pela tela se cria, edita, arquiva e desarquiva, seguindo a spec 1.
  R3. Ao digitar, a tela mostra palavras e duração estimada; acima de 150
      palavras o contador fica vermelho.
  R4. Só se aprova pela tela de revisão, que lista as frases numeradas como
      serão narradas.
  R5. Se o roteiro mudou depois de aberta a revisão, a aprovação é recusada.
  R6. O sistema só aceita acesso do próprio computador e recusa envios vindos
      de outros sites.
  R7. Título e texto aparecem como texto puro, mesmo que contenham HTML.

Critérios de aceitação
  R1. QUANDO há um roteiro de cada estado, DEVE listar o arquivado só na aba
      de arquivados.                                        Origem: pessoa
  R2. QUANDO salva sem título, DEVE mostrar o erro e manter o que foi digitado.
                                                            Origem: suposição do agente
  R3. QUANDO o texto tem 151 palavras, DEVE mostrar o contador em vermelho.
                                                            Origem: pessoa
  R4. QUANDO abre a revisão, DEVE mostrar as frases numeradas e o botão Aprovar.
                                                            Origem: pessoa
  R4. QUANDO o roteiro passa de 150 palavras, DEVE mostrar o motivo e não
      permitir aprovar.                                     Origem: derivado de R4
  R5. QUANDO é editado em outra aba antes do Aprovar, DEVE recusar.
                                                            Origem: suposição do agente
  R6. QUANDO um envio vem de outro site, DEVE recusar.      Origem: suposição do agente
  R7. QUANDO o título é "<script>", DEVE exibir o texto sem executar.
                                                            Origem: suposição do agente

Fora de escopo
  Login, acesso pela rede, pautas, narração, vídeo, design elaborado.

Pare e pergunte antes de
  Expor o sistema fora do próprio computador ou mudar o formato de dados/.

Aprovado por: Fabiogsrj 26/12
