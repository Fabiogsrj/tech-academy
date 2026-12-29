# Tenants e canais

Objetivo
  Separar o conteúdo por marca ou cliente (tenant), cada um com um ou mais
  canais do YouTube. O sistema continua de uma pessoa só, sem login.

Regras
  R1. Pela tela se cria e renomeia tenant e canal. Um tenant tem um ou mais
      canais. O nome é obrigatório, com até 60 caracteres.
  R2. Nomes de tenant não se repetem, nem de canal dentro do mesmo tenant.
  R3. Todo roteiro pertence a um canal, escolhido ao criar.
  R4. Trocar o canal de um roteiro conta como edição: o aprovado volta a
      rascunho.
  R5. A lista de roteiros mostra tenant e canal e pode ser filtrada por eles.
  R6. Cada canal tem a sua autorização do YouTube, conectada e desconectada
      separadamente. A credencial do aplicativo é uma só.
  R7. O vídeo guarda o canal com que foi gerado e é enviado para ele, mesmo que
      o roteiro mude de canal depois.
  R8. A confirmação de envio mostra o tenant e o canal.
  R9. A tela de conexão avisa que o sistema não consegue conferir qual canal do
      YouTube foi autorizado: a pessoa confere no primeiro envio.
  R10. O que já existe vai para o tenant "Padrão", canal "Padrão": roteiros,
      vídeos e a autorização do YouTube.
  R11. Não se apaga tenant nem canal.

Critérios de aceitação
  R1. QUANDO o nome está vazio ou passa de 60 caracteres, DEVE recusar.
                                                            Origem: suposição do agente
  R2. QUANDO o nome já existe, sem diferenciar maiúsculas, DEVE recusar.
                                                            Origem: suposição do agente
  R3. QUANDO o roteiro é criado sem canal, DEVE recusar.    Origem: pessoa
  R4. QUANDO o canal de um roteiro aprovado é trocado, DEVE voltar a rascunho.
                                                            Origem: suposição do agente
  R6. QUANDO um canal é desconectado, DEVE manter a conexão dos outros.
                                                            Origem: derivado de R6
  R7. QUANDO o canal do vídeo não está conectado, DEVE pedir para conectar esse
      canal, sem enviar por outro.                          Origem: derivado de R7
  R10. QUANDO o sistema sobe com dados antigos, DEVE mantê-los, agora no canal
      "Padrão", sem pedir nova autorização.                 Origem: suposição do agente

Testes de aceitação existentes
  Autorizado alterar os das specs 1, 2, 6 e 10, só para incluir o canal. Cada
  teste continua verificando o mesmo comportamento; nenhum é apagado nem
  desativado.

Fora de escopo
  Login e usuários, publicar o sistema na internet, apagar ou arquivar tenant e
  canal, voz ou motor por canal.

Pare e pergunte antes de
  Pedir outra permissão ao Google, usar biblioteca nova ou descartar qualquer
  dado antigo.

Aprovado por: Fabiogsrj 28/12
