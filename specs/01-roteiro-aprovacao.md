# Roteiro e aprovação

Objetivo
  Guardar roteiros de Shorts e só liberar para produção os aprovados.

Regras
  R1. Um roteiro tem título e texto corrido, ambos obrigatórios; título com até
      100 caracteres. Pode ter um link de fonte, opcional.
  R2. O sistema divide o texto em frases ao fim de `.`, `!`, `?` seguido de
      espaço, e em cada quebra de linha; frases vazias são ignoradas.
  R3. A duração é estimada a 150 palavras por 60 s. Acima de 150 palavras o
      roteiro pode ser salvo, mas não aprovado.
  R4. Os estados são rascunho, aprovado e arquivado; todo roteiro nasce rascunho.
  R5. Editar título ou texto de um roteiro aprovado volta para rascunho.
  R6. Rascunho ou aprovado pode ser arquivado; arquivado não é editado nem
      aprovado, e desarquivar volta para rascunho. Nada é excluído.
  R7. Os roteiros continuam disponíveis depois de reiniciar o sistema.

Critérios de aceitação
  R1. QUANDO falta título ou texto, DEVE recusar.           Origem: derivado de R1
  R1. QUANDO o título tem 101 caracteres, DEVE recusar.     Origem: suposição do agente
  R2. QUANDO o texto é "Node 24 saiu. É LTS?\nSim!", DEVE gerar 3 frases.
                                                            Origem: suposição do agente
  R2. QUANDO o texto tem "3.5", DEVE manter na mesma frase. Origem: derivado de R2
  R3. QUANDO tem 150 palavras, DEVE permitir aprovar.       Origem: derivado de R3
  R3. QUANDO tem 151 palavras, DEVE salvar e recusar a aprovação.
                                                            Origem: pessoa
  R4. QUANDO um roteiro é criado, DEVE ficar em rascunho.   Origem: pessoa
  R5. QUANDO um aprovado é editado, DEVE voltar a rascunho. Origem: pessoa
  R6. QUANDO um arquivado é editado ou aprovado, DEVE recusar.
                                                            Origem: suposição do agente
  R6. QUANDO é desarquivado, DEVE voltar a rascunho.        Origem: pessoa
  R7. QUANDO o sistema reinicia, DEVE listar os roteiros com o mesmo estado.
                                                            Origem: suposição do agente

Fora de escopo
  Telas, narração, vídeo, pautas, exclusão, histórico de versões, usuários.

Pare e pergunte antes de
  Mudar o formato dos arquivos gravados em dados/ depois de existir roteiro real.

Aprovado por: Fabiogsrj 26/12 
