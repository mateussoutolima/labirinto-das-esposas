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
- Pedida uma revisão adversarial do jogo, ainda sem resultado.
- Os times passam a se chamar Time A e Time B, e o título mostra as esposas de cada lado (campo
  `esposa` no arquivo de cada marido), para cada grupo pegar o controle certo.

### Decisões
- Três maridos por time. Time 1: Nego, Jureg, Castelo. Time 2: Bruno, Sulei, Kitcao.
- Marido 4 (jornada genérica) fora do jogo.
- A entrevista do Sulei vem depois; só então se revê o equilíbrio e a divisão dos times.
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
- Esses números são de antes da pedra com picareta no chão. Depois dela, a simulação deu ~16 min
  para o time 1 e ~15 min para o time 2. Rodar de novo com a jornada real do Sulei.
- A última ajuda dispara aos 14,5 min (`regras.ajudas`). Proposta não aplicada: 16 / 17,5 / 19.

### Falta
- [ ] Entrevistar o Sulei (jornada provisória, de uma pergunta).
- [ ] Confirmar as cores dos dois cachorros do Kitcao e as falas do desafio dele.
- [ ] Rever o equilíbrio e os times (ver "Equilíbrio").
- [ ] Decidir: adiar as ajudas por tempo, encurtar as aventuras ou reduzir o labirinto.
- [ ] Receber a revisão adversarial e corrigir o que for confirmado.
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
