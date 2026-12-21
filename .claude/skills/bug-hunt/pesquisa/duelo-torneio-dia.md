# Frente C: turnos (Duelo), meta (Torneio) e o dia da festa

Cada item traz: **padrão**, **mecanismo**, **como detectar aqui** (simulação node, invariante,
teste no navegador ou passo do checklist) e **fonte**. Onde a fonte só traz o contexto e a
aplicação ao nosso jogo é dedução minha, o item diz "(dedução)".

Li `src/duelo-regras.js` e `src/torneio.js` só para mirar a detecção. Isto não é uma auditoria
do código.

---

## Parte 1: Duelo por turnos 3x3

### C1. Efeito que acumula ou renova sem limite
- **Padrão:** aplicar o mesmo status de novo soma turnos ou reinicia o contador. Um time que
  repete o golpe mantém o outro preso para sempre (a "trava de sono" dos primeiros Pokémon).
- **Mecanismo:** `st[k] = DURACAO` reatribuído a cada acerto, ou `st[k] += n`. No Pokémon, a
  regra de "um status principal por vez" existe justamente para impedir isso.
- **Detectar:** invariante no simulador, depois de cada ação: `f.st[k] <= DURACAO_MAX` para todo
  k. Contar também a maior sequência de vezes perdidas seguidas por um mesmo marido (sono mais
  carga) e falhar se passar de 3.
- **Fonte:** https://bulbapedia.bulbagarden.net/wiki/Sleep_(status_condition)

### C2. Contador de efeito que zera ou congela na troca
- **Padrão:** o contador de sono reinicia quando o marido sai e volta (Pokémon Gen V), ou fica
  congelado no banco, ou some de vez. Trocar vira uma "cura grátis", ou o efeito volta inteiro.
- **Mecanismo:** o status mora no lutador e o contador só anda para o ativo. No nosso `fimDaVez`,
  o contador só desconta de `ativo(d, l)`. Se `trocar` não limpa `st`, o efeito espera no banco.
  Isso pode ser intencional, mas precisa ser uma regra escolhida.
- **Detectar:** teste dirigido no node. Aplicar o efeito, trocar, trocar de volta e conferir
  `st` antes e depois contra a regra escrita. No simulador, medir a taxa de trocas usadas logo
  depois de levar um efeito: se trocar for sempre a melhor resposta, aparece aí.
- **Fonte:** https://bulbapedia.bulbagarden.net/wiki/Sleep_(status_condition) (diferenças por geração)

### C3. Efeito que conta na vez errada
- **Padrão:** um efeito de "2 vezes" dura 1 ou 3, porque desconta na vez do outro ou desconta
  duas vezes por rodada. A tela diz "não está mais confuso" antes de ele agir.
- **Mecanismo:** o desconto acontece no fim de qualquer vez em vez de só na vez do dono. Em
  `fimDaVez` há a condição `l === lado || f.st[k] > DURACAO`, que desconta do lado oposto quando
  o valor passa da duração. É uma regra sutil, e por isso merece um teste.
- **Detectar:** teste de tabela: para cada efeito, registrar em quantas **vezes do próprio
  dono** ele atuou. Esperado: igual a `DURACAO`. Rodar com o primeiro a jogar sendo 0 e sendo 1.
- **Fonte:** https://www.smogon.com/forums/threads/bug-reports-v3-0-read-op-before-posting.3634749/ (bugs de ordem de dano residual)

### C4. Ação depois do desmaio (golpe múltiplo, carga, devolução)
- **Padrão:** o golpe carregado sai sozinho contra um alvo que já caiu, a devolução ("contra")
  dispara de um marido desmaiado, o autodano da confusão derruba alguém que já estava no chão.
  O Showdown teve bugs desse tipo (golpe de dois turnos depois de um K.O.).
- **Mecanismo:** a fila de eventos continua depois de `hp <= 0`, sem conferir `caiu` antes de
  cada passo. A `carga` é limpa no desmaio do dono, mas e quando o **alvo** troca ou cai antes
  da carga sair?
- **Detectar:** invariante no simulador: nenhum evento de dano tem como origem um lutador com
  `hp <= 0`, e nenhum tem como alvo um lutador com `caiu`. Caso dirigido: carregar,
  o outro troca e a carga sai. Ela deve acertar o que entrou, e isso precisa ser a regra escolhida.
- **Fonte:** https://www.smogon.com/forums/posts/7792443/ (multi-turn move after faint); https://bulbapedia.bulbagarden.net/wiki/Fainting

### C5. Vida negativa ou acima do máximo na tela
- **Padrão:** a barra desenha largura negativa, o texto mostra "-12/100", ou a cura passa do
  máximo (escudoCura mais cura no mesmo turno).
- **Mecanismo:** `hp -= dano` sem `Math.max(0, ...)` e cura sem `Math.min(max, ...)`.
- **Detectar:** invariante no simulador, depois de cada evento: `0 <= hp <= max` (ou permitir
  hp negativo nas regras, mas a tela sempre usar `Math.max(0, hp)`). No navegador, forçar um
  golpe de 999 e olhar a barra.
- **Fonte:** padrão geral de bugs de RPG; https://bulbapedia.bulbagarden.net/wiki/Fainting (dano limitado à vida restante)

### C6. Troca forçada que trava
- **Padrão:** o ativo cai, e o menu de escolha do próximo não aparece, aparece para o time
  errado, ou deixa escolher o desmaiado. Ou cai o último e o menu abre com a lista vazia.
- **Mecanismo:** a troca forçada é um estado à parte (não é "a vez de alguém"), e o código
  da tela só sabe esperar a vez. Bulbapedia: em batalhas duplas, o substituto só entra no fim
  do turno.
- **Detectar:** teste de cena por automação: para cada ordem de desmaio (o 1º, 2º e 3º de cada
  lado, inclusive os dois na mesma vez), conferir que sempre existe uma entrada válida que avança
  a cena (`vez` definida, ou menu de troca com pelo menos um vivo, ou `vencedor`). Invariante:
  `vencedor != null || vivos(d, vez).length > 0`.
- **Fonte:** https://bulbapedia.bulbagarden.net/wiki/Double_Battle

### C7. K.O. duplo e empate
- **Padrão:** os dois últimos caem no mesmo golpe (devolução, autodano). O resultado fica
  indefinido, ou a regra muda conforme a ordem dos eventos. Nem a comunidade de Pokémon
  concorda sobre quem vence nesse caso.
- **Mecanismo:** nosso `fimDaVez` decide "vence quem levou o golpe" (`1 - lado`). A regra é
  boa, mas precisa ser explicada na tela, senão parece bug.
- **Detectar:** o simulador conta a frequência de K.O. duplo e o vencedor de cada um. No
  navegador, forçar o caso e ler a frase final em voz alta: ela explica **por que** aquele time
  venceu?
- **Fonte:** https://pokemondb.net/pokebase/370084/who-wins-the-battle-following-situations-where-pokemon-faint ; https://bitbucket.org/PInsurgence/insurgence/issues/2377/having-all-of-yours-and-an-opponents

### C8. Vantagem de quem começa
- **Padrão:** num jogo por turnos simétrico, quem joga primeiro costuma vencer mais. O Hearthstone
  compensa com a "Moeda", o Codenames com uma carta a menos.
- **Mecanismo:** quem começa dá um golpe a mais antes do desempate por vida. Com 3 maridos por
  lado, a vantagem pode se repetir a cada entrada.
- **Detectar:** no `tools/duelo.js`, separar o resultado por `primeiro` (0 ou 1) com os
  **mesmos** trios: `P(vence | começou)`. Mais de 55% indica vantagem real. Para enxergar uma
  vantagem de 3 pontos, são precisas umas 4 mil lutas por condição (ver C11). Compensar, se for
  preciso: quem começa não usa especial na 1ª vez, ou o segundo começa com escudo.
- **Fonte:** https://big-stupid-jellyfish.github.io/GFMath/pages/files/first-turn.pdf ; https://kotaku.com/your-chances-of-winning-a-hearthstone-match-if-you-go-f-1618405129 ; https://tvtropes.org/pmwiki/pmwiki.php/Main/FirstPlayerAdvantageMitigation

### C9. Escudo e cura com usos que viram retranca
- **Padrão:** a cura vale mais do que o dano médio que o outro tira entre duas curas. Os dois
  lados se curam, e a luta não acaba (o nosso Ringue já teve a "retranca de 10 min").
- **Mecanismo:** cura de 35 com 2 usos, mais o escudo que cura 8 (`escudoCura`), contra o dano
  por vez. Escudos alternados (`ultEscudo` impede repetir) mais cura podem esticar a luta.
- **Detectar:** o simulador registra a distribuição do **número de vezes** por luta (mediana,
  p95, máximo) e falha se o p95 passar de um teto (ex.: 30 vezes, umas 4 a 5 min na tela).
  Rodar também com um robô "só defende" contra um "só ataca": ele não pode vencer mais de 50%.
- **Fonte:** https://www.research.google/blog/leveraging-machine-learning-for-game-development/ (robôs que expõem estratégia dominante)

### C10. Estratégia dominante (robô ingênuo vence robô esperto)
- **Padrão:** um único golpe (o Especial, por exemplo) é sempre a melhor escolha. A luta vira
  "aperta A". Já aconteceu aqui ("só Especial").
- **Mecanismo:** o valor esperado de um golpe é maior que o dos outros em quase todo estado.
- **Detectar:** colocar no `duelo.js` uma liga de robôs: aleatório, sempre o golpe mais forte,
  guloso (o melhor dano esperado na hora), e um que pensa uma jogada à frente (minimax raso).
  Aleatório contra guloso deve perder bem (a escolha importa), e nenhuma política fixa de um
  golpe deve passar de 55% contra o guloso. Mostrar também a frequência de uso de cada golpe pelo
  guloso: se um golpe aparece em mais de 60% das escolhas, ele domina.
- **Fonte:** https://arxiv.org/pdf/1908.01423 (agentes de vários níveis para medir equilíbrio); https://arxiv.org/html/2602.06232v1

### C11. Quantas lutas simular para confiar no número
- **Padrão:** "deu 53% em 200 lutas, está equilibrado" quando o intervalo de confiança vai de
  46% a 60%.
- **Mecanismo:** a margem de 95% de uma proporção é ±1,96·√(p(1−p)/n). Com p≈0,5: n=400 dá ±4,9
  pontos, n=1.000 dá ±3,1, n=4.000 dá ±1,55 e n=10.000 dá ±0,98. Para afirmar que um confronto
  está entre 45% e 55% (a meta do CLAUDE.md), o ponto estimado ± margem tem que caber na faixa:
  com 1.000 lutas, só um resultado entre 48,1% e 51,9% prova isso. Quando o número é extremo (ou
  n pequeno), use o intervalo de Wilson. Testar 28 confrontos de uma vez gera falsos alarmes:
  com 5% de erro em cada um, espere 1 ou 2 "desequilibrados" por acaso. Rode de novo com outra
  semente antes de mexer.
- **Detectar:** o `duelo.js` imprime o intervalo de Wilson ao lado de cada % e marca só os
  confrontos cujo intervalo **inteiro** sai da faixa. Padrão: 2.000 lutas por confronto
  (±2,2), com os dois lados começando o mesmo número de vezes (lutas pareadas: a mesma
  semente com a ordem invertida corta a variância).
- **Fonte:** https://arxiv.org/html/2406.16171v1 (Wilson; resultados correlacionados reduzem o n efetivo)

### C12. RNG que não é independente na simulação
- **Padrão:** o simulador usa a mesma semente para todos os confrontos, ou um gerador fraco, e
  os resultados ficam correlacionados. A margem real é maior que a calculada.
- **Mecanismo:** quando os resultados são correlacionados, o tamanho efetivo da amostra cai. No
  estudo citado, 4.101 jogos correlacionados valeram o mesmo que metade disso independentes.
- **Detectar:** rodar o `duelo.js` duas vezes com sementes diferentes. A diferença entre as
  duas medidas deve ficar dentro de ~1,4× a margem. Se passar, há correlação ou bug de semente.
- **Fonte:** https://arxiv.org/html/2406.16171v1

### C13. Sorteio de quem começa visível e justo
- **Padrão:** o sorteio parece sempre favorecer o mesmo time (viés de percepção ou de verdade,
  como `Math.random() < 0.5` com outro código consumindo o RNG antes).
- **Mecanismo:** sem animação, o grupo não vê o sorteio e desconfia.
- **Detectar:** no node, chamar a função real do sorteio 10 mil vezes e conferir 50% ±1. Na
  tela, mostrar o sorteio (moeda ou roleta) e dizer o nome do time que começa (dedução).
- **Fonte:** https://tvtropes.org/pmwiki/pmwiki.php/Main/FirstPlayerAdvantageMitigation

### C14. Turno perdido sem explicação (sono, carga)
- **Padrão:** a vez do time "pula" e ninguém entende. Em grupo, isso vira "travou?".
- **Mecanismo:** `inicioDaVez` devolve `perdeu: true`, e a tela mostra um texto curto que some
  rápido. Na Gen II do Pokémon, o marido acordado age na hora porque a perda de vez frustrava.
- **Detectar:** no navegador, forçar sono com `rng` fixo e cronometrar quanto tempo a frase
  fica na tela (mínimo de ~2 s, ou esperar A). Medir também, no simulador, a % de vezes perdidas
  por luta (meta: menos de 10%).
- **Fonte:** https://bulbapedia.bulbagarden.net/wiki/Sleep_(status_condition)

---

## Parte 2: Torneio (coletânea de minijogos com placar)

### C15. Bônus de fim que vira o resultado
- **Padrão:** Mario Party dá estrelas bônus no fim, e quem perdeu a festa inteira vence. A crítica
  é constante, e o Jamboree e o Lego Party deram um jeito de tirar isso.
- **Mecanismo:** pontos escondidos ou sorteados no fim valem mais que o desempenho.
- **Detectar:** checklist de design: cada partida vale 1 ponto, sem bônus escondido, e o
  placar diz em voz alta quanto cada coisa vale. Se houver desempate sorteado, mostrar que ele
  só existe no empate.
- **Fonte:** https://gamesradar.com/games/puzzle/with-super-mario-party-jamboree-nintendos-finally-letting-you-cut-out-the-random-nonsense-thats-defined-its-multiplayer-games-for-decades ; https://kotaku.com/mario-party-a-game-for-people-who-want-to-watch-the-wo-508907727

### C16. Empate sem regra clara ou com regra confusa
- **Padrão:** o torneio termina 2 a 2 e ninguém sabe o que acontece. Mario Party resolve com
  dado. A MarioWiki discute como ranquear empates a zero, sinal de que a regra confunde.
- **Mecanismo:** número par de partidas, ou um modo que pode empatar (K.O. duplo no Ringue,
  tempo esgotado), mais um placar que não sabe dar meio ponto.
- **Detectar:** teste no navegador (ou um teste de unidade do `Torneio`): rodar todas as
  combinações de vitória de um torneio de N partidas, inclusive "ninguém venceu" se algum modo
  puder terminar sem vencedor. Conferir que o placar sempre termina em vencedor, empate
  declarado ou oferta de desempate, nunca numa tela sem saída. O nosso `torneio.js` oferece
  "A: desempate (sorteado) / B: terminar empatado". Confirmar que o B não é apertado sem querer
  por quem acabou de perder (ver C20).
- **Fonte:** https://www.mariowiki.com/Talk:Star_Catchers ; https://en.wikipedia.org/wiki/Mario_Party

### C17. Placar que não se lê nem se entende de longe
- **Padrão:** o placar mostra números pequenos, sem dizer "falta 1 para vencer". O grupo pergunta
  "quem está ganhando?".
- **Mecanismo:** placar pensado para quem está a 50 cm da tela.
- **Detectar:** passo do checklist: a 3 m da TV, uma pessoa que não jogou consegue dizer o placar
  e quantas partidas faltam em 5 segundos. Texto principal com pelo menos ~28 px reais na TV de
  1080p (ver C27).
- **Fonte:** https://developer.amazon.com/docs/fire-tv/design-and-user-experience-guidelines.html

### C18. Eliminado ou perdedor que fica parado e desliga
- **Padrão:** no Fall Guys, quem é eliminado espera até 10 minutos olhando outro jogador. Um
  crítico chama a eliminação de maior falha do jogo e sugere pontos no lugar dela.
- **Mecanismo:** sem papel para quem está atrás, o time que perde a 1ª partida desliga ou
  sai para pegar bebida.
- **Detectar:** checklist de design: nenhum modo deixa um time só assistindo mais de ~1 min. O
  placar mostra que ainda dá para virar ("quem vencer a próxima empata"). No `tools/duracao.js`
  e nos simuladores, medir o tempo que o time perdedor fica esperando o vencedor (no Labirinto,
  as ajudas por tempo já atacam isso).
- **Fonte:** https://medium.com/onetwentyeight/fall-guys-can-and-should-be-better-47eda6622ff5 ; https://wccftech.com/review/fall-guys-falling-in-and-out-of-love

### C19. Ritmo: sessão longa demais e intervalo morto
- **Padrão:** a Jackbox mira sessões de 15 a 20 min por jogo e trata o ritmo ("uma tarefa por
  vez, saber sempre o que fazer a seguir") como princípio. Torneio com 5 modos mais instruções
  pode passar de uma hora.
- **Mecanismo:** cada modo tem escolha, instruções e fim com créditos, e o tempo entre o fim de
  uma partida e o começo da próxima se soma.
- **Detectar:** cronometrar no navegador um torneio de 3 partidas, do primeiro A ao placar
  final, e separar **tempo jogando** de **tempo em menus**. Meta: menus abaixo de 20% do total.
  Somar a mediana dos simuladores (`duracao.js`, `kite.js`, `mercado.js`, `luta.js`, `duelo.js`)
  para prever um torneio. Recomendação: torneio padrão de 3 partidas, e o Labirinto como final
  separado.
- **Fonte:** https://builtin.com/articles/jackbox-games-design-party-pack ; https://techcrunch.com/?p=1983469

### C20. Saída acidental do torneio
- **Padrão:** um aperto em B/Esc ou um "voltar" no lugar errado acaba com uma hora de placar. Já
  aconteceu aqui, e o `Torneio.volta()` foi a correção.
- **Mecanismo:** qualquer botão de sair que funcione com um aperto só, mais uma tela de fim que
  aceita entrada logo ao aparecer, enquanto o time ainda está apertando o botão da partida.
- **Detectar:** teste por automação: em cada cena de cada modo com `Torneio.ativo`, apertar B, Esc,
  Start e A segurados por 200 ms, um por vez, e conferir que o torneio continua (`Torneio.ativo`
  e o placar intactos). Toda tela de resultado ignora entrada no primeiro ~0,8 s (dedução,
  porque é a mesma família do "A que fecha a pausa age no jogo").
- **Fonte:** https://bugnet.io/blog/qa-testing-for-tutorial-and-onboarding-flows (caminhos de pular e sair precisam de teste próprio)

### C21. Recarregar a página perde o torneio
- **Padrão:** o Chrome trava, alguém aperta F5 ou Cmd+R, ou fecha a aba, e o placar vai junto.
- **Mecanismo:** placar só em memória. Em `file://`, o `localStorage` existe no Chrome, mas a
  origem de arquivo local é tratada à parte e o comportamento não é especificado (o Firefox, por
  exemplo, isola cada arquivo).
- **Detectar:** decidir: ou o placar mora em `localStorage` (com `try/catch`, e testado abrindo
  o `dist/jogo-das-noivas.html` por `file://` no Chrome da festa: jogar 1 partida, recarregar e
  ver o placar), ou o checklist tem "placar anotado num papel também". O mais barato é o papel.
- **Fonte:** https://groups.google.com/a/chromium.org/g/blink-dev/c/--KjSROtcMQ ; https://bugzilla.mozilla.org/show_bug.cgi?id=1730419

### C22. Ninguém lê as instruções
- **Padrão:** num teste, só 2 de 10 jogadores entenderam as regras pelo tutorial de texto. Com
  tutorial jogando, quase 100% entenderam. Os jogadores também pulam avisos na tela.
- **Mecanismo:** quem está no sofá não lê um parágrafo. Lê quem está com o controle, e lê
  rápido.
- **Detectar:** em cada `window.Instrucoes[id]`, no máximo ~3 linhas curtas e um desenho dos
  botões. Teste com uma pessoa que nunca viu o modo: depois da tela de instruções, ela diz o
  objetivo em uma frase? Os primeiros 10 s de cada modo precisam ensinar jogando (dedução).
- **Fonte:** https://gdevelop.io/blog/improve-game-tutorials ; https://gamedeveloper.com/business/no-one-reads-text-in-a-tutorial ; https://pandaqi.itch.io/package-party/devlog/113554/27-why-playtesting-matters-a-lot

### C23. Pista de progresso ausente
- **Padrão:** nos comentários de jogos de casamento no itch.io, jogadores pedem um contador
  ("9/10 convidados") ou uma seta para saber o que fazer.
- **Mecanismo:** quem faz o jogo sabe o objetivo, o convidado não.
- **Detectar:** em cada modo, o HUD mostra o progresso em número ("2/3 maridos", "volta 1/3",
  "4/7 itens"). Checklist: tirar uma foto da TV no meio de cada modo e ver se o progresso aparece.
- **Fonte:** https://itch.io/post/12307805 (comentários em jogos de casamento; ver também https://jamjie.itch.io/our-wedding-adventure)

---

## Parte 3: o dia da festa (notebook na TV, controles, Chrome)

### C24. Overscan: bordas cortadas na TV
- **Padrão:** pelo HDMI, a TV corta 3 a 5% de cada borda. O placar no canto, o relógio e a
  linha de baixo das instruções somem. A Apple documenta o problema. Às vezes os dois lados (Mac
  e TV) fazem overscan, e o ajuste do Mac some de novo quando a tela apaga.
- **Mecanismo:** a TV trata a entrada como vídeo, não como computador.
- **Detectar:** checklist: na TV da festa, mudar a entrada para modo PC/Computador ou "Ajuste à
  tela"/"Just Scan"/"Screen Fit". Ou usar o controle Underscan em Ajustes > Monitores. Ter uma
  tela de teste com moldura de 1 px e marcas nos 4 cantos (a cena `controles` pode desenhá-la).
  No jogo, manter texto importante a 5% das bordas, a "área segura" (dedução).
- **Fonte:** https://support.apple.com/102202 ; https://discussions.apple.com/thread/252993206

### C25. Taxa de atualização e resolução da TV
- **Padrão:** a TV em 4K ou 120 Hz muda a velocidade de um jogo que conta quadros em vez de
  tempo. O Ringue roda a 60 qps e o Kite tem física. Em 4K, o Phaser escala e o pixel art borra
  ou fica com pixels desiguais.
- **Mecanismo:** passo preso ao `requestAnimationFrame` sem acumulador. Em escala não inteira,
  os pixels ficam de tamanhos diferentes.
- **Detectar:** checklist: em Ajustes > Monitores, fixar 1920×1080 a 60 Hz. No navegador, abrir
  `game.loop.actualFps` no console durante uma luta. Teste prévio: forçar 120 Hz num monitor e
  cronometrar um round do Ringue (deve durar o mesmo). Isso é a frente B, mas o passo do checklist
  é desta.
- **Fonte:** https://developer.chrome.com/blog/background_tabs (rAF depende da tela e da visibilidade)

### C26. Som pela TV: não sai, sai pelo notebook ou cai no meio
- **Padrão:** o som sai pelo alto-falante do notebook. Ou o Mac não volta ao HDMI depois de a
  TV desligar e ligar. Ou o áudio pelo HDMI para quando a tela dorme.
- **Mecanismo:** a saída padrão do macOS não muda sozinha, ou muda de volta depois da suspensão.
- **Detectar:** checklist: com o cabo ligado, em Ajustes > Som > Saída, escolher a TV, com o
  volume do Mac em 100% e o da TV num nível conhecido. Tocar a música de teste do jogo antes de
  os convidados chegarem. Se cair, trocar para o alto-falante interno e voltar para o HDMI.
  Levar uma caixinha de som com P2 como reserva.
- **Fonte:** https://discussions.apple.com/thread/254085010 ; https://discussions.apple.com/thread/255131952

### C27. Texto ilegível do sofá
- **Padrão:** a Amazon (Fire TV) pede corpo de texto de no mínimo ~28 px em 1080p, e há quem
  defenda 34 a 36 px. Fontes finas e texto sobre fundo movimentado somem. Em tela dividida, cada
  metade tem 960 px de largura, então o texto de cada time é ainda menor.
- **Mecanismo:** o jogo é feito a 50 cm do monitor. A fonte de pixel art escalada por um fator
  não inteiro fica borrada.
- **Detectar:** captura da tela em 1920×1080 e medida da altura da letra maiúscula (em px reais)
  nos diálogos, quiz, placar e instruções. Checklist: alguém de óculos, do ponto mais longe do
  sofá, lê uma pergunta do quiz em voz alta.
- **Fonte:** https://developer.amazon.com/docs/fire-tv/design-and-user-experience-guidelines.html ; https://en.wikipedia.org/wiki/10-foot_user_interface ; https://gameaccessibilityguidelines.com/?p=3285

### C28. Suspensão, protetor de tela e "Não perturbe"
- **Padrão:** no meio da explicação, a tela apaga. Ou aparece uma notificação do WhatsApp por
  cima da pergunta (e revela uma surpresa). Ou o Mac dorme ao fechar a tampa.
- **Mecanismo:** o macOS não conta jogo com gamepad (nem áudio por USB-C ou HDMI) como
  atividade.
- **Detectar:** checklist: rodar `caffeinate -d -i` no Terminal (ou usar o Amphetamine), deixar o
  notebook ligado na tomada, com a tampa aberta, e ativar o Foco "Não perturbe". Fechar WhatsApp,
  Slack, Mail e o Messages. Desligar a Central de Atualizações automáticas nesse dia.
- **Fonte:** https://discussions.apple.com/docs/DOC-250011066 ; https://discussions.apple.com/thread/256174108

### C29. Bluetooth: controle que não pareia, cai ou atrasa
- **Padrão:** dois controles funcionam e o terceiro derruba os outros. O Wi-Fi de 2,4 GHz atrapalha
  o Bluetooth. Um DualSense pareado deixa o Wi-Fi lento. Com pilha fraca, o controle desconecta no
  meio. E controle que reconecta pode trocar de índice no Gamepad API e mudar de time (já
  aconteceu aqui).
- **Mecanismo:** Bluetooth e Wi-Fi de 2,4 GHz dividem a faixa. Num salão cheio de celulares, a
  interferência sobe.
- **Detectar:** checklist: pilhas novas e um par de reserva, ou controles carregados na véspera,
  e cabos USB à mão. Notebook no Wi-Fi de 5 GHz ou fora do Wi-Fi (o jogo é offline). Parear os
  controles no próprio dia, na sala da festa, e abrir a cena `controles` para confirmar cada um no
  time certo. Teste prévio: desligar e religar o controle do Time A no meio de uma partida e
  conferir que o Time B não muda.
- **Fonte:** https://support.apple.com/102319 ; https://community.intel.com/t5/Wireless/AX200-bluetooth-disconnection-with-multiple-game-controllers/m-p/1542407

### C30. Controle "não aparece" até apertar um botão
- **Padrão:** o Chrome só expõe o gamepad depois de um botão ou eixo **apertado com a página em
  foco**. Quem ligou o controle antes de abrir o arquivo acha que ele não funciona.
- **Mecanismo:** proteção contra fingerprinting. O `gamepadconnected` só dispara depois do
  aperto.
- **Detectar:** a tela de título (ou a cena `controles`) diz "aperte um botão no controle" e
  mostra os controles reconhecidos. Teste: abrir o arquivo com os controles já ligados e ver se a
  primeira tela orienta.
- **Fonte:** https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API ; https://web.dev/articles/gamepad

### C31. Som bloqueado até o primeiro gesto (autoplay)
- **Padrão:** a música do título não toca até alguém apertar algo. Um `AudioContext` criado antes
  do gesto nasce `suspended`. E um botão de **gamepad** pode não contar como ativação do usuário,
  como clique ou tecla contam.
- **Mecanismo:** a política de autoplay do Chrome (desde o 71, também para Web Audio).
- **Detectar:** teste no Chrome da festa, abrindo por `file://` com um perfil limpo: só com o
  gamepad, sem tocar no teclado ou no mouse, chegar ao título e ver se há música. Se não houver,
  o checklist inclui "clicar na tela uma vez depois de abrir". Conferir que o `src/main.js` chama
  `resume()` na tecla, no clique e no toque. Reserva para a festa: abrir o Chrome com
  `--autoplay-policy=no-user-gesture-required`.
- **Fonte:** https://developer.chrome.com/blog/web-audio-autoplay ; https://developer.chrome.com/blog/autoplay

### C32. Tela cheia que sai com Esc
- **Padrão:** o jogo usa Esc para pausar, e no Chrome em tela cheia (pela API) o Esc também sai
  da tela cheia. Cada pausa encolhe a janela, e a barra de abas aparece na TV.
- **Mecanismo:** o Esc sai da tela cheia por padrão. A Keyboard Lock API segura o Esc (o
  navegador só sai com Esc segurado por 1,5 a 2 s), mas só com tela cheia iniciada por
  JavaScript e, desde o Chrome 130, com permissão.
- **Detectar:** checklist: usar a tela cheia do **sistema** (Ctrl+Cmd+F ou o botão verde) ou o
  modo apresentação do Chrome, e testar Esc, pausa e voltar. Ou mapear a pausa para outra tecla
  além do Esc (P, Start). Testar as duas maneiras antes.
- **Fonte:** https://developer.chrome.com/blog/better-full-screen-mode ; https://developer.chrome.com/docs/capabilities/web-apis/keyboard-lock

### C33. Aba em segundo plano ou janela coberta para o jogo
- **Padrão:** alguém abre outra aba para procurar uma música, ou o Spotify cobre a janela, e o
  `requestAnimationFrame` para. Os relógios (`Match.startAt`, ajudas, rounds) que usam
  `Date.now()` continuam andando, e ao voltar as ajudas disparam todas de uma vez ou o round
  acabou.
- **Mecanismo:** o Chrome não chama rAF em aba escondida e limita os timers (1/s, e 1/min
  depois de um tempo).
- **Detectar:** teste no navegador: no meio do Labirinto, trocar de aba por 60 s, voltar e
  conferir o relógio e as ajudas. Correção possível: pausar sozinho no
  `visibilitychange` (dedução).
- **Fonte:** https://developer.chrome.com/blog/background_tabs ; https://developer.chrome.com/blog/timer-throttling-in-chrome-88

### C34. Atualização do Chrome ou do macOS no dia
- **Padrão:** o Chrome mostra "Atualizar e reiniciar", ou reinicia, ou uma versão nova muda
  uma política (autoplay, permissão de teclado). O macOS pede para reiniciar.
- **Mecanismo:** atualização automática em segundo plano.
- **Detectar:** checklist: atualizar Chrome e macOS **2 ou 3 dias antes** e testar o
  `dist/` inteiro nessa versão. No dia, não aceitar atualização. Levar também o arquivo num
  pendrive e ter um segundo navegador testado (Safari ou Firefox) como plano B.
- **Fonte:** https://developer.chrome.com/docs/capabilities/web-apis/keyboard-lock (mudança de permissão no Chrome 130, exemplo de política que muda entre versões)

### C35. Engajamento real é baixo: planeje para quem só assiste
- **Padrão:** num casamento com um "jogo de conquistas", só 10 a 15% dos convidados jogaram
  ativamente, mas o jogo envolveu quem só assistia.
- **Mecanismo:** festa não é sessão de jogo: as pessoas entram e saem.
- **Detectar:** checklist de design: cada modo é divertido de **assistir** (anúncios grandes,
  sons, reações). Qualquer pessoa pode pegar o controle no meio sem tutorial. Ter um "mestre de
  cerimônias" que explica em voz alta.
- **Fonte:** https://offbeatwed.com/wedding-achievements-game/

### C36. O jogo dura mais que a atenção da festa
- **Padrão:** a meta do Labirinto já é de 17 a 20 min, e o simulador tende a subestimar.
  Somando Torneio, intervalo e a explicação, a duração passa do que a festa aguenta, e o jantar,
  o bolo ou o DJ cortam o jogo no meio.
- **Mecanismo:** tempos humanos (`HUMANO`) são palpites, e quem joga pela 1ª vez é mais lento.
- **Detectar:** combinar com quem organiza a festa um **bloco de tempo** (ex.: 40 min) e montar o
  roteiro dentro dele: Labirinto (20) + Torneio de 3 partidas curtas (15) + folga (5). Ter um
  "botão de encerrar com dignidade": do placar do torneio, ir direto à vitória e aos créditos.
  Rodar `duracao.js` com a escalação da festa e somar 30% de margem.
- **Fonte:** https://techcrunch.com/?p=1983469 (sessões de 15 a 20 min como referência de ritmo)

---

## Checklist do dia da festa

**Na véspera**
1. Atualizar macOS e Chrome. Depois, `python3 tools/build.py` e copiar `dist/` para o notebook
   **e** para um pendrive. Abrir os dois HTML por `file://` e jogar 1 minuto de cada modo.
2. Rodar `node tools/checar.js`, `duelo.js`, `duracao.js --times=...` (a escalação da festa) e
   anotar a duração esperada (com +30%).
3. Carregar os controles (ou pôr pilhas novas) e separar pilhas de reserva, cabos USB e um
   adaptador HDMI de reserva.
4. Imprimir ou escrever num papel uma folha de placar do torneio (plano B se a página
   recarregar).

**Na chegada (antes dos convidados)**
5. Notebook na tomada, tampa aberta. `caffeinate -d -i` no Terminal. Foco "Não perturbe".
   Fechar WhatsApp, Mail, Messages e Slack. Recusar atualizações.
6. HDMI ligado. Em Ajustes > Monitores, 1920×1080 a 60 Hz, espelhado ou só a TV.
7. TV no modo PC/Jogo (corta o atraso) e em "Ajuste à tela"/"Just Scan" (sem overscan). Abrir a
   tela de teste e ver os 4 cantos.
8. Em Ajustes > Som > Saída, escolher a TV. Tocar a música do título. Acertar o volume com o
   barulho da sala.
9. Wi-Fi do notebook em 5 GHz ou desligado. Parear os controles na sala, abrir a cena
   `controles` e confirmar cada controle no time certo. Desligar e religar um deles e conferir
   que o outro não troca de time.
10. Abrir o jogo, **clicar uma vez na página** (libera o som e o foco) e pôr em tela cheia pelo
    sistema (Ctrl+Cmd+F). Apertar Esc e a pausa uma vez para ver que a tela cheia continua.
11. Do ponto mais longe do sofá, ler uma frase de diálogo e o placar.
12. Fechar todas as outras abas. Não usar o notebook para outra coisa durante o jogo.

**Durante**
13. Um "mestre de cerimônias" lê as instruções em voz alta e diz o objetivo numa frase.
14. Anotar o placar do torneio também no papel.
15. Se o som cair: Ajustes > Som > alto-falante interno e de volta para a TV. Se um controle cair:
    plugar o cabo. Se a página travar: recarregar e seguir o placar do papel.
16. Respeitar o bloco de tempo combinado. Se estourar, ir direto à final.

---

## Fontes consultadas
- Bulbapedia: https://bulbapedia.bulbagarden.net/wiki/Sleep_(status_condition), https://bulbapedia.bulbagarden.net/wiki/Fainting, https://bulbapedia.bulbagarden.net/wiki/Double_Battle, https://bulbapedia.bulbagarden.net/wiki/FRZ
- Smogon (bugs do simulador): https://www.smogon.com/forums/threads/bug-reports-v3-0-read-op-before-posting.3634749/, https://www.smogon.com/forums/posts/7792443/
- Empates: https://pokemondb.net/pokebase/370084/who-wins-the-battle-following-situations-where-pokemon-faint, https://bitbucket.org/PInsurgence/insurgence/issues/2377/having-all-of-yours-and-an-opponents
- Estatística e equilíbrio: https://arxiv.org/html/2406.16171v1, https://big-stupid-jellyfish.github.io/GFMath/pages/files/first-turn.pdf, https://arxiv.org/pdf/1908.01423, https://arxiv.org/html/2602.06232v1, https://www.research.google/blog/leveraging-machine-learning-for-game-development/, https://kotaku.com/your-chances-of-winning-a-hearthstone-match-if-you-go-f-1618405129, https://tvtropes.org/pmwiki/pmwiki.php/Main/FirstPlayerAdvantageMitigation
- Coletâneas: https://gamesradar.com/games/puzzle/with-super-mario-party-jamboree-nintendos-finally-letting-you-cut-out-the-random-nonsense-thats-defined-its-multiplayer-games-for-decades, https://kotaku.com/mario-party-a-game-for-people-who-want-to-watch-the-wo-508907727, https://www.mariowiki.com/Talk:Star_Catchers, https://en.wikipedia.org/wiki/Mario_Party, https://medium.com/onetwentyeight/fall-guys-can-and-should-be-better-47eda6622ff5, https://wccftech.com/review/fall-guys-falling-in-and-out-of-love, https://builtin.com/articles/jackbox-games-design-party-pack, https://techcrunch.com/?p=1983469
- Onboarding: https://gdevelop.io/blog/improve-game-tutorials, https://gamedeveloper.com/business/no-one-reads-text-in-a-tutorial, https://pandaqi.itch.io/package-party/devlog/113554/27-why-playtesting-matters-a-lot, https://bugnet.io/blog/qa-testing-for-tutorial-and-onboarding-flows
- Jogos de evento: https://offbeatwed.com/wedding-achievements-game/, https://jamjie.itch.io/our-wedding-adventure, https://itch.io/post/12307805
- TV, Mac e controles: https://support.apple.com/102202, https://discussions.apple.com/thread/252993206, https://discussions.apple.com/thread/254085010, https://discussions.apple.com/thread/255131952, https://discussions.apple.com/docs/DOC-250011066, https://discussions.apple.com/thread/256174108, https://support.apple.com/102319, https://community.intel.com/t5/Wireless/AX200-bluetooth-disconnection-with-multiple-game-controllers/m-p/1542407, https://developer.amazon.com/docs/fire-tv/design-and-user-experience-guidelines.html, https://en.wikipedia.org/wiki/10-foot_user_interface, https://gameaccessibilityguidelines.com/?p=3285
- Chrome e APIs: https://developer.chrome.com/blog/web-audio-autoplay, https://developer.chrome.com/blog/autoplay, https://developer.chrome.com/blog/better-full-screen-mode, https://developer.chrome.com/docs/capabilities/web-apis/keyboard-lock, https://developer.chrome.com/blog/background_tabs, https://developer.chrome.com/blog/timer-throttling-in-chrome-88, https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API, https://web.dev/articles/gamepad, https://groups.google.com/a/chromium.org/g/blink-dev/c/--KjSROtcMQ, https://bugzilla.mozilla.org/show_bug.cgi?id=1730419

Observação: o comportamento atual do `localStorage` por `file://` no Chrome não tem documento
oficial. A busca só achou discussões antigas, então confirme com um teste direto (C21). Os
números de interferência Bluetooth vêm de relatos de fórum, não de medições.
