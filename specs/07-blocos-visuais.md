# Ilustrações do motor de tecnologia

Objetivo
  Mostrar, em cada frase, um desenho animado que acompanhe o que está sendo
  falado, para qualquer assunto, sem IA.

Regras
  R1. Cada frase tem um bloco visual, na tela enquanto ela é narrada.
  R2. O bloco tem um ícone e, conforme a frase, um texto. Frase com código entre
      crases mostra só o código, como na spec 5.
  R3. Os ícones são os da biblioteca Lucide (lucide-static 1.96.0, licença ISC),
      instalada no projeto. Nada é baixado ao gerar o vídeo.
  R4. O ícone é escolhido por uma tabela "palavra → ícone" do projeto, por
      palavra inteira, sem diferenciar maiúsculas. Vale a primeira palavra da
      frase que estiver na tabela.
  R5. Sem palavra na tabela, mostra o ícone de terminal.
  R6. Texto do bloco, o primeiro que servir:
      a) comparação ("A versus B", "A vs B", "A em vez de B"): os dois lados,
         com até 3 palavras cada;
      b) número: a quantidade em algarismos, ou com "mil", "milhão", "milhões",
         "bilhão" ou "bilhões"; havendo mais de uma, a última;
      c) lista: 3 ou mais itens de até 3 palavras cada, separados por vírgula ou
         "e", um por linha, um de cada vez;
      d) nome próprio que não começa a frase (ex.: "Merge Sort").
      Se nada servir, mostra só o ícone.
  R7. O ícone se desenha traço a traço, em verde, no estilo terminal da spec 5.
      O bloco não cobre o título, a legenda nem as bordas dos botões do YouTube.
  R8. O mesmo roteiro gera sempre os mesmos blocos. Roteiro, narração e legendas
      não mudam.

Critérios de aceitação
  R1. QUANDO há 3 frases, DEVE planejar 3 blocos, cada um nos quadros da sua
      frase.                                                Origem: derivado de R1
  R2. QUANDO a frase tem código, DEVE mostrar o código, sem ícone.
                                                            Origem: suposição do agente
  R4. QUANDO a frase é "Depois divide a lista.", DEVE mostrar o ícone de
      "divide".                                             Origem: suposição do agente
  R4. QUANDO a tabela cita um ícone que não existe na biblioteca, o teste DEVE
      falhar.                                               Origem: derivado de R3
  R4. A tabela DEVE ter ao menos 100 palavras comuns de tecnologia, incluindo
      computador, número, lista, divide, junta, compara, troca, repete, rápido,
      lento, código, dados, rede, servidor e erro.          Origem: suposição do agente
  R5. QUANDO nenhuma palavra está na tabela, DEVE mostrar o terminal.
                                                            Origem: suposição do agente
  R6. QUANDO a frase é "Use fila em vez de pilha.", DEVE mostrar "fila" e
      "pilha" lado a lado.                                  Origem: suposição do agente
  R6. QUANDO a frase é "Com um milhão de itens, são cerca de quinhentos bilhões
      de comparações.", DEVE destacar "quinhentos bilhões".
                                                            Origem: suposição do agente
  R6. QUANDO a frase é "Depois repete, compara e troca.", DEVE listar 3 itens.
                                                            Origem: suposição do agente
  R6. QUANDO a frase é "Python, por exemplo, já usa o Timsort, que combina
      duas dessas ideias.", DEVE não listar e mostrar "Timsort".
                                                            Origem: suposição do agente
  R6. QUANDO a frase é "Funciona, mas é muito lento.", DEVE mostrar só o ícone.
                                                            Origem: suposição do agente
  R8. QUANDO o mesmo roteiro é planejado duas vezes, DEVE dar o mesmo plano.
                                                            Origem: derivado de R8
  R7 e a combinação dos ícones com a fala são conferidas por uma pessoa
  assistindo ao vídeo.                                      Origem: derivado

Fora de escopo
  Fotos, outras bibliotecas de imagens, IA, animação específica de um algoritmo,
  música, escolher ícone ou editar a tabela pela tela.

Pare e pergunte antes de
  Trocar a biblioteca de ícones, usar outra imagem ou fonte, mudar o formato de
  dados/ ou mudar como a narração e as legendas funcionam.

Aprovado por: Fabiogsrj 27/12
