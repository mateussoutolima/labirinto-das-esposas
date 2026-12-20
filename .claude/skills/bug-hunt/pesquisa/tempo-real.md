# Frente B: modos em tempo real (Ringue, Kite, Mercado)

Pesquisa web (buscas genéricas, sem nomes). Cada item: **padrão**, **mecanismo**, **como detectar aqui**,
**fonte**. "Bot" = simulação em node sobre o módulo de regras puro (`luta-regras.js`, `kite-regras.js`,
`mercado-regras.js`); "invariante" = conferência a cada quadro dentro do bot; "navegador" = teste com
Chrome automatizado; "grep" = cheiro de código.

O que vi no código, para orientar (leitura rápida, sem auditoria):
- Ringue (`src/modo-luta.js:417`): acumulador com `PASSO_MS`, delta limitado a 100 ms, no máximo 5
  passos por quadro, entradas lidas como **nível** (`isDown`) a cada passo. Bom desenho, mas veja 1, 2, 3.
- Kite (`src/modo-kite.js:244`) e Mercado (`src/modo-mercado.js:232`): **passo variável**
  `dt = min(0.05, delta/1000)`, com `justDown` para A/B. Veja 1, 4, 16.

---

## A. Laço de tempo e plataforma

### 1. Velocidade/física diferente em tela de 120/144 Hz
- **Mecanismo:** o rAF do navegador segue a taxa do monitor (Chrome vai a 144/165 Hz). Com passo
  variável, o resultado da integração muda com o `dt` (atrito, aceleração e colisão não são lineares
  no `dt`); com o `fps.target` do Phaser, não há garantia de taxa. No Kite e no Mercado o `dt` é o
  do quadro, então a mesma corrida dá resultados diferentes a 60 e a 144 Hz.
- **Detectar:** bot do Kite rodando a mesma sequência de comandos com `dt = 1/60`, `1/120`, `1/144`
  e `0.05`; comparar tempo de volta e posição final (tolerância pequena). No navegador, forçar
  `delta` falso. Grep: `delta / 1000` passado direto para um `passo` de regras.
- **Fonte:** https://gafferongames.com/post/fix_your_timestep/ ;
  https://phaser.discourse.group/t/different-game-speed-depending-on-monitor-refresh-rate/7231 ;
  https://github-wiki-see.page/m/samme/phaser3-faq/wiki/The-game-loop

### 2. Aperto perdido ou contado duas vezes no passo fixo
- **Mecanismo:** num laço com acumulador, um quadro pode ter 0 passos (a 144 Hz, cerca de metade dos
  quadros) ou vários (depois de um engasgo). Bordas (`justDown`, "acabou de apertar") lidas por
  quadro somem num quadro de 0 passos, ou se repetem em todos os passos de um quadro com vários.
  O Ringue lê nível (`isDown`) a cada passo, o que evita a repetição; mas se as regras derivam a
  borda comparando com o passo anterior, um toque mais curto que um passo (keydown e keyup no mesmo
  intervalo) nunca é visto.
- **Detectar:** grep por `justDown`/`keyTapped` dentro do `while (this.acc >= ...)`. No navegador:
  despachar `keydown` e `keyup` com 5 ms de intervalo a 144 Hz simulado e ver se o golpe sai.
  Correção usual: guardar "apertou desde o último passo" (latch) e limpar só depois de um passo
  consumir.
- **Fonte:** https://jakubtomsu.github.io/posts/input_in_fixed_timestep

### 3. Espiral da morte e "câmera lenta" escondida
- **Mecanismo:** limitar o delta (100 ms) e os passos por quadro (5) evita a espiral, mas o tempo
  excedente é jogado fora: num notebook fraco ligado à TV a 40 qps, o jogo roda mais devagar que o
  relógio, e o tempo do round (se contado em passos) deixa de bater com segundos reais. Pior: se o
  limite de passos corta mas o `acc` não é zerado, ele cresce sem parar.
- **Detectar:** invariante no navegador: `acc < PASSO_MS * 5` depois do `while`. Medir passos por
  segundo real com o perfil de CPU em 4x lento no DevTools.
- **Fonte:** https://www.gamedev.net/blogs/entry/2262574-thoughts-on-fix-your-timestep-and-the-spiral-of-death ;
  https://gafferongames.com/post/fix_your_timestep/

### 4. Delta gigante ao voltar de aba/janela escondida ou da tela que dormiu
- **Mecanismo:** o rAF para em aba de fundo (Chrome) ou cai a 1 Hz (Firefox). Ao voltar, o delta é o
  tempo todo escondido. O Phaser descarta deltas > 200 ms com `smoothStep` e reinicia o relógio no
  `hidden`, mas o `time` das cenas e relógios por `Date.now()`/`time.now` (cronômetro da corrida,
  `this.since`, fim do round) andam. No Kite, `min(0.05, ...)` protege a física, mas cronômetros
  baseados em `time` saltam.
- **Detectar:** grep por `Date.now()` e `this.time.now` usados como cronômetro de corrida/round. No
  navegador: `document.dispatchEvent(new Event('visibilitychange'))` com `hidden` falso, ou trocar
  de aba 10 s no meio do round e conferir relógio e placar.
- **Fonte:** https://developer.chrome.com/blog/background_tabs ;
  https://bugzilla.mozilla.org/show_bug.cgi?id=1352205 ;
  https://newdocs.phaser.io/docs/3.85.2/Phaser.Core.TimeStep

### 5. Física/regras com ponto flutuante dependentes da ordem
- **Mecanismo:** simulação determinística quebra com `Math.random()` dentro das regras, iteração sobre
  objetos com ordem dependente de inserção, ou somas em ordem diferente. Aqui não há rede, mas o bot
  só reproduz o jogo real se as regras forem determinísticas dada a semente e as entradas; senão o
  simulador mede outra coisa.
- **Detectar:** bot roda a mesma partida duas vezes com a mesma semente e entradas e compara o hash do
  estado a cada quadro; o primeiro quadro divergente aponta o bug (busca binária). Grep:
  `Math.random` em `*-regras.js`.
- **Fonte:** https://docs.rs/crate/ggrs/latest/source/docs/setup.md ;
  https://www.riotgames.com/en/news/determinism-league-legends-fixing-divergences

## B. Entrada: teclado compartilhado, controle e TV

### 6. Ghosting/rollover com dois times no mesmo teclado
- **Mecanismo:** teclados de notebook usam matriz sem diodos; certas combinações de 3 ou mais teclas
  (muito comum: duas de WASD + uma seta, ou letras vizinhas na mesma linha da matriz) bloqueiam ou
  inventam teclas. Há relato concreto: segurar duas de WASD desliga as setas num notebook. No
  Ringue, o Time A segura diagonal (S+D) e aperta F enquanto o Time B segura ← e K: 5 teclas de
  uma vez.
- **Detectar:** navegador não ajuda (é hardware). Fazer uma tela de teste (a cena `controles` já existe)
  que mostra todas as teclas presas ao mesmo tempo e pedir no ensaio, no notebook da festa: A
  segura S+D+F, B segura ↓+←+K. Rodar também o demo da Microsoft. Mitigação: oferecer um segundo
  teclado USB ou controle; evitar ações que exijam 3 teclas seguradas por time.
- **Fonte:** https://www.microsoft.com/applied-sciences/projects/anti-ghosting-demo ;
  https://www.dell.com/community/Alienware-General-Read-Only/Alienware-17-R3-Key-Ghosting/m-p/5554252 ;
  https://indifferentpenguin.itch.io/gamedaymayhem/devlog/677666/does-my-keyboard-support-2-player-input

### 7. Esquerda + direita ao mesmo tempo (SOCD)
- **Mecanismo:** no teclado é fácil segurar ← e → juntos (ou A e D ao rolar o dedo). Sem regra, o
  personagem pode andar e defender para os dois lados ao mesmo tempo (bug clássico do MvC3) ou a
  meia-lua lê lixo. Jogos escolhem: neutro, última vence, ou frente vence.
- **Detectar:** bot do Ringue com entrada `{left:true, right:true}` por 60 quadros perto de um golpe:
  invariante "nunca defende os dois lados" e "velocidade horizontal zero ou de um lado só". Grep no
  input: há alguma normalização de `left && right`?
- **Fonte:** https://www.hitboxarcade.com/blogs/support/socds-and-cross-inputs-in-fighting-games ;
  https://www.hitboxarcade.com/blogs/support/what-is-socd

### 8. Tecla presa depois de perder o foco (alt-tab, aviso do sistema, clique fora)
- **Mecanismo:** o `keyup` que acontece com a janela sem foco nunca chega; a tecla fica "apertada"
  para sempre (lutador andando sozinho, kite virando). O Phaser reseta no `blur` do jogo, mas um
  `Input` próprio que escuta `keydown` em `window` precisa do seu próprio reset.
- **Detectar:** grep em `src/input.js` por `blur` e `visibilitychange`. No navegador: `keydown` de →,
  depois `window.dispatchEvent(new Event('blur'))`, conferir `Input.teams[0].isDown('right')`.
- **Fonte:** https://bugnet.io/blog/how-to-fix-web-game-controls-stuck-after-alt-tab-key-held ;
  https://github.com/phaserjs/phaser/issues/3822

### 9. Aperto que vaza para a cena seguinte
- **Mecanismo:** a tecla que fecha o menu/escolhe o lutador continua `isDown` (ou `JustDown` não
  consumido) quando a cena nova começa; o primeiro quadro do round já sai um soco, ou a tela de fim
  é pulada. Já aconteceu aqui com a pausa.
- **Detectar:** navegador: segurar A por 400 ms ao confirmar a escolha e conferir que o estado do
  round no quadro 1 não tem ataque. Grep: cenas que leem entrada sem um `since`/carência de
  entrada no `create`. Invariante no bot: nenhum golpe nos primeiros N quadros do "LUTEM!".
- **Fonte:** https://phaser.discourse.group/t/justdown-event-when-switching-scene/2952 ;
  https://github.com/phaserjs/phaser/issues/6040

### 10. Controle sem mapeamento "standard" ou com índices trocados
- **Mecanismo:** `gamepad.mapping` vazio significa botões em ordem crua do driver; cada combinação de
  navegador e sistema dá números diferentes (bugs registrados de botões trocados no Firefox/Linux).
  Controle genérico comprado para a festa pode vir assim; os golpes caem em botões errados ou o
  direcional vira eixo.
- **Detectar:** grep por `.mapping` no `src/input.js`: o código avisa ou calibra quando não é
  `standard`? Ensaio com o controle real na cena `controles`.
- **Fonte:** https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API ;
  https://bugzilla.mozilla.org/show_bug.cgi?id=1152937

### 11. Polling de controle perde toque curto e embaralha índices ao reconectar
- **Mecanismo:** `getGamepads()` é uma foto lida por quadro; um botão apertado e solto entre duas
  fotos some. Ao desconectar e reconectar, o índice reaproveitado pode não ser o mesmo, e um time
  passa a controlar o outro (já aconteceu aqui).
- **Detectar:** navegador: simular `gamepaddisconnected`/`connected` com índices invertidos e conferir
  que o time segue o `id`. Grep: atribuição de time por `pad.index` puro.
- **Fonte:** https://lists.w3.org/Archives/Public/public-webapps-github/2016May/0037.html ;
  https://www.w3.org/Bugs/Public/show_bug.cgi?id=26203

### 12. Atraso da TV fora do modo jogo
- **Mecanismo:** TVs fora do "Modo Jogo" somam 50 a 100+ ms de atraso (um caso medido: ~10 ms no modo
  jogo e ~108 ms fora). Isso come janelas apertadas de defesa, de quebra de agarrão e de meia-lua
  feitas para 60 qps num monitor.
- **Detectar:** não é bug de código. Conferir no ensaio, na TV da festa: ativar Modo Jogo (e nomear a
  entrada HDMI como "PC"/"Console" em algumas marcas). Teste rápido: janela de quebra de agarrão e
  de defesa com margem para ~6 quadros de atraso; o bot pode atrasar as entradas de um robô em 6
  quadros e ver se ele ainda consegue defender/quebrar.
- **Fonte:** https://www.rtings.com/tv/tests/inputs/input-lag ;
  https://www.thegamer.com/reduce-input-lag-tv-guide/

## C. Ringue (luta 2D)

### 13. Meia-lua: janela apertada demais no teclado, ou especial sem querer
- **Mecanismo:** cada direção da sequência tem uma janela; apertada demais, o teclado (que dá
  diagonal só com duas teclas no mesmo quadro) falha; larga demais, andar para frente e apertar
  dispara especial. Sequências que se sobrepõem (623 contém 236) precisam de prioridade definida.
  O primeiro passo costuma exigir borda; aplicar folga no último passo faz o especial sair duas vezes.
- **Detectar:** bot do Ringue com "dedos de teclado": sequências ↓, ↓+→ ausente (só ↓ depois →), com
  atrasos de 1 a 12 quadros entre teclas, medir taxa de acerto; e o inverso: andar → e apertar soco
  1000 vezes, contar especiais acidentais (meta: zero). Invariante: um especial por aperto.
- **Fonte:** https://critpoints.net/2025/02/05/how-to-code-fighting-game-motion-inputs/ ;
  https://robobeau.itch.io/untitled-playdate-game/devlog/519734/learning-how-to-code-qcbf-inputs

### 14. Troca de lado no meio do comando ou do golpe
- **Mecanismo:** quando um pula por cima do outro, "frente" muda. Se o buffer guarda direções relativas
  e o lado vira no meio, a meia-lua sai invertida; se o virar acontece durante hitstun/defesa, o
  contra-ataque sai para o lado antigo; personagem que "não se vira" depois de cruzar.
- **Detectar:** invariante no bot: fora de golpe ativo, `face` sempre aponta para o oponente; teste
  dirigido: pulo cruzado + meia-lua no quadro do cruzamento; defesa lida pelo lado certo quando os
  dois estão no mesmo x (empate de posição precisa de regra fixa).
- **Fonte:** https://critpoints.net/2025/02/05/how-to-code-fighting-game-motion-inputs/ ;
  https://forums.ultra-combo.com/t/sadira-randomly-faces-wrong-way-after-a-cross-up/24709 ;
  https://forums.fantasystrike.com/t/attacks-can-go-in-the-wrong-direction-while-blocking/949

### 15. Canto: empurrão que some, atravessar a parede, cruzar no canto
- **Mecanismo:** o recuo de um golpe no oponente encostado na parede precisa voltar como empurrão no
  atacante, senão o canto vira prisão infinita; empurrões de corpo podem empurrar alguém para fora
  da arena ou fazer os dois trocarem de lado dentro do canto. Recuo aéreo costuma ter valor errado.
- **Detectar:** invariantes no bot: `xmin <= x <= xmax` para os dois, distância mínima entre corpos
  respeitada, ninguém troca de lado sem estar no ar. Teste dirigido: robô que só aperta soco fraco
  no canto; medir se o combo termina sozinho.
- **Fonte:** https://ufe3d.com/forum/viewtopic.php?id=4195 ;
  https://exputer.com/news/games/street-fighter-6-removes-cross-ups/

### 16. Combo infinito e prisão no canto
- **Mecanismo:** sem redução de dano e de hitstun ao longo do combo, uma sequência que encaixa em
  si mesma vira loop. Jogos usam proration (cada golpe dá menos), queda do hitstun com o tempo de
  combo, e detecção de repetição (o "IPS" do Skullgirls).
- **Detectar:** o `tools/luta.js` já mede maior combo; acrescentar busca exaustiva pequena: para
  cada golpe, tentar encadear com cada outro no primeiro quadro possível e ver se volta ao mesmo
  estado com o oponente em hitstun (ciclo = infinito). Invariante: combo nunca passa de X golpes ou
  Y% de vida.
- **Fonte:** https://www.dustloop.com/w/BBCPE/Damage ;
  https://superjumpmagazine.com/how-damage-scaling-holds-fighting-games-together ;
  https://skullgirls.com/?p=234

### 17. Agarrão simultâneo, agarrão contra golpe no mesmo quadro
- **Mecanismo:** quando os dois agarram no mesmo quadro, alguém precisa ganhar ou os dois se soltam;
  quando agarrão e golpe se cruzam, a regra muda de jogo para jogo (SFV: agarrão vence; SF6: golpe
  vence). Sem regra, o processamento em ordem (time 0 antes do time 1) dá vantagem fixa a um lado,
  ou os dois entram em "sendo agarrado" e ficam presos (já houve lutador preso no agarrão aqui).
- **Detectar:** bot com os dois robôs apertando agarrão no mesmo quadro, a cada distância: invariante
  "nunca os dois em estado de agarrado", "resultado não depende de qual time é 0". Rodar o mesmo
  cenário espelhado (trocar times) e comparar.
- **Fonte:** https://archive.supercombo.gg/t/how-do-throws-exactly-work-in-hd-remix/51664 ;
  https://forums.fantasystrike.com/t/have-same-frame-throws-take-both-characters-into-account-when-determining-the-winner/2143 ;
  https://srk.shib.live/w/Street_Fighter_6/Offense

### 18. K.O. duplo, troca de golpes e empate no tempo
- **Mecanismo:** dois golpes que acertam no mesmo quadro precisam aplicar dano aos dois antes de
  checar K.O. (senão quem é processado primeiro "vence"); K.O. duplo e vida igual no TEMPO!
  precisam de regra (empate, round extra, ninguém pontua). SF2 simplesmente não dava vitória e
  seguia até alguém ter duas; houve partidas que não acabam.
- **Detectar:** bot dirigido: forçar troca no mesmo quadro com vida baixa; teste espelhado;
  invariante "o número de rounds tem limite" (empates seguidos não prolongam a partida para
  sempre); nada de dano depois do TEMPO! (já houve aqui).
- **Fonte:** https://www.snk-corp.co.jp/webmanual/kofxv/en/gamestart3.php ;
  https://strevival.com/?p=24716 ;
  https://kotaku.com/double-ko-leads-to-do-over-in-tekken-7-match-1795605986

### 19. Retranca: defender o tempo todo vence no tempo
- **Mecanismo:** sem dano de raspão (chip) em especiais, sem barra de defesa, e sem agarrão que
  vença a defesa, quem tiver mais vida aos 5 s e defender até o fim ganha. Já houve "partida sem fim"
  aqui no Duelo.
- **Detectar:** bot com estratégia "defende sempre" contra "ataca sempre" e contra "agarra quando
  perto": defensor não pode vencer acima de ~50%. Medir também quantos rounds acabam no tempo.
- **Fonte:** https://en.wikipedia.org/wiki/Turtling_(gameplay) ;
  https://compete.playstation.com/en-us/article/what-is-turtling-fighting-game-community-fgc-explained

### 20. Estados presos (lutador congelado, projétil parado, round que não começa)
- **Mecanismo:** todo estado (hitstun, agarrado, caído, especial) precisa de duração finita e saída; um
  evento que interrompe outro (levar golpe durante o agarrão, K.O. durante a pausa de impacto) pode
  pular a transição de saída. Postmortens de jogos grandes listam travamentos assim.
- **Detectar:** invariante no bot: para cada lutador, `framesNoMesmoEstado < limite` (ex.: 300) exceto
  `parado`/`andando`; projétil com `vx === 0` por mais de 1 quadro; fuzzing com entradas aleatórias
  por 100 mil quadros, parando no primeiro quadro que viola.
- **Fonte:** https://words.infil.net/w01-bugs.html ;
  https://words.infil.net/w01-bugs-p4.html

## D. Kite (corrida top-down)

### 21. Tunelamento: atravessar o paredão, a boia ou a linha de chegada
- **Mecanismo:** com teste de colisão só na posição final, um objeto rápido salta por cima de uma
  parede fina, ou de uma boia/linha fina sem disparar o "passou". `dt` até 0.05 s piora (num quadro
  lento o kite anda 3x mais que a 60 qps).
- **Detectar:** bot do Kite: invariante "o segmento posição anterior → posição nova não cruza parede"
  e "nenhum kite fora da água navegável"; teste da velocidade máxima × `dt` máximo contra a menor
  espessura de parede e o raio da boia. Correção: teste de segmento (swept) ou subpassos.
- **Fonte:** https://gamedev.net/tutorials/programming/math-and-physics/continuous-collision-detection-for-dummies-r3084/ ;
  https://box2d.org/files/ErinCatto_ContinuousCollision_GDC2013.pdf

### 22. Grudar na parede / perder toda a velocidade no canto
- **Mecanismo:** resposta de colisão que zera a velocidade em vez de projetá-la ao longo da parede, ou
  formas quadradas que prendem nas emendas de blocos, fazem o jogador parar ou ficar vibrando.
  Resolver x e y separados e usar corpo redondo são os remédios comuns.
- **Detectar:** invariante no bot: "kite com comando de avançar e velocidade < limite por mais de
  2 s" (preso); contar por corrida e mapear onde acontece (mapa de calor de pontos presos).
- **Fonte:** https://forum.defold.com/t/wall-clipping-collision-issue/66443/2 ;
  https://discussions.unity.com/t/sprite-snagging/521844

### 23. Contagem de voltas e boias: atalho, ré e linha fina
- **Mecanismo:** a volta só pode contar se todas as boias foram passadas em ordem; tocar uma boia
  adiantada não pode avançar; voltar de ré e cruzar a chegada não pode dar volta; passar a linha de
  chegada duas vezes (ida e volta) não pode contar duas. Linhas finas falham em velocidade alta.
- **Detectar:** bot dirigido: robô que pula uma boia, robô que dá ré na linha, robô que oscila em
  cima da linha. Invariante: `volta` nunca aumenta sem `proximaBoia` ter percorrido todas; tempo
  mínimo por volta > limite físico (detecta atalho).
- **Fonte:** https://dev.epicgames.com/documentation/fortnite/race-manager ;
  https://uefncentral.com/how-to/make-racing-lap-system-uefn ;
  https://pat-iblis.itch.io/mgpr/devlog/936559/week-2-checkpoints-and-lap-counting

### 24. Perseguidor injusto: inescapável ou inofensivo
- **Mecanismo:** perseguidor com a mesma velocidade nunca alcança; mais rápido e recalculando a cada
  quadro é inescapável e pune quem está na frente (ou atrás) sem chance de reação; nasce perto
  demais e acerta antes de dar para ver. Atualizar o alvo em intervalos e dar carência após nascer
  ou depois de um acerto são remédios comuns.
- **Detectar:** bot do Kite: contar acertos de água-viva por time e por posição na corrida (líder vs.
  último); invariante "nenhum acerto nos N quadros depois de nascer ou do último acerto"; medir
  tempo entre aparecer na câmera e acertar.
- **Fonte:** https://devforum.roblox.com/t/ai-unable-to-catch-up-to-player/1676324 ;
  https://oreilly.com/library/view/ai-for-game/0596005555/ch02.html

### 25. Ataque de "corte" como catch-up: quem usa, contra quem
- **Mecanismo:** itens de ataque decidem corridas; se o líder também pode cortar o segundo, a ajuda
  vira vantagem de quem já ganha; se só o último pode, pune o líder por um erro mínimo. Mario Kart
  calibra a distribuição pela posição e deu jeitos de se defender do casco azul.
- **Detectar:** `tools/kite.js` já conta cortes; separar cortes dados pelo líder e pelo último, e
  medir quantas vezes o corte muda o vencedor. Meta de festa: virar às vezes, não sempre.
- **Fonte:** https://gamedeveloper.com/design/rubber-banding-as-a-design-requirement ;
  https://en.wikipedia.org/wiki/Blue_shell

## E. Mercado (coleta em grade)

### 26. Lista "igual em trabalho" que não é igual em rota
- **Mecanismo:** mesmo número de itens não é o mesmo trabalho: a distância do percurso ótimo (um
  pequeno caixeiro-viajante) e quantas prateleiras os dois times disputam mudam tudo. Lados de
  partida diferentes dão vantagem fixa; a correção clássica é medir por lado e trocar lados.
- **Detectar:** `tools/mercado.js` já mede; acrescentar: para cada sorteio, rota ótima exata (poucos
  itens, força bruta) por time a partir da largada real dele; diferença máxima aceitável em passos;
  o mesmo com as listas trocadas de time.
- **Fonte:** https://forum.entelect.co.za/t/race-fairness/932 ;
  https://learn.canvas.net/courses/3/modules/items/44607

### 27. Movimento em grade com passo variável
- **Mecanismo:** no Mercado o `dt` também vem do quadro. Movimento por casas com interpolação pode
  pular a borda de "chegou na casa" a 0.05 s, ou deixar o jogador entre duas casas; apertos durante
  o passo se perdem ou viram dois passos.
- **Detectar:** bot com `dt` variando aleatoriamente entre 1/144 e 0.05: invariante "posição lógica
  sempre uma casa inteira entre passos"; um aperto de direção = no máximo uma casa a mais.
- **Fonte:** https://jakubtomsu.github.io/posts/input_in_fixed_timestep ;
  https://gafferongames.com/post/fix_your_timestep/

---

## Ideias de sensação e UX (para festa, gente que não joga)

1. **Pausa de impacto (hitstop) de poucos quadros**, maior nos golpes fortes, igual para os dois
   lutadores: é o que faz o golpe "pesar" e ajuda a encadear. https://critpoints.net/2017/05/17/hitstophitfreezehitlaghitpausehitshit/ ;
   https://game.capcom.com/cfn/sfv/column/131545?lang=en
2. **Buffer generoso nas transições** (golpe apertado 4 a 8 quadros antes de acabar o anterior sai
   na hora certa): o atraso da TV e o teclado pedem folga. https://www.wayline.io/blog/input-buffering-responsive-game-feel ;
   https://dgmiwiki.wpi.edu/mechanic/input_buffer
3. **Especial também por botão único** (o botão Especial já existe): Smash foi desenhado para que
   qualquer um na mesa jogue sem comandos complicados; a meia-lua vira bônus, não exigência.
   https://www.nintendolife.com/news/2018/08/masahiro_sakurais_arcade_days_taught_him_to_be_mindful_of_all_types_of_players ;
   https://www.videogamer.com/news/super-smash-bros-melee-was-too-technical-says-game-director
4. **Regra de empate visível e curta**: anunciar na tela "EMPATE: round extra, quem acertar primeiro
   vence" em vez de silêncio ou recomeço. https://ssbwiki.com/Tournament_legal_(SSB4)
5. **Tela de teste de teclado antes do modo**, mostrando as teclas dos dois times acesas ao mesmo
   tempo, para descobrir ghosting no notebook da festa antes da partida.
   https://www.microsoft.com/applied-sciences/projects/anti-ghosting-demo
6. **Aviso de contramão / boia errada** grande e imediato no Kite, sem piscar em saltos ou giros
   rápidos (usar velocidade e distância à próxima boia ao longo de alguns quadros).
   https://forums.unrealengine.com/t/racing-game-how-would-you-make-a-wrong-direction-detection-on-a-circular-curved-track/1314888 ;
   https://assertchris.itch.io/bouncy-cars/devlog/235278/when-is-a-racer-on-the-right-track
7. **Água-viva com aviso antes de perseguir** (brilho ou som) e velocidade um pouco abaixo da do
   kite em linha reta, para fugir ser possível com habilidade.
   https://oreilly.com/library/view/ai-for-game/0596005555/ch02.html
8. **Catch-up suave e explicável** (corte mais disponível para quem está atrás), não aleatório.
   https://gamedeveloper.com/design/rubber-banding-as-a-design-requirement
9. **Checklist do ensaio na TV**: Modo Jogo ligado, notebook na tomada (sem economia de energia que
   derruba o rAF), tela sem suspensão, teste de 144 Hz se for monitor.
   https://www.rtings.com/tv/tests/inputs/input-lag

## Prioridade sugerida (pelo que vi do código)
- Alta: 1 e 27 (passo variável no Kite e no Mercado), 6 (teclado compartilhado, só no ensaio),
  17 e 18 (ordem de processamento dos times: rodar tudo espelhado), 21 e 23 (bot do Kite com
  invariantes de parede e de volta), 12 (folga para atraso da TV).
- Média: 2 (toque curto no Ringue), 7, 8, 9, 13, 14, 20.
- Baixa: 3, 4, 5, 10, 11, 15, 16, 19, 22, 24, 25, 26.
