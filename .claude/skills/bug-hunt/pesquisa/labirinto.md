# Frente A: Labirinto (RPG de grade + geração chave-e-fechadura + corrida em tela dividida)

Pesquisa feita em 20/12/2026. Cada item traz: padrão, mecanismo (por que acontece), como detectar no
nosso jogo e fonte. Onde dá, a detecção aponta para código real (`src/world.js`, `src/ui.js`,
`src/input.js`, `src/maze.js`). Os itens marcados **[olhado no código]** foram conferidos rapidamente
contra o código atual; os demais são hipóteses para caçar.

## 1. Movimento em grade e entrada

### A1. Entrada aceita durante o passo (tween empilhado / passo duplo)
- **Mecanismo:** se a entrada é lida enquanto o tween do passo anterior ainda corre, cria-se um segundo
  tween para o mesmo sprite; a posição lógica (`px,py`) avança duas casas e o sprite fica entre elas, ou
  "teleporta" no fim. O conserto clássico é uma só trava "está andando" que bloqueia toda leitura.
- **No nosso caso [olhado no código]:** `World.update` sai com `if (this.moving) return`, mas *antes*
  disso roda `summon(g)` (só com `!this.moving`, ok) e o `heartbeat`. Outras coisas mexem no sprite da
  esposa sem passar pela trava: `swingPickaxe` faz um tween de "tranco" (`yoyo`) e no fim
  `setPosition(px, py)`; `teleportNear` faz `setPosition` direto. Se `teleportNear` ou o fim de
  `swingPickaxe` acontecer com um tween de passo ainda vivo (`moving === true`), o `onComplete` do passo
  antigo chama `arrived()` na casa nova.
- **Detectar:** grep por `setPosition(` e `tweens.add({ targets: this.player` em `world.js`; para cada
  um, conferir se `moving` é falso ou se o tween do player é morto (`killTweensOf(this.player)`).
  Teste no navegador: segurar direção e apertar A colado numa pedra com a picareta, 50 vezes; depois
  comparar `w.player.x` com `w.px*16+8`.
- **Fonte:** https://html5gamedevs.com/topic/22659-tweens-overlapping-bug ;
  https://forum.gdevelop.io/t/move-only-in-intersections-of-32px/31967

### A2. Duas direções no mesmo quadro: prioridade fixa e "direção que gruda"
- **Mecanismo:** cadeia `if/else if` de teclas faz a primeira da lista sempre vencer; com duas teclas
  apertadas, a esposa nunca vira para a segunda. No teclado compartilhado, limites de *rollover*
  (ghosting) podem engolir a terceira tecla, inclusive o A.
- **No nosso caso [olhado no código]:** `TeamInput.dir()` testa `up` > `down` > `left` > `right`. Quem
  segura "cima" e aperta "direita" para virar numa esquina continua subindo (contra a parede). Em
  Pokémon, a tecla mais recente vence.
- **Detectar:** teste de navegador: `keydown ArrowUp`, 200 ms, `keydown ArrowRight` sem soltar a
  primeira; esperar `facing === 'right'`. Para o rollover: no teclado real, segurar as duas direções de
  um time + A, e as do outro time + A, e ver na cena `controles` o que chega.
- **Fonte:** https://phaser.discourse.group/t/bizarre-keydown-behavior-bug/8603 ;
  https://forum.defold.com/t/space-key-not-being-detected-during-diagonal-up-left-movement/30275

### A3. Tecla "presa" depois de perder o foco (alt-tab, notificação, HDMI que troca de entrada)
- **Mecanismo:** o `keyup` ou a soltura do botão do controle acontece com a janela sem foco e nunca
  chega; o jogo acha que a direção continua apertada e a esposa anda sozinha. No Gamepad API, o objeto
  pode ficar congelado no último estado ao perder o foco.
- **Detectar:** grep em `src/input.js` por `blur` e `visibilitychange`: ambos deveriam limpar `held`,
  `tapped`, `vHeld`. Teste: segurar seta, trocar de aba, soltar, voltar; a esposa deve estar parada.
- **Fonte:** https://bugzilla.mozilla.org/show_bug.cgi?id=1058497 ;
  https://dev.to/trkb/the-javascript-gamepad-api-a-practical-guide-to-reading-controller-input-2lmc ;
  https://developer.mozilla.org/en-US/docs/Web/Guide/API/Gamepad

### A4. Mesmo aperto de A lido por duas cenas (UI e World) no mesmo quadro
- **Mecanismo:** quando uma caixa de diálogo fecha com A e a mudança de estado é vista no mesmo quadro,
  o mesmo `justDown('a')` também dispara a ação seguinte (falar de novo com quem está na frente, abrir o
  menu, avançar duas falas). Relatado em vários motores: "o diálogo registra o aperto anterior".
- **No nosso caso [olhado no código]:** a UI resolve `waiters` com `justDown('a')`; a World chama
  `interact()` com `justDown('a')` quando `ui.mode === 'explore'`. A Promise do `say` só continua como
  microtarefa, então hoje provavelmente a World só vê `explore` no quadro seguinte (quando `justDown`
  já é falso). Mas qualquer caminho síncrono que ponha `mode = 'explore'` dentro do `update` da UI, ou
  uma ordem de cenas `ui` antes de `world`, reabre o diálogo. Existe `engolir()`; conferir se é chamado
  em toda saída de diálogo, menu, quiz, luta e pausa.
- **Detectar:** teste de navegador: falar com a saída fechada (ou com o mago) e fechar com A segurado
  por 200 ms, 30 vezes; contar quantas vezes a fala reabre. Grep por `mode = 'explore'` em `ui.js` e
  checar se há `engolir()` por perto.
- **Fonte:** https://construct.net/en/forum/construct-2/beginners-questions-19/two-different-actions-key-119878 ;
  https://bitbucket.org/bbucklew/cavesofqud-public-issue-tracker/issues/12268/bugs-im-playing-with-an-xbox-controller

### A5. "Terminar de digitar" e "avançar" no mesmo botão
- **Mecanismo:** um aperto durante o efeito de máquina de escrever completa o texto *e* avança, e o
  jogador pula uma fala sem ler; ou o aperto segurado faz a fala piscar e repetir.
- **Detectar:** em `UI.type`, ver se o aperto que completa o texto é engolido antes de esperar o
  próximo. Teste: pergunta do quiz com texto longo, apertar A uma vez no meio da digitação: a fala tem
  que ficar na tela inteira, não sumir.
- **Fonte:** https://itch.io/post/1615153 ; https://forum.gdevelop.io/t/issue-with-show-the-full-text-auto-type-extension-solved/71927

## 2. Linha de visão e encontros

### A6. Visto durante um "estado especial" (Trainer-Fly)
- **Mecanismo:** no Pokémon da primeira geração, o treinador começa a "ver" a jogadora num quadro em que
  ela já abriu o menu ou usou Fly; o encontro fica pendente e é resolvido fora de contexto. A classe do
  bug: a checagem de visão roda num quadro em que outra transição já começou.
- **No nosso caso:** `arrived()` chama `spotted()` no `onComplete` do passo. Se no mesmo quadro abriu a
  pausa, a festa (`Disco.toggle`), uma ajuda (`checkHelp`) ou a vitória, `challenge` começa com o modo
  trocado. `challenge` checa `ui.mode !== 'explore'`, mas `arrived()` também pode chamar `ui.win()` e
  `pickBicho()` antes.
- **Detectar:** grep `arrived()` e listar tudo que pode mudar `ui.mode` no mesmo quadro. Teste: dar o
  último passo para dentro da visão de um marido e apertar Start/festa no mesmo quadro (keydown dos dois
  em sequência sem espera).
- **Fonte:** https://bulbapedia.bulbagarden.net/wiki/Trainer-Fly_glitch

### A7. Visão que "aponta para o lado errado" no primeiro quadro
- **Mecanismo:** Bulbapedia registra treinadores cuja visão aponta para o sul no primeiro quadro antes
  de corrigir a direção. Classe: o estado de direção é lido antes de ser inicializado.
- **No nosso caso:** `g.facing` é sorteado ou definido no `create`? Se um marido muda de direção (ou é
  reposicionado por `summon`/`teleportNear`), `spotted()` usa a direção velha.
- **Detectar:** varredura de sementes: para todo marido, `g.facing` definido e a primeira casa à frente
  passável (senão ele nunca vê ninguém e só é achado colando). Em nó: contar maridos cuja linha de
  visão tem 0 casas úteis.
- **Fonte:** https://bulbapedia.bulbagarden.net/wiki/Long-range_Trainer_glitch

### A8. Dois treinadores veem ao mesmo tempo
- **Mecanismo:** do Esmeralda em diante, dois treinadores que veem no mesmo quadro viram batalha dupla
  ou duas lutas seguidas; antes disso, só o primeiro da lista vale e o segundo pode "ver" no meio da
  primeira luta ou ficar num estado estranho.
- **No nosso caso [olhado no código]:** `spotted()` devolve o primeiro da lista; o segundo só é
  checado no próximo `arrived()`. Mas a esposa não anda durante a aventura, e ao voltar para `explore`
  ninguém chama `spotted()` de novo: o segundo marido que estava olhando para ela não a vê até ela dar
  um passo (e se o passo for para fora da linha, ele "deixa passar"). Pior: o marido 2 anda até a
  esposa pela linha reta; se o 1 (agora seguidor) ou um obstáculo estiver nessa linha, ele passa por
  cima (ver A10).
- **Detectar:** varredura de sementes: procurar casas visíveis por dois maridos ao mesmo tempo
  (cruzamento de linhas de visão); se existirem, testar no navegador parando nessa casa.
- **Fonte:** https://bulbapedia.bulbagarden.net/wiki/Double_Battle

### A9. Visão atravessa coisas que não são parede
- **Mecanismo:** a linha de visão só para em tiles marcados como bloqueio; objetos que vivem fora do
  mapa de tiles (NPCs, itens, obstáculos desenhados como sprite) não bloqueiam.
- **No nosso caso [olhado no código]:** `spotted()` só interrompe em `T.WALL` e `T.ROCK`. Obstáculos,
  magos, outros maridos, a saída e itens de busca não bloqueiam. Um marido pode "ver" a esposa através
  de um obstáculo que ela ainda não resolveu, e depois andar por cima dele (`challenge` move em linha
  reta sem checar `passable`).
- **Detectar:** varredura de sementes em nó: para cada marido, andar a linha de visão e registrar se
  passa por `obstacleAt`, outro marido, mago ou item. Qualquer ocorrência é um caso a corrigir
  (cortar a visão nesses pontos).
- **Fonte:** https://www.roguebasin.com/index.php/Comparative_study_of_field_of_view_algorithms_for_2D_grid_based_worlds

### A10. NPC que caminha até a jogadora sem checar o caminho
- **Mecanismo:** o "treinador anda até você" usa um passo guloso (dx, depois dy). Em linha reta e sem
  nada no meio funciona; com chamada vinda de outro lugar (encostado na diagonal, invocado por ajuda)
  ele atravessa parede ou fica em cima de alguém.
- **No nosso caso [olhado no código]:** `challenge` faz `while (dist > 1)` com `dirFromTo` e sem
  `passable`. Hoje as entradas são linha reta ou vizinho; `summon` põe o marido ao lado e pode cair
  numa casa ocupada por seguidor (`|| around[0]`), ficando dois sprites na mesma casa.
- **Detectar:** grep `dirFromTo(g` em `challenge`; teste nó/navegador: forçar `summon` com a esposa
  num corredor de largura 1 com 3 seguidores e conferir sobreposição (`followers.some(f => f.fx===g.x
  && f.fy===g.y)`).
- **Fonte:** https://www.gamerevolution.com/news/697973-pokemon-brilliant-diamond-shining-pearl-walking-bug-fix-get-unstuck

## 3. Seguidores em fila

### A11. Seguidor empurra ou prende a jogadora num beco
- **Mecanismo:** no Brilliant Diamond/Shining Pearl, o Pokémon que segue empurrou NPCs e fechou a
  jogadora num espaço sem saída. Classe: seguidores que ocupam casa e bloqueiam, ou que deslocam outros.
- **No nosso caso:** os seguidores não bloqueiam (andam no `trail`), o que evita a trava; o risco é
  inverso: seguidor visualmente em cima de obstáculo, mago, pedra quebrada ou saída, e jogadores achando
  que "não dá para passar". Também: depois de `teleportNear`, todos os seguidores empilham numa casa
  (`trail = []`).
- **Detectar:** teste de navegador: com 4 seguidores, entrar num beco de 1 casa e voltar; conferir que
  nenhum seguidor fica em `tileAt === T.WALL` e que a esposa sempre consegue sair.
- **Fonte:** https://www.gamerevolution.com/news/697973-pokemon-brilliant-diamond-shining-pearl-walking-bug-fix-get-unstuck

### A12. Fila mais comprida que o rastro guardado
- **Mecanismo:** o seguidor k vai para `trail[k]`; se o rastro é truncado em N e há mais de N
  seguidores, ou o rastro é zerado (teletransporte, ajuda), os últimos ficam parados para trás e depois
  "pulam".
- **No nosso caso [olhado no código]:** `trail.length` é limitado a 12; são no máximo 8 maridos, ok.
  Mas o `return` de `moveFollowers` quando `to` é igual à posição faz os de trás ficarem parados até o
  rastro crescer; depois de `teleportNear`, os 8 ficam num tile por 8 passos.
- **Detectar:** invariante em teste de navegador: após 20 passos sem teletransporte, seguidores em
  casas distintas e vizinhas em cadeia (distância de Manhattan 1 entre k e k+1).
- **Fonte:** https://lightrun.com/answers/annoraaq-grid-engine-creating-a-follower-after-using-setposition-lags-the-world

### A13. Profundidade (z-order) da fila errada nas viradas
- **Mecanismo:** profundidade fixa por índice faz o seguidor de trás aparecer por cima da esposa ao
  andar para baixo (deveria ordenar por y).
- **No nosso caso [olhado no código]:** `setDepth(4.5 - n*0.01)` fixo. Ao descer, o seguidor que vem de
  cima (y menor) é desenhado... abaixo, ok; ao subir, quem está embaixo (y maior) deveria cobrir e não
  cobre. Visual, não trava.
- **Detectar:** captura de tela andando para cima com 3 seguidores.
- **Fonte:** https://annoraaq.github.io/grid-engine/examples/crowd/index.html

## 4. Geração chave-e-fechadura

### A14. Chave atrás da própria fechadura (ou de uma fechadura posterior)
- **Mecanismo:** sem ordenar a colocação pela alcançabilidade, a chave (picareta, dono do obstáculo,
  item de busca) cai numa região que só abre com ela mesma ou com um obstáculo seguinte. Conserto
  clássico: flood-fill do início sem aquela fechadura e sortear a chave só nesse conjunto.
- **No nosso caso:** o CLAUDE.md já exige isso; o risco está em mudanças futuras (novos tipos de
  bloqueio, como mago ou item que ocupa casa e vira parede de fato).
- **Detectar:** varredura de sementes com *resolvedor*: simular a partida como busca em grafo de
  estados (posição alcançável + chaves obtidas), abrindo fechaduras na ordem em que ficam alcançáveis;
  exigir que todo marido, item e a saída sejam alcançados, para todas as escalações (cada marido em A,
  B, nos dois, fora) e todos os tamanhos. Também verificar que *objetos* que ocupam casa (mago, marido
  parado, item) nunca são o único caminho (articulação do grafo).
- **Fonte:** https://bugnet.io/blog/how-to-fix-key-and-door-progression-softlock-in-gen ;
  https://www.boristhebrave.com/2021/02/27/lock-and-key-dungeons

### A15. NPC ou objeto parado num gargalo (ponto de articulação)
- **Mecanismo:** um objeto que não se move (marido que ainda não viu ninguém, mago, item) num corredor
  de largura 1 vira uma parede que o gerador não sabia que existia. O "marido fora do labirinto" e o
  "mago sobre a picareta" do JOURNAL são dessa classe.
- **Detectar:** em nó, para cada semente, rodar flood-fill tratando *todas* as casas ocupadas por
  sprites como paredes (menos as que se resolvem ao interagir) e checar alcançabilidade; listar casas de
  articulação (Tarjan) e garantir que nenhum objeto parado esteja numa delas.
- **Fonte:** https://bugnet.io/blog/how-to-fix-procedural-dungeon-with-unreachable-rooms

### A16. Labirinto "falsamente complexo": um só caminho, becos sem motivo
- **Mecanismo:** labirinto perfeito (árvore) dá uma única rota real; os becos não guardam nada e os
  jogadores sentem que andar é perda de tempo. Dormans propõe ciclos para dar escolha e "atalhos de
  volta".
- **No nosso caso:** com maridos espalhados (`ESPACO`), voltar de um beco longo com a fila é o grosso
  do tempo. Métrica: fração dos passos da rota ótima que é ida-e-volta no mesmo corredor.
- **Detectar:** no `tools/duracao.js` ou num script novo: medir, por semente, o tamanho dos becos
  vazios (sem marido, item ou tocha) e o *backtracking* da rota ótima; alertar se um time tem muito
  mais volta que o outro.
- **Fonte:** https://www.boristhebrave.com/2021/04/10/dungeon-generation-in-unexplored/ ;
  https://gamedeveloper.com/design/unexplored-s-secret-cyclic-dungeon-generation-

### A17. Mesma planta, conteúdo diferente: injustiça entre os times
- **Mecanismo:** a planta é a mesma, mas cada time tem seus maridos; se o sorteio põe os de um time
  todos perto do início e os do outro longe, a corrida é decidida pelo gerador. Spelunky garante um
  caminho, não equilíbrio.
- **Detectar:** varredura de sementes em nó: para cada par (A, B), calcular a rota ótima de cada time
  (TSP aproximado: início, maridos em qualquer ordem respeitando obstáculos, saída) e rejeitar/registrar
  sementes com diferença acima de X%. O `duracao.js` dá médias; o que importa é a **distribuição da
  diferença por semente**.
- **Fonte:** https://amara.org/subtitles/p6MHlmreohsY/en-gb/1/download/How%20and%20Why%20Spelunky%20Makes%20its%20Own%20Levels%20%20Game%20Makers%20Toolkit.en-gb.txt ;
  https://grail.cs.washington.edu/wp-content/uploads/2015/08/smith2013qop.pdf

### A18. Sorteio não reprodutível
- **Mecanismo:** se algum sorteio usa `Math.random()` ou `Phaser.Math.Between` em vez do RNG com
  semente, dois labirintos "de mesma semente" divergem, e um bug da festa não se reproduz depois.
- **No nosso caso:** `breakRock` usa `Phaser.Math.Between` (só partícula, ok). Conferir `maze.js` e o
  `create` de `world.js` (direção dos maridos, posições de tochas e itens).
- **Detectar:** `grep -n "Math.random\|Phaser.Math.Between\|RND" src/maze.js src/world.js`; rodar a
  mesma semente duas vezes em processos separados e comparar um hash do labirinto.
- **Fonte:** https://bugnet.io/blog/bug-tracking-for-roguelike-games-with-procedural-generation

## 5. Escuridão e visão

### A19. Raio de luz que vaza pela parede ou esconde a casa vizinha
- **Mecanismo:** luz feita por máscara circular (não por campo de visão) mostra o corredor do outro
  lado de uma parede fina, entregando onde está o marido; luz por raycast tem artefatos nos cantos.
- **No nosso caso:** `this.dark` é um círculo que segue a esposa e escala com `visao`; a parede não
  corta a luz. Num labirinto de paredes de 1 tile, a esposa vê o corredor paralelo, e o radar visual
  fica mais forte do que o desenho previu.
- **Detectar:** captura de tela em cada nível de `visao`, contar quantas casas de *outros* corredores
  aparecem. Decisão de design, não bug, mas mexe na duração.
- **Fonte:** https://www.roguebasin.com/index.php/Comparative_study_of_field_of_view_algorithms_for_2D_grid_based_worlds ;
  https://tung.github.io/ruggrogue/source-code-guide/field-of-view.html

## 6. Estado entre partidas e cenas

### A20. Ouvintes e tweens que sobram ao voltar ao título
- **Mecanismo:** no Phaser, reiniciar a cena repete `create`; ouvintes postos em emissores de *outras*
  cenas, no `registry`, no `game.events`, em `window` ou em `Input` não são removidos no `shutdown` e se
  multiplicam a cada partida (som duplo, ação dupla, vazamento).
- **No nosso caso [olhado no código]:** `world.js` mata tweens no `shutdown`; conferir `ui.js`,
  `scenes-menu.js` (`Music`), `disco.js` e `input.js` por `.on(` sem `.off(`/`once('shutdown')`.
  Promises penduradas (`challenge`, `say`, `waiters`) de uma partida abandonada pela pausa podem
  continuar e mexer no estado da próxima.
- **Detectar:** grep `\.on('` e `addEventListener` fora de construtores; teste de navegador: jogar 3
  partidas seguidas voltando ao título pela pausa *no meio de um diálogo*; contar
  `game.events.listenerCount(...)` e conferir que `ui.waiters` começa vazio e que o diálogo antigo não
  reaparece.
- **Fonte:** https://phaser.discourse.group/t/safely-restarting-a-scene/11557 ;
  https://phaser.discourse.group/t/phaser-scene-is-creating-duplicate-emit-events-on-each-restart/12054

### A21. Async que acorda depois da vitória do outro time
- **Mecanismo:** sequências com `await` (o marido andando, a picareta, a aventura) não checam se a
  partida acabou ao acordar; depois do `Match.winner`, uma delas põe `mode = 'explore'` ou toca música.
- **No nosso caso [olhado no código]:** `swingPickaxe` termina com `if (this.ui.mode === 'busy')
  this.ui.mode = 'explore'`; `challenge` chama `Music.refresh` e `join` depois do `await`. O CLAUDE.md
  diz que `Music.refresh` não troca a faixa após a vitória, mas `join` → `refreshExit` ainda pode abrir
  a saída do perdedor.
- **Detectar:** teste de navegador: time B no meio de uma aventura, forçar `ui0.win()`; terminar a
  aventura de B; conferir que a tela de B continua congelada e que nada toca.
- **Fonte:** https://phaser.discourse.group/t/event-listeners-keep-executing-code-even-on-scene-change/10097

## 7. Ajudas por tempo (catch-up) e corrida

### A22. Ajuda que dispara sem o time "merecer" ou decide a corrida
- **Mecanismo:** catch-up visível e grande (casco azul, estrelas bônus do Mario Party) é lido como
  injusto pelo líder e pode decidir a partida por sorte; catch-up atrelado à posição deixa o líder
  sem resposta.
- **No nosso caso:** as ajudas são por *tempo*, iguais para os dois times, então não são rubber band de
  posição; mas `fatorAjudas` adia para o time com mais maridos, e `maridosVem` encerra a busca de quem
  está atrás. Risco: o time de trás recebe os maridos vindo e chega antes do líder que achou tudo a pé.
- **Detectar:** no `duracao.js`, registrar quantas vitórias aconteceram *depois* de `maridosVem` ligar
  para o vencedor e não para o perdedor, e o tempo entre as chegadas. Se a ajuda vira a ordem com
  frequência, limitar (ex.: a última ajuda só para o time que ainda não terminou e com a saída mais
  longe).
- **Fonte:** https://gamedeveloper.com/design/rubber-banding-as-a-design-requirement ;
  https://gamedeveloper.com/design/-sometimes-life-isn-t-fair-i-mario-kart-i-director-defends-blue-shell-game-design ;
  https://www.mariowiki.com/Bonus_Star

### A23. Ajuda que dispara no meio de uma transição
- **Mecanismo:** ajudas por tempo checadas a cada quadro podem cair exatamente quando o modo muda
  (fim de luta, abertura de diálogo), abrindo uma fala por cima da outra.
- **No nosso caso:** `checkHelp` roda no `update` da UI antes do teste de `waiters`; a regra é "só com
  o time andando". `summon` é chamado da World quando `!moving`, mas sem checar `ui.mode` diretamente
  (só via `update` que retorna se não for `explore`). Conferir que `checkHelp` olha `mode ===
  'explore'` *e* `!world.moving`.
- **Detectar:** teste de navegador: recuar `Match.startAt` para 1 s antes de cada ajuda enquanto o time
  está num diálogo, numa luta e no meio de um passo; a ajuda deve esperar.
- **Fonte:** https://bitbucket.org/bbucklew/cavesofqud-public-issue-tracker/issues/12268/bugs-im-playing-with-an-xbox-controller

### A24. Espiar a tela do outro (screen peeking) vira informação demais
- **Mecanismo:** em tela dividida, olhar a metade do outro é considerado trapaça, mas é inevitável;
  Screencheat transformou isso na mecânica. Se a planta é a mesma, o time que vê o outro achar um
  marido aprende onde está o seu (quando os maridos coincidem) ou qual galho é vazio.
- **No nosso caso:** a mesma planta mais maridos "nos dois" (sem `time`) na mesma posição dá ao time
  de trás um mapa de graça. Marcas visuais de um time na câmera do outro já quebraram antes.
- **Detectar:** varredura de sementes: para maridos que estão nos dois labirintos, eles ficam na
  mesma casa? Se sim, decidir se é intencional. Teste de navegador: conferir que tochas pegas,
  pedra quebrada e itens de um time não aparecem na outra metade.
- **Fonte:** https://en.wikipedia.org/wiki/Split_screen_(computing) ;
  https://pcgamer.com/screencheat-dev-how-to-make-invisible-kills-impactful

### A25. Texto na TV ilegível ou longo demais para leitura em grupo
- **Mecanismo:** texto pensado para monitor a 60 cm fica pequeno a 3 m; em tela dividida cada metade
  tem a metade da largura. Diretrizes de 10 pés pedem mínimo em torno de 28 px em 1080p e frases curtas.
- **Detectar:** script nó sobre `maridos/*.js` e `config.js`: medir o maior texto de pergunta, opção
  e fala em caracteres e em linhas da caixa (com a fonte e a largura reais da metade), e alertar acima
  de N linhas ou de opção que quebra. Teste de sofá: tirar foto da TV a 3 m.
- **Fonte:** https://devdocs.xbox.com/gaming/accessibility/xbox-accessibility-guidelines/101 ;
  https://bugnet.io/blog/subtitle-best-practices-for-games

## Melhorias de experiência (ideias, não bugs)

1. **Tecla mais recente vence na direção** (como Pokémon): guardar a ordem dos `keydown` e usar a
   última direção ainda apertada. Resolve A2 e deixa virar esquina natural.
   Fonte: https://forum.gdevelop.io/t/solved-how-do-i-manage-pressing-two-keys-at-same-time-in-top-down-movement/49887
2. **Buffer de um passo:** aceitar a direção apertada nos últimos ~80 ms do passo e encadear o próximo
   sem parar, para o andar não "travar" entre casas. Fonte:
   https://annoraaq.github.io/grid-engine/examples/queue-directions-movement/index.html
3. **Ciclos no labirinto** (dois caminhos entre salas importantes) para reduzir a volta com a fila e dar
   decisões de rota ao grupo. Fonte: https://www.boristhebrave.com/2021/04/10/dungeon-generation-in-unexplored/
4. **Becos com recompensa:** todo beco longo guarda algo (tocha, frase engraçada, item), para não
   punir a curiosidade. Fonte: https://www.boristhebrave.com/2021/02/27/lock-and-key-dungeons
5. **Ajudas proporcionais e visíveis:** anunciar a ajuda para os dois times ("o Time B ganhou a
   bússola") e dar ao líder algo também, para a ajuda não parecer casco azul. Fonte:
   https://gamedeveloper.com/design/the-value-of-rubber-banding-an-engagement-driver-
6. **Espiar como parte do jogo:** se a planta é a mesma, assumir isso e brincar (uma fala do tipo
   "não olhe a tela delas!"), ou espelhar o labirinto do Time B para atrapalhar a cópia direta sem
   mudar a dificuldade. Fonte: https://mcvuk.com/?p=69842
7. **Texto grande e curto por padrão:** no máximo 2 linhas por caixa em cada metade, quebrar perguntas
   longas em duas falas, e testar a 3 m. Fonte:
   https://kotaku.com/the-problems-with-illegible-text-in-video-games-and-som-1825018305
8. **Fila que se arruma sozinha:** depois de teletransporte, espalhar os seguidores no rastro
   simulado (casas atrás da esposa) em vez de empilhar. Fonte:
   https://annoraaq.github.io/grid-engine/examples/crowd/index.html
9. **Seed visível no fim da partida** (pequena, no placar) para reproduzir um labirinto que deu
   problema na festa. Fonte: https://bugnet.io/blog/bug-tracking-for-roguelike-games-with-procedural-generation
10. **Fuzzer de sementes no checar.js:** rodar milhares de sementes com o resolvedor de A14/A15 e o
    medidor de justiça de A17 antes de cada PR que mexe no gerador. Fonte:
    https://peer.asee.org/towards-fuzz-testing-a-procedurally-generated-video-game

## Prioridade sugerida para caçar já
1. A9/A10 (visão e caminhada atravessam obstáculos e seguidores): bug provável, fácil de varrer em nó.
2. A4/A5 (A lido duas vezes): teste rápido no navegador, impacto alto com convidados apertando sem parar.
3. A3 (tecla presa no foco): grep de 1 minuto.
4. A21 (async depois da vitória) e A20 (voltar ao título no meio de diálogo).
5. A17 (justiça por semente) e A22 (ajuda que inverte o resultado) no simulador.
6. A2 (prioridade fixa de direção): pequena, mas sentida por todo mundo.
