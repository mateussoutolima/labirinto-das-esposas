# Diário do projeto

Registro do que mudou, do que foi decidido e do que falta. A entrada mais nova vem primeiro.
Não escreva aqui perguntas, respostas ou surpresas do jogo: o repositório é público.

## 05/12/2026

### Feito
- Entrevista e jornada do Nego; jornadas do Castelo (PR #4) e do Jureg (antiga vaga do Shrek).
- Retratos dos maridos em `fotos/`. Na luta, o marido aparece recortado do fundo e maior.
- Seis ataques novos das esposas, cada um com um efeito próprio (`MOVES` em `src/ui.js`).
- Mensagem do ataque do marido fica mais tempo na tela.
- Música dos créditos começa quando o primeiro time vence.
- Tochas no chão (hoje 12). A última ajuda traz os maridos que faltam, sem abrir a saída.
- Desafios de busca (`obstaculo.buscar`): os gatos do Jureg, o achado do Sulei e os cachorros do Kitcao.
- Correção: com três obstáculos no mesmo time, um marido podia ficar fora do labirinto
  (`Maze.generatePair`).
- Boneco do Nego mais magro no mapa e boneco novo do Jureg.
- PR #5 com a última leva, já com merge.
- Jornada do Kitcao (vaga 6, antes chamada de Rike), com boneco próprio.
- Correção: os dois labirintos tinham ficado sem pedra no caminho. Agora ambos têm pedra e
  picareta no chão, perto dela; a picareta é usada com o botão A, com animação.
- PRs #6 (Kitcao, journal e `CLAUDE.md`) e #7 (pedra e picareta) com merge: estão no ar.
- Simulação de duração e de todas as divisões de times (resultado em "Equilíbrio").
- Os times passam a se chamar Time A e Time B, e o título mostra as esposas de cada lado (campo
  `esposa` no arquivo de cada marido), para cada grupo pegar o controle certo.
- Revisão adversarial feita e os 8 problemas corrigidos: mago podia nascer sobre a picareta; não
  dava para começar outra partida sem recarregar; Esc encerrava com um toque; controle que
  desconectava trocava o outro de time; o time que perdia pulava os créditos; festa no passo da
  saída travava o final; placar do celular não cabia. Ainda sem teste com controles reais.
- Jornada completa do Sulei, com boneco próprio. O desafio de busca foi mantido. Na simulação, os
  dois times ficaram parelhos (~16 min cada), mais que o horário da última ajuda.
- Frase do começo da luta trocada. Times redivididos (ver "Decisões").
- PR #9 com merge. Pausa: Start (+), Esc ou o botão Pausa do celular; dá para continuar ou
  voltar ao título. O jogo passa a se chamar "Caça ao Marido" (o repositório mantém o nome
  antigo), e o fundo do título mostra ferramentas e itens do jogo no lugar dos corações.
- As telas de título passam a mostrar a legenda dos botões usados na partida.

### Decisões
- Três maridos por time. Time A: Nego, Bruno, Castelo. Time B: Jureg, Kitcao, Sulei. Foi a
  divisão mais justa entre as 10 possíveis na simulação (A vence ~52%; a anterior dava ~37%).
- Marido 4 (jornada genérica) fora do jogo.
- A partida pode ir até uns 20 minutos se for preciso, mas a preferência é equilibrar pela
  composição dos times.
- A pedra e a picareta existem nos dois labirintos e têm de ser fáceis de achar.
- A cada entrevista, sugerir desafios para o labirinto a partir das respostas.
- Mudanças entram por branch e PR. Parte do trabalho deste dia foi direto para a `main`, antes
  desse combinado.

### Equilíbrio (simulação, com estimativas de tempo de leitura ainda não testadas)
- As aventuras prontas levam de 4 a 5 min cada, bem mais que o previsto, e são o que mais pesa.
  Procurar itens quase não pesa; os obstáculos somam pouco mais de 1 min por time.
- Com a jornada curta do Sulei, nenhuma divisão de times fica justa.
- Com a jornada dele do tamanho das outras, a divisão mais parelha era Nego, Jureg, Sulei contra
  Bruno, Castelo, Kitcao; a atual também ficava razoável.
- Com a pedra e a picareta no chão e a jornada completa do Sulei, refeita a simulação das 10
  divisões; a escolhida dá ~16 min para cada time. Em quase metade das partidas a diferença
  entre os times fica abaixo de 30 s.
- A última ajuda dispara aos 14,5 min (`regras.ajudas`). Proposta não aplicada: 16 / 17,5 / 19.

### Falta
- [ ] Sulei jogar a própria fase e aprovar.
- [ ] Confirmar as cores dos dois cachorros do Kitcao e as falas do desafio dele.
- [ ] Rever o equilíbrio e os times (ver "Equilíbrio").
- [ ] Decidir: adiar as ajudas por tempo, encurtar as aventuras ou reduzir o labirinto.
- [ ] Testar com os controles reais a desconexão e a reconexão no meio da partida.
- [ ] Conferir no iPhone se as músicas tocadas sem um toque saem com som (suspeita da revisão).
- [ ] Abrir o arquivo de `dist/` direto do computador (sem servidor) antes da festa.
- [ ] Conferir se a animação da picareta aparece bem com a esposa virada para cima.
- [ ] Confirmar a cor do terceiro gato do Jureg e as falas dos dois desafios de busca.
- [ ] Castelo: o nome na tela mudou, mas os textos e o prêmio ainda usam o nome anterior.
- [ ] Jureg: uma pergunta cita um lugar na resposta e outro na mensagem de erro.
- [ ] Conferir se `joao.png` é mesmo o Sulei e `heik.png` o Kitcao (ligação feita por dedução).
- [ ] Fotos de corpo inteiro para a luta (as atuais vão só até a cintura).
- [ ] Jogar uma partida inteira com os controles, som e vibração; recalibrar `HUMANO` em
  `tools/duracao.js`.
- [ ] Testar no celular, em especial a música na hora da vitória no iPhone.
- [ ] Decidir se o repositório e o jogo online ficam públicos até a festa.
