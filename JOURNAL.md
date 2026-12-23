# Diário do projeto

Registro do que mudou, do que foi decidido e do que falta. A entrada mais nova vem primeiro.
Não escreva aqui perguntas, respostas ou surpresas do jogo: o repositório é público.

## 23/12/2026 (maridos redesenhados, luta na praia, formação dos times e golpes próprios)

### Feito
- **Maridos redesenhados** a partir dos retratos, em todos os modos: rosto (`src/rostos.js`), boneco do mapa
  de 24 x 24 (`src/bonecos-mundo.js`) e lutador do Ringue. Golpes do Duelo e do Ringue conferidos um a um.
- **Ringue, cenário novo:** praia, com todos de sunga.
- **Formação dos times** no Labirinto e no Torneio: sorteio parelho (pela chance de vitória medida em
  simulação) ou um marido por vez. Com número ímpar, no Torneio quem sobra é o coringa dos dois times.
- **Golpes próprios no Ringue:** um por marido, com comando de jogo de luta (carga, meia-volta, botão
  repetido...). O comando aparece na escolha, embaixo do nome e na pausa.
- Cada etapa passou por um revisor adversarial, e no fim um bug hunt da branch inteira
  (`.claude/skills/bug-hunt/historico.md`). O mais importante: as travas contra aperto acidental ao abrir
  uma tela nunca tinham funcionado, em nenhum modo.

### Falta
- [ ] No ensaio, com os controles: os comandos dos golpes no direcional e no analógico, principalmente os de
  carga e a meia-volta.
- [ ] Decidir: a escalação avisa quando os times escolhidos à mão ficam desiguais na chance medida? Hoje ela
  só olha a quantidade de maridos e o tempo de trabalho.
- [ ] `tools/forca.js` de novo se mudarem jornadas, obstáculos, regras ou ajudas.

## 21/12/2026 (leva de correções e equilíbrio)

### Feito
- Tudo o que o primeiro bug hunt achou e propôs foi corrigido, e cada escolha de equilíbrio seguiu como
  outros jogos resolvem o mesmo problema. As referências estão no histórico da skill `bug-hunt`.
  Os números:
  - Duelo, quem começa vence: 56-61% → 49%.
  - Kite, Time A nos empates de quadro: 54% → 50%.
  - Labirinto, escalação padrão: 76% x 24% → 54% x 46%.
  - Mercado: o empate no caixa não depende mais do time.
- Bug grave achado no caminho e corrigido: o Mercado travava ao apertar B em quem não tem mania.
- Torneio: sobrevive ao F5, o Y não troca os lados durante ele, o desempate é anunciado e as
  instruções já vistas são puladas.
- Pausa: em todos os modos, só o time que pausou decide.
- O agito não conta no relógio, as músicas param com a aba escondida e o aviso de som não cobre mais
  nada.
- Três rodadas de revisão adversarial, até não sobrar achado; a suíte inteira está verde.

### Falta
- [ ] No ensaio, com os dois controles: dar F5 no torneio com os lados trocados, e clicar fora da
  janela com a partida rodando (`dia-da-festa.md`).

## 20/12/2026 (primeiro bug hunt)

### Feito
- Primeiro bug hunt completo com a skill `bug-hunt`: quatro revisores, testes no navegador e uma
  passada visual pelos cinco modos. Detalhes, reproduções e propostas em
  `.claude/skills/bug-hunt/historico.md`.
- Corrigidos: o torneio acabava com um B só no placar (agora pede B duas vezes); entrada (repetição de
  menu herdada, repetição automática do teclado, botões soltos ao fim do agito, direção mais recente
  vale); o A/B que fechava a pausa do Ringue virava golpe; visão do marido atravessando obstáculo;
  ajuda e agito no meio do passo; labirinto pequeno demais agora cresce; contador de aventura; pedra
  do Kite freando por quadro; escudo do Duelo; efeitos presos com som bloqueado; música que sobrava
  ao sair pela pausa; aba escondida andando o relógio.
- `tools/duracao.js`: o robô não fica mais parado esperando ajuda. Com 3 maridos por time, o
  vencedor chega em ~16 min (80% entre 15:11 e 17:35).
- Testes novos: `tools/entrada.js` e `tools/torneio.js`. A skill ganhou a seção visual do catálogo
  (11b) e o roteiro de passada visual.

### Falta
- [x] Decidir as propostas de equilíbrio, regra e visual (feito na leva de 21/12).

## 20/12/2026

### Feito
- Skill `bug-hunt` (`.claude/skills/bug-hunt/`): roteiro de caça a bugs e melhorias em 6 passos
  (escopo, varredura, catálogo, confirmar, relatório, registro), com um catálogo de ~80 classes de
  falha ligadas ao nosso código. Ele saiu de uma pesquisa em 7 frentes, guardada com as fontes em
  `pesquisa/`: bugs de Phaser e HTML5, jogos de festa em tela dividida, falhas por gênero e métodos de
  QA, buscas próprias para o Labirinto, os modos em tempo real e Duelo, Torneio e dia da festa, e as
  issues do repositório base (Monster Tamer).
- Ferramentas novas: `tools/varredura.js` (montagem, cheiros de bug e, com `--sim`, todos os
  simuladores), `tools/sementes.js` (milhares de labirintos jogados por um resolvedor com as regras do
  jogo; testado com erros plantados) e `tools/macaco.js` (teclas ao acaso no navegador, com medida de
  erros, travas e vazamentos).
- Primeira rodada das ferramentas: tudo ✓ e várias pistas anotadas em
  `.claude/skills/bug-hunt/historico.md`. Por exemplo, os efeitos tocados com o som bloqueado tocam
  todos juntos quando o som é liberado.

### Falta
- [ ] Rodar o primeiro bug hunt completo e verificar as pistas do histórico da skill.

## 12/12/2026

### Decidido
- Toda entrega passa por revisores adversariais (código e jogabilidade) antes do PR.
- Ringue: nada de clone de jogo comercial (personagens, golpes, cenários e sons são nossos); os
  repositórios de Street Fighter do GitHub não têm licença e usam arte da Capcom.

### Feito
- Novo modo **Ringue dos Maridos** (entrega 5 em `docs/MODOS.md`): luta de videogame em tempo real,
  um contra um, com barras de vida, relógio, rounds, pulo, agachar, defesa segurando para trás,
  soco, chute, agarrão, especiais por meia-lua ou pelo botão Especial e SUPER. Regras em
  `src/luta-regras.js` (simulador `node tools/luta.js`: lados 49% x 51%, rounds de ~36 s), lutadores
  desenhados de lado a partir do `visual` (`src/lutadores.js`), cinco cenários à escolha com torcida
  (`tools/luta_itens.py`). Os números foram comparados com o Sakuga-Engine (MIT); nada de jogo
  comercial foi usado.
- Revisão adversarial do Ringue (código e jogabilidade): corrigidos lutador preso no agarrão, agarrão
  tirando vida depois do TEMPO!, projétil congelado no fim do round, empates de 10 minutos (agora 60 s
  por round e empate não vale ponto), agarrão no vazio de longe, e o "só Especial" que vencia tudo
  (recarga do projétil pelo botão fácil).
- Mercado: cada time tem a sua lista de compras, sem nenhum produto em comum com a do outro, para um
  time não copiar o outro pela TV. A do Time B é escolhida com percurso parecido com o da do Time A
  (diferença mediana ~1%; no simulador, Time A x B sem mania fica entre 46% e 54%). O placar da lista
  de memória mostra a lista de cada time.

## 08/12/2026

### Feito
- Labirinto: os maridos com obstáculo caíam em salas vizinhas (em 76% dos labirintos, dois a 2 passos
  um do outro): o gerador bloqueava também os obstáculos anteriores e todos iam para o mesmo galho.
  Agora cada sala lateral prefere ficar longe a pé dos outros maridos (`ESPACO`); a menor distância
  entre dois maridos passou de 2 para ~70 passos (mediana) e 0 labirintos sem solução em 12 mil.
- Tamanho automático do labirinto pela escalação (`tamanhoLabirinto: 0`, `Maze.tamanhoPara`): 3
  maridos = 15 salas, +2 por marido a mais e +1 a cada 3 itens de busca. As ajudas esperam mais num
  time com mais maridos (`Maze.fatorAjudas`, 6 maridos = 1,5x). `duracao.js --times=...` simula outra
  escalação.
- Revisão adversária do torneio: no torneio, o Labirinto não mostra créditos nem toca a música deles;
  B/Esc e "Voltar" nas telas dos modos voltam ao placar do torneio (`Torneio.volta()`), não o encerram;
  placar em colunas com mais de 5 partidas; Mercado de memória com desempate de verdade (ou EMPATE) e
  "Não pagou a tempo"; Duelo sem pausa depois da vitória; no Kite e no Mercado, Start não larga
  mais sem os dois times prontos.
- Mercado: ânimo depois de uma mania subiu para 1,6x por 14 s (manias vencem 39% a 43%, antes 34% a 40%).

### Decidido
- A partida pode passar de 15 min: o teste real passou de 20 e agradou. Com 6 maridos por time, o
  simulador dá ~36 min (são 6 aventuras por time).
- Mercado: com a lista aberta o boneco fica parado; novo modo "lista de memória" com pontos (+1 da
  lista, -1 de fora, bônus de tempo calibrado no simulador) e placar no fim.
- Tela de comandos e objetivos antes de cada modo (`src/instrucoes.js`).
- Kite: só 2 cortes por corrida, alcance menor (110 px) e animação da tesourada.
- Modo Torneio: escolhe-se quantas partidas de cada jogo; placar entre as partidas, campeã no fim e
  desempate sorteado (`src/torneio.js`).
- Novo marido: Braulio (vaga 8), fora do labirinto por padrão, com obstáculo de cartas de Magic
  (`tools/magic_braulio.py`) e golpes próprios no Duelo.
- Bonecos por peças (`src/bonecos.js`): todos os maridos agora têm `visual: {...}` (cabelo, barba,
  óculos, chapéu, roupa e cores) desenhado na hora; os desenhos à mão antigos saíram.
- Página `editor/` com os maridos, o status de cada um (time, aventura, golpes do Duelo, mania do
  Mercado) e o editor do visual. Com `python3 tools/servidor.py`, salvar grava direto no arquivo do marido.
- Plano dos novos modos de jogo e o workflow de cada entrega em `docs/MODOS.md`.
- Entrega 1: tela de modos depois do carregamento (Labirinto, Duelo dos Maridos e Corrida de
  Kite; os dois últimos aparecem como "em breve"). No título do Labirinto, B ou Esc volta ao menu.
  O celular e o `?testar=` continuam indo direto ao Labirinto.
- Entrega 2: Duelo dos Maridos. Os times escolhem os maridos alternando (A, B, B, A, A, B; Y usa
  os times da festa) e lutam um time por vez, como no Pokémon, com golpes, efeitos e animações
  próprios de cada marido. Pausa com Esc/Start; no fim, revanche, nova escolha ou voltar aos modos.
- Boneco próprio do Castelo (`tools/boneco_castelo.py`), usado também no labirinto.
- Simulador do Duelo (`tools/duelo.js`): 1 contra 1 entre 44% e 56%, trios entre 47% e 52%.
- Entrega 3: Corrida de Kite. Cada time escolhe quem veleja (marido ou noiva) e as voltas (1 a 5);
  tela dividida com boias, ilha, pedras, águas-vivas, rajadas, arrancada e linha cortada (nadar até a
  pipa e amarrar). Simulador `tools/kite.js`: ~2 min 30 s com 3 voltas, 52% x 48% entre os lados.
- Entrega 4: Mercado. Cada time escolhe quem compra e o tamanho da lista (3 a 12); loja com layout
  de supermercado, 37 produtos desenhados (`tools/mercado_itens.py`), A pega e paga, B mostra a lista.
  Manias de alguns maridos com compensação. Simulador `tools/mercado.js`.
- Escalação dos maridos no Labirinto (`src/escalacao.js`): depois do título, na TV, os times põem
  cada marido no Time A, no Time B, nos dois ou fora; o labirinto é gerado com essa escolha, que fica
  lembrada entre as partidas. `time: 0` no arquivo do marido = fora por padrão. Conferido com milhares
  de sementes (3x3, 4x3, 1x6, 6x1, todos nos dois e celular): todos os maridos, obstáculos e itens
  presentes e sempre com solução.
- Revisão adversarial das entregas de hoje e correções: fechar a pausa com A ou B não age mais no
  jogo (`TeamInput.engolir`); Enter não escolhe pelo outro time no fim da corrida; empate no Duelo
  (os dois últimos caem juntos) não favorece mais um lado, e o golpe de vários acertos para quando o
  atacante cai; clique com a luta pausada não escolhe golpe; até 8 maridos cabem na escolha do Duelo;
  "testar controles" pelo título volta ao título; no Mercado, as marcas de um time não aparecem na
  câmera do outro.
- Corrida de Kite: pista fechada por paredões de pedra (corredor de 960 px em volta das boias, mar
  escuro fora dele, também no mapinha); mais águas-vivas e rajadas, todas dentro da pista; as
  águas-vivas vão devagar atrás de quem passa perto. Simulador: ~2 min 37 s com 3 voltas, 53% x 47%,
  ~28 águas-vivas e ~24 rajadas por corrida (antes ~10 e ~10).

### Decisões
- "Caça ao Marido" continua sendo o nome do jogo; o labirinto vira o modo "Labirinto".
- Cada modo fica no seu arquivo e se inscreve em `window.Modos`.
- Duelo: um time por vez (pedido do coordenador), não escolha simultânea.
- Corrida de Kite: cada time escolhe quem veleja (um marido ou a noiva) e o número de voltas.
- Especiais com usos limitados (2) e escudo que não repete seguido, para a cura não decidir a luta.
- Mercado: toda mania devolve parte do atraso (ânimo ou pista), para ser engraçada sem decidir.

### Falta
- [ ] Foto do Braulio em `fotos/` (de frente, fundo liso) e `foto:` no arquivo dele.
- [ ] Conferir os bonecos por peças com os maridos e ajustar pela página `editor/`.
- [ ] Jogar a Corrida de Kite com os controles de verdade: curva, velocidade e alcance do corte.
- [ ] Jogar o Duelo com os controles de verdade e ver se o ritmo (umas 46 vezes por luta) agrada.
- [ ] Jogar o Mercado de verdade e recalibrar o tempo de procura do simulador.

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
- PRs #8 (Times A e B), #9 (correções, Sulei e times novos) e #10 (pausa, nome e título) com
  merge: está tudo no ar.
- Pausa: Start (+), Esc ou o botão Pausa do celular; dá para continuar ou
  voltar ao título. O jogo passa a se chamar "Caça ao Marido" (o repositório mantém o nome
  antigo), e o fundo do título mostra ferramentas e itens do jogo no lugar dos corações.
- As telas de título passam a mostrar a legenda dos botões usados na partida.
- Esc segurado por 2 s deu lugar à pausa, que pede uma escolha antes de sair.

### Decisões
- Três maridos por time. Time A: Nego, Bruno, Castelo. Time B: Jureg, Kitcao, Sulei. Foi a
  divisão mais justa entre as 10 possíveis na simulação (A vence ~52%; a anterior dava ~37%).
- Marido 4 (jornada genérica) fora do jogo.
- A partida pode ir até uns 20 minutos se for preciso, mas a preferência é equilibrar pela
  composição dos times.
- A pedra e a picareta existem nos dois labirintos e têm de ser fáceis de achar.
- A cada entrevista, sugerir desafios para o labirinto a partir das respostas.
- O nome do jogo é "Caça ao Marido"; o repositório e a pasta mantêm o nome antigo.
- A legenda do título pode citar o botão do agito, mas sem dizer o que ele faz.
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
- [ ] Sulei jogar a própria fase e aprovar; um trecho dela pode não servir num repositório público.
- [ ] Desafio extra do Sulei (sugestões: procurar a Mia ou o kite), se ele quiser.
- [ ] Testar a pausa com os controles de verdade (Start).
- [ ] Decidir se a tela final também troca os corações por itens do jogo.
- [ ] Confirmar as cores dos dois cachorros do Kitcao e as falas do desafio dele.
- [ ] Decidir: adiar as ajudas por tempo, encurtar as aventuras ou reduzir o labirinto.
- [ ] Testar com os controles reais a desconexão e a reconexão no meio da partida.
- [ ] Conferir no iPhone se as músicas tocadas sem um toque saem com som (suspeita da revisão).
- [ ] Abrir o arquivo de `dist/` direto do computador (sem servidor) antes da festa.
- [ ] Conferir se a animação da picareta aparece bem com a esposa virada para cima.
- [ ] Confirmar a cor do terceiro gato do Jureg e as falas dos dois desafios de busca.
- [ ] Castelo: o nome na tela mudou, mas os textos e o prêmio ainda usam o nome anterior.
- [ ] Jureg: uma pergunta cita um lugar na resposta e outro na mensagem de erro.
- [ ] Conferir se `heik.png` é mesmo o Kitcao; o Sulei vai mandar uma foto do rosto (hoje é
  `joao.png`, que bate com a descrição dele).
- [ ] Fotos de corpo inteiro para a luta (as atuais vão só até a cintura).
- [ ] Jogar uma partida inteira com os controles, som e vibração; recalibrar `HUMANO` em
  `tools/duracao.js`.
- [ ] Testar no celular, em especial a música na hora da vitória no iPhone.
- [ ] Decidir se o repositório e o jogo online ficam públicos até a festa.
