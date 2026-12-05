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

### Decisões
- Três maridos por time. Time 1: Nego, Jureg, Castelo. Time 2: Bruno, Sulei, Kitcao.
- Marido 4 (jornada genérica) fora do jogo.
- As entrevistas de Sulei e Rike vêm depois; só então se revê o equilíbrio dos times.
- A cada entrevista, sugerir desafios para o labirinto a partir das respostas.
- Mudanças entram por branch e PR. Parte do trabalho deste dia foi direto para a `main`, antes
  desse combinado.

### Falta
- [ ] Entrevistar o Sulei (jornada provisória, de uma pergunta).
- [ ] Confirmar as cores dos dois cachorros do Kitcao e as falas do desafio dele.
- [ ] Rever o equilíbrio: na simulação, o time 1 leva ~16 min e o time 2 ~14 min.
- [ ] Confirmar a cor do terceiro gato do Jureg e as falas dos dois desafios de busca.
- [ ] Castelo: o nome na tela mudou, mas os textos e o prêmio ainda usam o nome anterior.
- [ ] Jureg: uma pergunta cita um lugar na resposta e outro na mensagem de erro.
- [ ] Conferir se `joao.png` é mesmo o Sulei e `heik.png` o Kitcao (ligação feita por dedução).
- [ ] Fotos de corpo inteiro para a luta (as atuais vão só até a cintura).
- [ ] Jogar uma partida inteira com os controles, som e vibração; recalibrar `HUMANO` em
  `tools/duracao.js`.
- [ ] Testar no celular, em especial a música na hora da vitória no iPhone.
- [ ] Decidir se o repositório e o jogo online ficam públicos até a festa.
