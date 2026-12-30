# Visual da tela

Objetivo
  Deixar a tela do sistema mais bonita e fácil de usar, sem perder nenhuma
  função.

Regras
  R1. Tema escuro com as cores dos vídeos: fundo #0d1117, caixas #161b22, texto
      #e6edf3 e destaque #3fb950.
  R2. Menu lateral com todas as páginas de hoje, marcando a atual. Em tela
      estreita, o menu vai para o topo.
  R3. Cada roteiro é um cartão com título, tenant e canal, número de palavras,
      duração estimada (como no formulário), estado e quantos vídeos tem e
      quantos foram para o YouTube.
  R4. Cada cartão tem um botão principal: "Revisar" no rascunho e "Gerar vídeo"
      no aprovado. "Gerar vídeo" abre a página de vídeos do roteiro, onde se
      escolhe a voz: não gera nada sozinho.
  R5. As outras páginas seguem o mesmo estilo, com as mesmas ações.
  R6. Estado e erro aparecem escritos, não só pela cor.
  R7. Nada é carregado da internet, e as proteções da tela não mudam.

Critérios de aceitação
  R2. QUANDO uma página abre, DEVE marcar no menu a seção atual.
                                                            Origem: derivado de R2
  R3. QUANDO um roteiro tem 2 vídeos e 1 enviado, DEVE mostrar os dois números.
                                                            Origem: suposição do agente
  R4. QUANDO o roteiro é rascunho, DEVE destacar "Revisar" e não oferecer gerar
      vídeo.                                                Origem: derivado de R4
  R4. QUANDO o roteiro é aprovado, DEVE destacar "Gerar vídeo".
                                                            Origem: pessoa
  A aparência, também em tela estreita, é conferida por uma pessoa.
                                                            Origem: derivado

Testes de aceitação existentes
  Autorizado alterar os das specs 2, 6, 10, 11 e 12, só para refletir textos e
  estrutura novos das páginas. Cada teste continua verificando o mesmo
  comportamento; nenhum é apagado nem desativado.

Fora de escopo
  Tema claro, temas de vídeo, função nova além das regras acima, mostrar a
  imagem da logo.

Pare e pergunte antes de
  Usar biblioteca nova, afrouxar a política de segurança da tela ou tirar uma
  ação que existe hoje.

Aprovado por: Fabiogsrj 30/12
