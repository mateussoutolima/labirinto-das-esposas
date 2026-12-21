# Pesquisa: onde jogos de festa / sofá / multijogador local falham (para uma skill de caça a bugs)

Ângulo: multijogador local (tela dividida, controles por time, teclado compartilhado, celular com
botões na tela), jogos de festa (Mario Party, Overcooked, Ultimate Chicken Horse, Jackbox, jogos de
game jam). Cada item tem: **padrão**, **por que acontece**, **como detectar/testar**, **fonte**.
Itens marcados "(prática)" são heurística de QA sem fonte específica encontrada; o resto cita a fonte.

Observação sobre as fontes: boa parte vem de fóruns, changelogs e reviews (opinião/relato), não de
estudos. Os changelogs do Ultimate Chicken Horse foram o melhor "catálogo" real de bugs de partida
local que encontrei.

---

## A. Entrada e controles

### A1. Controle não aparece até alguém apertar um botão
- **Padrão:** na abertura da página, `navigator.getGamepads()` devolve só `null` e
  `gamepadconnected` não dispara, mesmo com o controle ligado. O jogo conclui "sem controle" e
  liga o teclado, ou a tela de controles mostra zero controles.
- **Por quê:** proteção contra fingerprinting: o navegador só expõe o controle depois de um botão
  (Safari: só botão; Chromium: botão ou eixo) com a página em foco.
- **Testar:** recarregar a página com os dois controles já ligados e *não* tocar neles; ver o que
  o título/tela de controles diz. Depois apertar só no controle 2 primeiro e ver se ele vira o
  "controle 1". Testar no Safari e no Chrome.
- **Fontes:** https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API ;
  https://bugs.webkit.org/show_bug.cgi?id=284375 ; https://bugzilla.mozilla.org/show_bug.cgi?id=1084610

### A2. Times trocam de controle conforme a ordem em que foram ligados / apertados
- **Padrão:** o "controle 0" é quem apertou primeiro, não quem está sentado à esquerda. Time A
  passa a controlar a metade do Time B.
- **Por quê:** o índice do Gamepad é atribuído por ordem de chegada; jogos que mapeiam time =
  `pad.index` herdam isso. Um dev relata "sempre atribui o primeiro controle ao jogador 1".
- **Testar:** ligar/acordar os controles na ordem inversa; conferir qual metade da tela anda. Deve
  existir um jeito visível de saber/trocar quem é quem (tela de controles, "aperte A para entrar").
- **Fontes:** https://itch.io/t/1311126/title-screen-auto-assigns-controllers ;
  https://www.construct.net/en/forum/construct-2/how-do-i-18/reconnecting-gamepads-82137

### A3. Desconectar e reconectar no meio da partida
- **Padrão:** o controle de um time cai (bateria, Bluetooth) e volta com outro índice, controla o
  time errado, ou fica "morto"; num caso relatado, o controle que sobrou passou a responder pelos
  dois índices.
- **Por quê:** o comportamento de índice após desconexão era indefinido no spec e varia por
  navegador/SO; bug do Firefox no macOS mandava o índice errado após desconexão.
- **Testar:** no meio de uma luta e no meio de um diálogo, desligar o controle do Time A, esperar,
  religar. Fazer o mesmo com o Time B ligado o tempo todo. Ver: o time certo volta a controlar? o
  outro time não ganhou controle duplo? a partida pausa ou avisa?
- **Fontes:** https://bugzilla.mozilla.org/show_bug.cgi?id=1237896 ;
  https://www.w3.org/Bugs/Public/show_bug.cgi?id=17309 ;
  https://community.monogame.net/t/gamepad-index-becomes-incorrect-after-disconnecting-another-gamepad-whose-index-was-lower-and-was-connected-first/11205

### A4. Mapeamento de botões diferente entre controles (D-pad como eixo, botões fora do padrão)
- **Padrão:** num controle genérico, o D-pad vem como eixos, ou A/B trocados; o time com esse
  controle não consegue andar no menu ou confirma quando queria voltar.
- **Por quê:** só controles reconhecidos recebem `mapping === "standard"`; os outros vêm crus.
- **Testar:** registrar `pad.id` e `pad.mapping` dos controles da festa; testar D-pad *e*
  analógico em todos os menus; conferir se a calibração (`CONFIG.controle`) cobre os dois controles.
- **Fontes:** https://www.bugzilla.mozilla.org/show_bug.cgi?id=952773 ;
  https://www.w3.org/TR/2022/WD-gamepad-20220211/

### A5. Teclado compartilhado: ghosting / rollover
- **Padrão:** com dois times no mesmo teclado, a terceira ou quarta tecla simultânea some
  (ex.: Time A andando na diagonal + ação enquanto o Time B anda). Parece "controle travado".
- **Por quê:** teclados de matriz baratos garantem só 2 teclas (2KRO); jogos de dois jogadores com
  3-4 teclas cada não funcionam com confiança num teclado só.
- **Testar:** segurar diagonal + ação de um time e andar com o outro; ver se alguma tecla se perde.
  Preferir layouts afastados (WASD x setas). Se o teclado é só reserva, deixar claro.
- **Fontes:** https://indifferentpenguin.itch.io/gamedaymayhem/devlog/677666/does-my-keyboard-support-2-player-input ;
  https://deskthority.net/wiki/Rollover,_blocking_and_ghosting ;
  https://www.hp.com/us-en/tech-takes/gaming/explainer/what-is-keyboard-ghosting.html

### A6. Botão segurado "atravessa" a troca de cena ou o fim do diálogo
- **Padrão:** o A que fechou o diálogo é lido de novo no primeiro quadro da cena seguinte e já
  escolhe a primeira opção do menu / reabre o diálogo / pula a tela de vitória.
- **Por quê:** estado de tecla "pressionada" fica velho por um quadro após a transição; a entrada é
  lida por polling, não por evento consumido.
- **Testar:** em cada transição (diálogo → mundo, luta → mundo, menu → modo, vitória → placar),
  segurar A por 1 s atravessando a troca e ver se algo é escolhido sozinho. Martelar A rápido em
  sequências de diálogo.
- **Fontes:** https://forum.unity.com/threads/input-bleeding-issue-with-spacebar-in-dialogue-system.1589157/ ;
  https://forum.gdevelop.io/t/request-input-reset-when-scene-changes-option/38441 ;
  https://forum.gdevelop.io/t/buttons-overlappping-to-next-scene/36774

### A7. Martelar botão pula texto/tutorial sem querer
- **Padrão:** num jogo de festa todo mundo aperta A sem parar; a pergunta ou instrução é pulada
  antes de alguém ler, e o time não sabe o que fazer.
- **Por quê:** o pular não tem trava mínima; o primeiro contato com uma regra pode ser pulado.
- **Testar:** martelar A (10 apertos/s) em cada texto importante (instruções do modo, pergunta de
  quiz, aviso de obstáculo). Conferir se há tempo mínimo de exibição ou "confirmar duas vezes".
- **Fontes:** https://itch.io/post/4646719 ; https://pandaqi.itch.io/package-party/devlog/113554/27-why-playtesting-matters-a-lot
  (devlog bloqueado para fetch; resumo via busca: bloquear o pular na primeira vez)

### A8. Toque no celular: botão fica "preso", zoom por toque duplo
- **Padrão:** no celular, um dedo sai do botão por fora, ou chega uma notificação, e o botão fica
  apertado; dois toques rápidos dão zoom na página.
- **Por quê:** `touchcancel`/`pointercancel` sem tratamento; Safari usa o toque duplo para zoom.
- **Testar:** segurar direcional e arrastar o dedo para fora; receber notificação no meio; tocar
  A duas vezes rápido; usar dois dedos (andar + A ao mesmo tempo). Conferir `touch-action`.
- **Fontes:** https://developer.mozilla.org/en-US/docs/Web/API/Touch_events/Multi-touch_interaction ;
  https://webkit.org/blog/5610/more-responsive-tapping-on-iOS/ ;
  https://forum.playcanvas.com/t/cannot-disable-double-tap-zoom-ios/25015

### A9. Vibração some sem aviso conforme o navegador
- **Padrão:** o radar/feedback por vibração é parte do jogo, mas não funciona em Firefox/Safari, e
  o time fica sem a informação.
- **Por quê:** `vibrationActuator.playEffect` é praticamente só Chromium; o SO pode não suportar.
- **Testar:** confirmar o navegador da festa; garantir que nenhuma informação essencial vem *só*
  da vibração (tem equivalente visual/sonoro?).
- **Fontes:** https://caniuse.com/mdn-api_gamepad_vibrationactuator ;
  https://developer.mozilla.org/en-US/docs/Web/API/GamepadHapticActuator/playEffect

### A10. Modo de controle compartilhado / variações quebram regras de tempo
- **Padrão:** bugs aparecem só numa configuração de entrada menos testada (controle compartilhado,
  teclado + controle misturados). Ex.: cronômetro não para entre jogadores no controle
  compartilhado; modificador zera; morte súbita com problemas.
- **Por quê:** o caminho principal é testado; as combinações não.
- **Testar:** jogar cada modo nas combinações: 2 controles; 1 controle + teclado; teclado só;
  celular. Em cada uma, uma partida completa até o fim.
- **Fonte:** https://www.cleverendeavourgames.com/changelog (v1.7.027, v1.6.061, v1.5.061)

---

## B. Fluxo da partida, estado e travamentos

### B1. Estado que sobra da partida anterior
- **Padrão:** segunda partida começa com placar, itens, maridos encontrados, desbloqueios ou
  modificadores da primeira. Exemplo real: desbloqueios não eram removidos de quem saiu do lobby;
  placar ficava preso na tela.
- **Por quê:** objetos de cena reaproveitados sem reset completo (no Phaser, `create` roda de novo
  mas o `this` continua o mesmo objeto).
- **Testar:** jogar partida → voltar ao título → jogar de novo, em cada modo e no torneio. Comparar
  com uma página recém-carregada (mesma semente se possível). Procurar campos de `this` setados
  fora do `create`.
- **Fonte:** https://www.cleverendeavourgames.com/changelog (v1.6.061: "scoreboard stuck on screen",
  "level unlocks removed for players who leave")

### B2. Softlock no fluxo por turnos (empate, KO simultâneo, animação no meio)
- **Padrão:** os dois lados caem no mesmo turno e o jogo não declara vitória nem derrota; ou o
  turno termina durante a animação de morte e nada mais acontece.
- **Por quê:** a checagem de fim só olha um lado, ou espera um evento de "animação terminou" que
  nunca chega.
- **Testar:** forçar empate exato (vida igual, dano igual, efeitos de recuo/veneno que matam quem
  ataca); apertar botões durante animações de fim de luta; deixar luta parada sem entrada.
- **Fontes:** https://bitbucket.org/PInsurgence/insurgence/issues/2377/having-all-of-yours-and-an-opponents ;
  https://bitbucket.org/PInsurgence/insurgence/issues/1258/gym-leader-battle-ties-count-as-victories ;
  https://itch.io/post/12884566

### B3. Empates não tratados no placar
- **Padrão:** dois times chegam juntos, ou o torneio termina empatado; o jogo escolhe um em
  silêncio (sempre o Time A, por ordem do laço) ou trava.
- **Por quê:** `if (a > b) ... else ...` dá a vitória a B no empate; ninguém testa o empate.
- **Testar:** procurar comparações de placar; forçar `vitoria` dos dois times no mesmo quadro;
  torneio com número par de partidas e resultado 1x1.
- **Fontes:** https://forum.makecode.com/t/football-racing/13081 (detectar quem cruza junto) ;
  https://forums.ea.com/discussions/swgoh-technical-issues-en/arena-battles-freezing-with-no-action-buttons/10834078
  (luta travada vira "empate = derrota") ; resto (prática)

### B4. Cronômetros que não respeitam pausa, ou que podem ser explorados
- **Padrão:** tempo continua correndo na pausa; ou pausar/despausar em sequência mexe no timer e
  na física; peças não pausam junto.
- **Por quê:** parte do jogo usa relógio de parede (`Date.now`), parte usa o tempo da cena.
- **Testar:** pausar 60 s no meio e conferir relógio, ajudas por tempo, efeitos temporizados,
  música; martelar pausa/continua.
- **Fonte:** https://www.cleverendeavourgames.com/changelog (v1.8.22 "spam pause to exploit level
  timers", v1.7.027 "firing times when paused", v1.6.061 "explosions now pause", v1.13.13
  "movement while paused")

### B5. Aba em segundo plano / tela apagada gera salto de tempo
- **Padrão:** alguém troca de aba ou o notebook dorme; ao voltar, o jogo dá um salto gigante
  (personagens atravessam paredes, ajudas disparam todas juntas, cronômetro pula).
- **Por quê:** `requestAnimationFrame` para em aba oculta; o primeiro `delta` na volta é enorme.
- **Testar:** no meio da partida, trocar de aba 30 s e voltar; conferir posição, colisão, tempo
  e ajudas. Procurar `delta` sem limite.
- **Fontes:** https://developer.chrome.com/blog/background_tabs ;
  https://developer.mozilla.org/en/DOM/window.requestAnimationFrame

### B6. Diálogo/menu aberto durante transição congela o jogador
- **Padrão:** um time tem um menu aberto quando o outro dispara a transição (vitória, fim do
  round); o time do menu fica sem controle.
- **Por quê:** a transição não fecha nem reseta os sub-estados do outro time.
- **Testar:** com Time A em diálogo/luta/menu de pausa, fazer o Time B vencer; ver se as duas
  metades terminam limpas.
- **Fonte:** https://www.cleverendeavourgames.com/changelog (v1.4.163: "controls freezing if the
  outfit dialog was open during a level transition")

### B7. Inimigos/obstáculos que travam a partida em casos específicos
- **Padrão:** certa combinação de elementos do mapa deixa a partida sem solução ou sem saída.
- **Por quê:** geração procedural sem verificação de alcançabilidade em todas as sementes.
- **Testar:** gerar milhares de sementes e conferir alcançabilidade de tudo que é necessário.
- **Fonte:** https://www.cleverendeavourgames.com/changelog (v1.8.22: "Zombies no longer lock up
  games in certain scenarios")

### B8. Pontuação errada em casos raros
- **Padrão:** certa fonte de pontos não conta, ou conta duas vezes, ou conta para o time errado.
- **Por quê:** pontos são dados em vários lugares; um esquece de passar o time.
- **Testar:** listar todo lugar que chama a função de vitória/ponto; conferir que leva o time
  certo; testar o Time B vencendo (o caminho do Time A é o mais testado).
- **Fonte:** https://www.cleverendeavourgames.com/changelog (v1.8.22 "Bees now give trap points";
  v1.6.040 "dead players can no longer bring up the scoreboard")

### B9. Sair sem querer acaba com a partida/torneio
- **Padrão:** o mesmo botão que "volta" num menu sai da partida; um aperto de hábito encerra
  20 minutos de jogo ou o torneio inteiro sem aviso.
- **Por quê:** sem confirmação, ou confirmação com o mesmo botão que foi apertado.
- **Testar:** em cada tela, apertar B/Esc/Select/Home repetidamente; ver se algo irreversível
  acontece. O "sim, sair" não deve ser a opção pré-selecionada.
- **Fontes:** https://forums.ea.com/discussions/apex-legends-feedback-en/new-feature-which-needs-to-go/8511363 ;
  https://www.stardock.com/games/article/462257/bugdesign-exit-lost-game ;
  https://steamcommunity.com/app/1147860/discussions/0/6660355571253827833

### B10. Pausa em multijogador local: quem pausa, quem despausa
- **Padrão:** um time pausa e o outro despausa na hora; ou o toggle no mesmo botão re-pausa logo
  após despausar; ou a pausa é usada como arma para atrapalhar o outro time.
- **Por quê:** pausa como toggle global sem dono nem trava curta.
- **Testar:** os dois times apertando Start no mesmo instante; despausar com o outro controle;
  ver se fica claro quem pausou e se ambos congelam.
- **Fontes:** https://forums.beamdog.com/discussion/78465/solving-multiplayer-pausing ;
  https://forums.ageofempires.com/t/feature-request-better-pause-system-for-multiplayer-games/105680

---

## C. Justiça, ritmo e tempo morto

### C1. Um time termina muito antes do outro (o outro fica esperando ou é humilhado)
- **Padrão:** quando um time vence, o outro ainda tem muito para fazer e para de jogar; ou o
  "perdedor" fica 5 min assistindo créditos.
- **Por quê:** sem relógio de corte após o primeiro, nem classificação do restante.
- **Testar:** medir no simulador e em jogo a diferença de tempo entre os times; ver o que o
  perdedor vê e faz depois da vitória do outro.
- **Fontes:** https://forums.unrealengine.com/t/win-condition-for-local-multiplayer-racing-game/19576 ;
  https://math.vu.nl/~eliens/demo/pattern-earlyelimination.html

### C2. Tempo morto / espera (animações lentas, cenas, turnos dos outros)
- **Padrão:** o mais criticado em Mario Party: animações e cenas longas, "a cada hora, menos de 10
  minutos de festa"; sessões de 90+ minutos.
- **Por quê:** apresentação que ninguém pode pular, e jogo parado enquanto outro joga.
- **Testar:** cronometrar quanto da partida cada time está com o controle "ativo" vs. vendo
  animação/texto. Toda animação repetida (vitória de luta, transição) deve ser curta ou pulável.
- **Fontes:** https://gamerant.com/super-mario-party-review/ ;
  https://www.gamesradar.com/mario-party-8-review/2 ;
  https://shacknews.com/article/141803/super-mario-party-jamboree-review-score

### C3. Sessão longa demais para uma festa
- **Padrão:** partidas que passam do previsto cansam o público e quem não joga.
- **Por quê:** estimativas de tempo feitas por quem conhece o jogo.
- **Testar:** comparar o tempo previsto pelo simulador com o tempo de pessoas novatas; considerar
  o pior time, não o vencedor.
- **Fontes:** https://shacknews.com/article/141803/super-mario-party-jamboree-review-score ;
  https://itch.io/post/13642418

### C4. Bola de neve (quem está na frente fica cada vez mais na frente)
- **Padrão:** a vantagem inicial se acumula e o resto da partida é formalidade.
- **Por quê:** recompensas que aumentam a capacidade de ganhar mais recompensas (laço positivo).
- **Testar:** no simulador, medir a correlação entre quem lidera aos 25% e quem vence; ver se as
  ajudas por tempo (catch-up) ajudam quem está atrás de fato.
- **Fontes:** https://code.tutsplus.com/the-snowball-effect-and-how-to-avoid-it-in-game-design--cms-21892a ;
  https://computerscience.chemeketa.edu/cis125greader/MechanicsDynamics/FeedbackLoops.html ;
  https://www.gamedeveloper.com/design/designing-for-local-hordes---problems-and-solutions-for-9-player-design-in-runbow

### C5. Catch-up que parece roubado (ajuda que pune quem jogou bem)
- **Padrão:** "casco azul": ajuda imprevisível e sem resposta tira a vitória de quem jogou melhor;
  bônus aleatório no fim decide o vencedor.
- **Por quê:** compensação dada por posição, não ganha.
- **Testar:** ver se alguma ajuda pode inverter o resultado nos últimos segundos; se é
  previsível e se o mesmo vale para os dois times.
- **Fontes:** https://www.cheatcc.com/articles/why-mario-kart-s-rubber-band-ai-feels-rigged-not-just-hard/ ;
  https://www.mariowiki.com/Bonus_Star ; https://gamespot.com/super-mario-party/user-reviews/2200-12796126/

### C6. Vantagem de lado / de jogador 1
- **Padrão:** o "jogador 1" recebe mais: popups e legendas cobrem a metade do jogador 2, o P1 tem
  as habilidades melhores, conquistas só para P1. Em corrida/luta, um lado da pista/ringue é mais
  fácil.
- **Por quê:** o jogo é feito e testado do ponto de vista do P1.
- **Testar:** inverter os times (mesma semente) e comparar taxas de vitória; ver se avisos globais
  aparecem centrados na tela inteira cobrindo só um lado; simuladores devem medir vantagem de lado.
- **Fonte:** https://vice.com/en/article/local-co-op-gamings-awesome-and-everything-but-only-when-its-playing-fair-920

### C7. Sorte demais (o melhor time perde por sorteio)
- **Padrão:** "você pode ser o melhor e terminar em último por causa disso".
- **Por quê:** elementos aleatórios com peso grande e tardio.
- **Testar:** com o simulador, comparar times "bons" vs. "ruins" e ver quantas vezes o ruim vence;
  procurar sorteios desiguais entre os dois times (mesma semente para os dois?).
- **Fontes:** https://gamespot.com/mario-party-8/user-reviews/2200-86036/ ;
  https://www.tvtropes.org/pmwiki/pmwiki.php/YMMV/MarioParty

### C8. Eliminação / jogador sem nada para fazer
- **Padrão:** quem caiu fora (ou o time que já perdeu um sub-desafio) fica parado.
- **Por quê:** eliminação cria tempo morto; em jogo de festa é considerado indesejado.
- **Testar:** em cada modo, listar momentos em que um time não tem entrada útil; quanto duram.
- **Fontes:** https://math.vu.nl/~eliens/demo/pattern-earlyelimination.html ;
  https://www.wikipedia.org/wiki/Party_game

### C9. Começo caótico / todos no mesmo lugar
- **Padrão:** todos começam no mesmo ponto e os primeiros segundos são confusão sem decisão.
- **Por quê:** largada simétrica e apertada.
- **Testar:** olhar os primeiros 10 s de cada modo; há escolha real ou só tumulto?
- **Fonte:** https://www.gamedeveloper.com/design/designing-for-local-hordes---problems-and-solutions-for-9-player-design-in-runbow

---

## D. Leitura na TV, tela dividida e vazamento de informação

### D1. Texto pequeno demais na tela dividida
- **Padrão:** a reclamação mais repetida em co-op de sofá: "não consigo ler nada na TV",
  inclusive com escala de UI a 150%; a escala às vezes é calculada diferente em tela dividida.
- **Por quê:** UI feita para monitor a 50 cm; dividir a tela corta o espaço pela metade.
- **Testar:** ver o jogo numa TV a 3 m (ou o equivalente: janela pequena vista de longe);
  menor texto de informação essencial deve ser lido sem levantar. Referência: Microsoft sugere
  mínimo de ~15 epx para texto principal a 3 m; designers de TV usam ~24 px a 1080p para corpo.
- **Fontes:** https://steamcommunity.com/app/587520/discussions/0/3781372783233198119 ;
  https://forums.stardewvalley.net/threads/help-ui-in-split-screen-is-a-bit-too-small.5653 ;
  https://forums.ea.com/discussions/plants-vs-zombies-franchise-en/pvz-gw2-small-font-on-split-screen/10349110 ;
  https://learn.microsoft.com/pl-pl/windows/apps/design/devices/designing-for-tv

### D2. Overscan / borda cortada pela TV
- **Padrão:** placar, relógio ou dica de botão nos cantos some numa TV que faz overscan.
- **Por quê:** TVs cortam ~5% das bordas; a "área segura de título" é os 90% internos.
- **Testar:** conferir que todo HUD essencial está dentro de 90% da largura/altura (no Xbox,
  1720x1000 em 1080p). Em tela dividida, vale também para a borda do meio? (não, mas cuidado com a
  borda externa de cada metade).
- **Fontes:** https://devdocs.xbox.com/build/core-features/graphics/overviews/screen-areas ;
  https://developer.amazon.com/docs/fire-tv/design-and-user-experience-guidelines.html ;
  https://developer.roku.com/dev/docs/key-design-principles

### D3. Informação só por cor (times, itens, alvos)
- **Padrão:** time vermelho x verde, ou sinal de "certo/errado" só pela cor; ~1 em 12 homens é
  daltônico, então numa festa provavelmente há alguém.
- **Por quê:** cor como único canal.
- **Testar:** ver capturas em tons de cinza / simulador de daltonismo; cada time e cada estado
  deve ter também forma, letra, posição ou ícone.
- **Fontes:** https://gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-a-fixed-colour-alone/ ;
  https://devdocs.xbox.com/gaming/accessibility/xbox-accessibility-guidelines/103

### D4. Olhar a tela do outro time ("screen cheating")
- **Padrão:** em tela dividida, um time vê a resposta, o caminho ou a posição do outro. Em
  quiz/labirinto com a mesma planta, o time atrasado copia o da frente.
- **Por quê:** a tela é compartilhada; só dá para esconder o que não é desenhado.
- **Testar:** listar o que cada metade mostra que ajudaria o outro (respostas do quiz, posição no
  mapa igual, item achado). Decidir se é aceito (festa) ou se a ordem/sorteio deve diferir.
- **Fontes:** https://www.pcgamer.com/25-years-later-this-museum-figured-out-how-to-stop-screen-cheating-in-goldeneye ;
  https://pcgamer.com/screencheat-dev-how-to-make-invisible-kills-impactful

### D5. Avisos de um time cobrindo a metade do outro / mostrados na tela errada
- **Padrão:** popups, legendas e menus de um jogador cobrem a área do outro; câmera de um time
  mostra algo que só devia aparecer para o outro.
- **Por quê:** objeto de UI global sem dono de câmera; falta de `camera.ignore`.
- **Testar:** disparar cada aviso/efeito de um time e conferir que aparece só na metade dele e não
  invade a outra; com dois avisos simultâneos, ver se sobrepõem.
- **Fontes:** https://vice.com/en/article/local-co-op-gamings-awesome-and-everything-but-only-when-its-playing-fair-920 ;
  https://www.cleverendeavourgames.com/changelog (v1.6.050: "camera jumping when a non-local player finished")

### D6. Leitura rápida: elementos não reconhecíveis de longe
- **Padrão:** itens/objetos pequenos e detalhados demais; ninguém sabe o que pegou.
- **Por quê:** arte feita olhando de perto.
- **Testar:** mostrar uma captura por 1 s a alguém de longe e perguntar o que é cada objeto.
- **Fonte:** https://mcvuk.com/the-develop-post-mortem-overcooked/ (ingredientes grandes e
  "reconhecíveis de relance")

---

## E. Onboarding numa festa

### E1. Ninguém lê instruções
- **Padrão:** jogadores pulam o texto inicial e não entendem o objetivo.
- **Por quê:** festa = atenção dividida, gente nova a cada partida.
- **Testar:** dar o controle a alguém sem explicar nada e ver se em 30 s sabe o que fazer; o
  objetivo atual deve estar visível na tela durante o jogo, não só na abertura.
- **Fontes:** https://itch.io/jam/scream-jam-2023/topic/3243415/three-lessons-learned-from-game-jams ;
  https://itch.io/post/1710485 ; https://uxdesign.cc/using-video-games-to-learn-about-product-onboarding-15e3d431ae79

### E2. Controles como barreira
- **Padrão:** combinações de botões, segurar + apertar, comandos diferentes por modo.
- **Por quê:** dev joga todo dia e esquece que é difícil.
- **Testar:** contar quantos botões cada modo exige; a dica de botões está na tela no momento?
  testar com quem nunca jogou.
- **Fontes:** https://www.pushsquare.com/news/2018/08/interview_chewing_the_fat_with_overcooked_2_developer_ghost_town_games ;
  https://gamedeveloper.com/design/pig-eat-ball-a-ouya-game-jam-postmortem

### E3. Fricção para começar (menus longos antes de jogar)
- **Padrão:** várias telas de configuração antes da diversão.
- **Por quê:** opções acumuladas.
- **Testar:** contar apertos do carregamento até controlar o personagem em cada modo; a
  escolha anterior é lembrada?
- **Fonte:** https://builtin.com/articles/jackbox-games-design-party-pack

---

## F. Áudio e plataforma

### F1. Som não toca até um gesto (e no iPhone, nem assim)
- **Padrão:** música do título muda; ou uma faixa por `<audio>` não toca porque o gesto foi
  "gasto" em outra coisa; gamepad não conta como gesto em alguns navegadores.
- **Por quê:** política de autoplay: AudioContext nasce suspenso; precisa `resume()` após gesto
  (o Chrome recomenda `click`).
- **Testar:** abrir a página e usar *só* o controle (sem clicar); depois só teclado; depois toque
  no iPhone. Cada faixa (inclusive as tocadas por `<audio>`) toca?
- **Fontes:** https://developer.chrome.com/blog/web-audio-autoplay ;
  https://developer.chrome.com/blog/autoplay

### F2. Som que não para / ignora o volume
- **Padrão:** som de loop continua depois da ação acabar; efeito ignora o volume configurado;
  duas músicas tocando juntas após troca rápida de cena.
- **Por quê:** instâncias de som sem dono que não são paradas no `shutdown` da cena.
- **Testar:** trocar de cena no meio de cada som em loop; ir e voltar ao título várias vezes e
  ver se a música se duplica.
- **Fonte:** https://www.cleverendeavourgames.com/changelog (v1.9.02 "dance sound no longer
  continues"; v1.6.061 "sound effects not following in-game volume")

---

## G. Heurísticas checáveis para um revisor (aplicadas a este tipo de jogo)

1. **Matriz de entrada:** cada modo, do começo ao fim, com: 2 controles; controles ligados na
   ordem inversa; 1 controle + teclado; teclado compartilhado; celular. (A1, A2, A5, A10)
2. **Puxar a tomada:** desligar e religar o controle de cada time em: menu, mundo, diálogo, luta,
   pausa, tela de vitória. (A3)
3. **Segurar A por 1 s em toda transição** e martelar A em todo texto. Nada deve ser escolhido
   sozinho; textos importantes têm tempo mínimo. (A6, A7)
4. **Duas partidas seguidas sem recarregar** em cada modo e no torneio; comparar com página
   nova. Procurar campos de `this` não zerados no `create`. (B1)
5. **Forçar empates:** KO simultâneo, vitória dos dois times no mesmo quadro, torneio empatado.
   Procurar `>` vs `>=` em comparações de placar. (B2, B3)
6. **Pausa de 60 s** no meio de cada modo; relógio, ajudas, efeitos temporizados e música devem
   ignorar esse tempo; martelar pausa; os dois times apertam Start juntos. (B4, B10)
7. **Trocar de aba 30 s** e voltar, no meio do movimento. (B5)
8. **Um time vence enquanto o outro está em diálogo/luta/pausa/menu.** As duas metades terminam
   limpas. (B6)
9. **Fuzz de sementes:** milhares de mapas, todos com solução e todos os elementos presentes. (B7)
10. **Time B vence:** percorrer todos os caminhos de vitória com o Time B (o A é o mais testado);
    a pontuação vai para o time certo. (B8)
11. **Botão de pânico:** apertar B/Esc/Select/Home várias vezes em cada tela; nada irreversível
    sem confirmação, e a confirmação não vem pré-selecionada em "sair". (B9)
12. **Tempo de cada time, não só do vencedor:** diferença entre o primeiro e o segundo a terminar;
    o que o perdedor faz depois. (C1, C3)
13. **Cronometrar tempo morto:** proporção de tempo com controle útil vs. animação/texto. (C2)
14. **Inverter os lados** com a mesma semente e comparar taxas de vitória (simuladores). (C4, C6, C7)
15. **Ajudas tardias:** alguma ajuda/bônus pode inverter o resultado no fim? É igual para os dois? (C5)
16. **Teste dos 3 metros:** TV real ou janela pequena vista de longe; texto essencial legível;
    HUD dentro de 90%; sem informação só por cor (ver em cinza). (D1, D2, D3)
17. **O que a outra metade revela:** listar o que um time vê que ajudaria o outro. (D4)
18. **Isolamento de câmera:** todo aviso/efeito de um time só aparece na metade dele. (D5)
19. **Novato sem explicação:** em 30 s sabe o objetivo? Objetivo visível durante o jogo? (E1, E2)
20. **Contagem de apertos** até jogar, por modo; escolhas lembradas. (E3)
21. **Som só com controle:** abrir e jogar sem mouse; e no iPhone só com toque. Ir e voltar ao
    título 5 vezes e ouvir se a música duplica. (F1, F2)
22. **Vibração é bônus:** nenhuma informação essencial só pela vibração. (A9)
23. **Toque:** arrastar o dedo para fora do botão, notificação no meio, dois dedos, toque duplo. (A8)
