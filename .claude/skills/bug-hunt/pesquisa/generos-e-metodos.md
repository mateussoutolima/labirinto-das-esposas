# Bugs típicos por gênero e metodologia de QA (pesquisa para a skill de caça a bugs)

Cada item: **padrão**, **por que acontece**, **como detectar** (simulação/invariante ou teste manual), **fonte**.
As fontes são, na maioria, textos de praticantes, wikis e artigos acadêmicos. Onde a fonte é fraca ou só
de comunidade, isso está dito. Os números de outros jogos (janelas de frames etc.) servem de referência, não de regra.

---

## A. Falhas por gênero

### A1. Labirinto/masmorra procedural (sementes, chaves e portas, alcançabilidade)

1. **Chave atrás da própria porta (softlock de progressão)**
   - Por quê: o item que abre um bloqueio é sorteado em qualquer sala, inclusive numa que só se alcança depois do bloqueio (ou depois de outro bloqueio posterior).
   - Detectar: para cada semente, BFS a partir do início tratando como parede todo bloqueio ainda não resolvido; cada item/chave do bloqueio k precisa estar no conjunto alcançável sem passar por k nem pelos seguintes. Rodar em milhares de sementes. Toda semente que falhar vira teste de regressão.
   - Fonte: https://bugnet.io/blog/how-to-fix-key-and-door-progression-softlock-in-gen ; https://www.boristhebrave.com/2021/02/27/lock-and-key-dungeons

2. **Grafo de dependências (mission graph) com ciclo ou ordem impossível**
   - Por quê: com vários bloqueios (pedra+picareta, obstáculo de marido, itens de busca), a dependência A→B→A pode surgir sem ninguém ver.
   - Detectar: montar explicitamente o grafo "o que é preciso para abrir X" e checar se é um DAG e se existe uma ordenação topológica que o jogador consegue seguir a partir da sala inicial. Resolver o jogo com um "solver" guloso (pega tudo o que alcança, abre tudo o que pode, repete até travar) e comparar com a meta.
   - Fonte: https://www.boristhebrave.com/2021/02/27/lock-and-key-dungeons ; https://www.boristhebrave.com/2021/04/10/dungeon-generation-in-unexplored/ ; https://journals.flvc.org/FLAIRS/article/view/135299

3. **Gerar, validar, sortear de novo (e o que pode dar errado nisso)**
   - Por quê: o padrão seguro é validar e repetir com outra semente, mas o laço de nova tentativa pode ficar infinito (configuração em que nada cabe) ou usar uma semente derivada não reprodutível.
   - Detectar: medir o número de tentativas por semente (máximo e percentis) com a escalação maior possível; pôr um limite e um erro explícito. Garantir que a tentativa n derive da semente de forma determinística.
   - Fonte: https://kindatechnical.com/game-development/procedural-generation-dungeons-terrain-and-content

4. **Reprodutibilidade de semente quebrada por mudança de versão**
   - Por quê: qualquer mudança no gerador (ordem de sorteios, um `Math.random()` extra) muda o mapa da mesma semente, e o bug relatado "na semente X" some.
   - Detectar: registrar semente + versão do gerador no relatório; ter um teste "golden" com algumas sementes e o hash do mapa gerado; nada de `Math.random` fora do PRNG semeado.
   - Fonte: https://bugnet.io/blog/bug-reporting-for-games-with-procedural-dungeons

5. **Item/personagem dentro de parede, fora do mapa ou sobreposto**
   - Por quê: coordenadas de célula versus de pixel, desvio de um (off-by-one) na borda, dois sorteios caindo na mesma célula.
   - Detectar: invariante por semente: toda entidade em célula de chão, dentro dos limites, sem duas entidades na mesma célula (a não ser quando for de propósito); distância mínima entre entidades que deviam ficar longe.
   - Fonte: https://gist.github.com/MarioLiebisch/e7b5202db7387b3a9698 (geração básica) ; https://pcgworkshop.com/archive/cooper2025softlocks.pdf (softlocks em níveis gerados)

6. **Softlock "sem querer" (Unintentionally Unwinnable) e salas sem saída**
   - Por quê: estados em que o jogador não perde mas também não consegue avançar (preso entre paredes, item consumido, porta fechada atrás).
   - Detectar: robô aleatório (monkey) com detector de progresso: se nenhum marcador de progresso muda em N minutos de jogo simulado, registrar a semente e o estado. Manualmente: tentar voltar por onde veio depois de cada bloqueio.
   - Fonte: https://tvtropes.org/pmwiki/pmwiki.php/Main/SoftLock ; https://tvtropes.org/pmwiki/pmwiki.php/Main/DeadEndRoom ; https://giantbomb.com/wiki/Concepts/Unwinnable_State

7. **Dois labirintos "iguais" que não são justos**
   - Por quê: mesma planta, mas maridos/itens em posições diferentes podem dar a um time um caminho bem mais curto.
   - Detectar: para cada semente, calcular o comprimento do percurso ótimo (TSP aproximado: início → todos os maridos/itens → saída) de cada time e medir a diferença; meta de diferença máxima em %. Ver também item A5.
   - Fonte: https://www.comp.nus.edu.sg/~bhojan/papers/ARENA-2014.pdf ; https://arxiv.org/html/2503.18748v1

8. **Ajuda por tempo que quebra a regra de vitória**
   - Por quê: uma ajuda (bússola, tochas, chamar quem falta) muda estado de progresso ou abre atalhos; disparada no meio de um diálogo, pode sobrescrever estado da UI.
   - Detectar: invariante "saída abre só com todos os maridos"; no simulador, forçar cada ajuda em todos os momentos possíveis (antes, durante e depois de cada diálogo/luta) e checar a invariante.
   - Fonte: princípio geral de invariantes de estado, https://www.offerzen.com/blog/ensuring-that-my-super-fast-simulation-was-simulating-the-right-thing-property-based-testing

### A2. Diálogos e quiz

9. **Avanço duplo / texto pulado ao segurar o botão**
   - Por quê: o mesmo aperto é lido em dois quadros (isDown em vez de JustDown), ou o aperto que completa a digitação do texto também avança para a próxima caixa.
   - Detectar: teste automatizado segurando A por 1 s e por 1 quadro: contar caixas avançadas (deve ser 1). Separar "completar texto" de "avançar". Debounce depois de cada avanço.
   - Fonte: https://itch.io/post/9482380 ; https://bugs.scummvm.org/ticket/5421 ; https://www.speedrun.com/posts/29o8w

10. **Aperto que "atravessa" a troca de cena**
    - Por quê: a tecla que fechou o diálogo continua apertada quando a cena seguinte (luta, quiz) começa e já escolhe a primeira opção; ou o estado da tecla se perde com a cena pausada.
    - Detectar: no browser, apertar e segurar A durante cada transição; checar que a cena nova ignora teclas já seguradas no primeiro quadro (exigir soltar antes).
    - Fonte: https://phaser.discourse.group/t/justdown-event-when-switching-scene/2952 ; https://phaser.discourse.group/t/issue-when-holding-keyboard-input-as-the-scene-restart/12540 ; https://urls.greenkeeper.io/photonstorm/phaser/issues/3822

11. **Laço de resposta errada (tentar de novo sem fim, ou sem saída)**
    - Por quê: depois de errar, o quiz volta para a mesma pergunta sem mudar nada; ou o "tentar de novo" repõe estado de forma incompleta (cursor fora das opções, contador não zerado).
    - Detectar: robô que sempre erra e robô que erra k vezes e depois acerta; checar que a partida termina (ou a ajuda dispara) e que o cursor sempre aponta para uma opção válida. Checagem estática: `certa` ∈ opções (o projeto já tem `checar.js`).
    - Fonte: https://tvtropes.org/pmwiki/pmwiki.php/Main/SoftLock (classe geral de softlock)

12. **Texto que estoura a caixa / corta palavra / some fora da tela**
    - Por quê: frases escritas por pessoas diferentes, nomes longos, acentos e fontes bitmap de largura fixa; metade da tela no modo dividido.
    - Detectar: varrer todos os textos de conteúdo e medir com a mesma função de quebra de linha do jogo (número de linhas ≤ limite, palavra maior que a linha). Técnica da pseudolocalização: inflar strings em 30% e ver onde quebra.
    - Fonte: https://docs.godotengine.org/en/stable/tutorials/i18n/pseudolocalization.html ; https://docs.unity3d.com/Packages/com.unity.localization@1.2/manual/Pseudo-Localization.html

### A3. Batalhas por turnos (estilo Pokémon e Duelo de cartas/golpes)

13. **Batalha infinita (stall)**
    - Por quê: cura ≥ dano, os dois só defendem, efeitos que anulam o outro; a série Pokémon chegou a ter batalhas sem fim (dois Wobbuffet com Leftovers) e precisou de Struggle com recuo e da "Endless Battle Clause".
    - Detectar: no simulador, limite de turnos e contagem de partidas que chegam a ele (deve ser 0 ou quase); procurar o par de estratégias que mais demora. Regra de desempate garantida (dano crescente, morte súbita).
    - Fonte: https://bulbapedia.bulbagarden.net/wiki/Struggle_(move) ; https://pokemondb.net/pokebase/241575/battle-never-wobbufets-facing-each-other-holding-leftovers ; https://www.smogon.com/forums/threads/balanced-hackmons.3489849/post-6521930

14. **Efeitos que empilham sem limite (status overflow)**
    - Por quê: buff/debuff aplicado de novo soma em vez de renovar; multiplicadores compostos explodem. Pokémon limita estágios a -6..+6 e o golpe falha no limite.
    - Detectar: invariante a cada evento: todo atributo/estágio dentro de [min, max]; robô que usa sempre o mesmo golpe de buff 100 vezes. Teste de propriedade: aplicar o efeito duas vezes = regra documentada (renova ou soma até teto).
    - Fonte: https://bulbapedia.bulbagarden.net/wiki/Stat_modifier ; https://www.dragonflycave.com/statstages.aspx

15. **HP negativo, acima do máximo, ou fracionário**
    - Por quê: dano subtraído sem `max(0, ...)`, cura sem `min(max, ...)`, multiplicadores gerando decimais que aparecem na tela.
    - Detectar: invariante `0 ≤ hp ≤ hpMax` e `Number.isInteger(hp)` depois de cada evento, em milhares de lutas aleatórias.
    - Fonte: conservação/limites como invariante de estado, https://www.starknet.io/cairo-book/ch104-02-03-fuzz-testing.html ; https://cmu-313.github.io/assets/pdfs/17-pbt.pdf

16. **Empate não tratado (os dois caem no mesmo turno)**
    - Por quê: recuo, veneno no fim do turno ou dano refletido derrubam os dois; o código checa "A morreu?" antes de "B morreu?" e dá a vitória a quem foi checado depois.
    - Detectar: gerar estados com HP baixo dos dois lados e golpes de recuo/efeito de fim de turno; checar que o resultado é a regra escrita (empate, ou desempate explícito), não a ordem do `if`.
    - Fonte: https://www.wikipedia.org/wiki/Tie_(draw) (empate por KO duplo) ; https://bulbapedia.bulbagarden.net/wiki/Struggle_(move)

17. **Erro de vez (turno pulado, IA joga duas vezes, efeito de "perde a vez" que nunca acaba)**
    - Por quê: o contador de turnos de um status não é decrementado em algum caminho (ex.: quando o alvo troca ou o efeito é reaplicado).
    - Detectar: invariante de alternância (o log de ações nunca tem o mesmo time duas vezes seguidas, salvo por efeito explícito) e "todo status com duração termina em ≤ N turnos".
    - Fonte: https://fast-check.dev/docs/advanced/model-based-testing/ (máquina de estados com comandos e checagem de modelo)

18. **Vantagem de quem começa**
    - Por quê: em jogos por turnos, começar costuma valer alguns pontos percentuais (xadrez ~2 a 5%; UNO e Commander mostram vantagem consistente).
    - Detectar: no simulador, separar a taxa de vitória por "quem começou"; meta de ±3 pontos, com intervalo de confiança (ver B6). Compensação: sorteio, o segundo ganha algo.
    - Fonte: https://arxiv.org/pdf/2004.00377 ; https://arxiv.org/pdf/2509.09867 ; https://playgroup.gg/commander/turn-order ; https://tvtropes.org/pmwiki/pmwiki.php/Main/FirstPlayerAdvantageMitigation

### A4. Corrida (Kite)

19. **Corte de pista / checkpoints fora de ordem**
    - Por quê: o jogo só checa se a linha de chegada foi cruzada, ou aceita checkpoints em qualquer ordem; quem perdeu um checkpoint e pegou o seguinte ganha o anterior "de graça".
    - Detectar: robô que vai direto do início à chegada e robô que pula cada checkpoint; volta não pode contar. Medir o atalho geométrico máximo entre checkpoints consecutivos (corda versus percurso).
    - Fonte: https://www.speedrun.com/post/ssvvn (Super Sprint) ; https://www.speedrun.com/posts/0w7yp ; https://forums.unrealengine.com/t/rocket-racing-speed-run-checkpoint-core-engine-bug/1926790.md

20. **Volta na contramão / cruzar a chegada de trás para frente**
    - Por quê: o gatilho de chegada não olha o sentido; dá para ganhar volta indo e voltando sobre a linha.
    - Detectar: robô que oscila sobre a linha de chegada; robô que corre o percurso ao contrário. A contagem só pode subir com a sequência completa de checkpoints no sentido certo.
    - Fonte: https://forums.forza.net/t/win-a-circuit-race-going-the-opposite-direction/92426

21. **Contagem de voltas com desvio de um (largada conta como volta, ou falta uma)**
    - Por quê: o carro nasce em cima/atrás da linha; respawn em checkpoint conta como passagem; estado não zerado entre corridas faz a corrida seguinte acabar na hora.
    - Detectar: teste com robô perfeito: com V voltas configuradas, a corrida termina exatamente depois de V passagens válidas; rodar duas corridas seguidas na mesma cena e checar que a segunda começa com tudo zerado.
    - Fonte: https://itch.io/t/1645784/lap-calculations-are-broken ; https://speedrun.com/wacky_races_starring_dastardly_and_muttley/guides/lio5e ; https://itch.io/post/8817959

22. **Atravessar paredes/obstáculos em alta velocidade (tunneling)**
    - Por quê: colisão checada só na posição final do quadro; com velocidade > espessura do obstáculo por passo, o objeto passa por cima.
    - Detectar: teste de propriedade: lançar o objeto contra cada parede/água-viva/boia com velocidades de 0 até o máximo possível (inclusive com impulsos somados) e checar colisão; ou subpassos / varredura (swept) quando `v*dt > raio`.
    - Fonte: https://docs.unity3d.com/2022.1/Documentation/Manual/ContinuousCollisionDetection.html ; https://cims.nyu.edu/gcl/papers/2021-CCD.pdf

23. **Vantagem de lado na largada**
    - Por quê: posições de largada diferentes (por dentro da primeira curva, mais perto do primeiro checkpoint, vento) dão vantagem fixa a um time.
    - Detectar: robôs idênticos trocando de lado; taxa de vitória por lado com intervalo de confiança; distância ótima de cada largada até o primeiro checkpoint.
    - Fonte: https://arxiv.org/html/2503.18748v1 ; https://www.comp.nus.edu.sg/~bhojan/papers/ARENA-2014.pdf

24. **Ajuda de quem está atrás (rubber-band) que vira injustiça, ou item que decide sozinho**
    - Por quê: o item de cortar a linha do outro ou a recuperação mal dosada faz a corrida ser decidida pelo sorteio; jogadores percebem "elástico" como trapaça.
    - Detectar: medir no simulador quantas corridas trocam de líder depois do item e a correlação "pegou o item → venceu"; se ~100%, o item decide sozinho. Mario Kart dá itens por posição e distância, e o casco azul pune o líder sem ajudar muito o último.
    - Fonte: https://tvtropes.org/pmwiki/pmwiki.php/Main/RubberBandAI ; https://gamedeveloper.com/design/rubber-banding-as-a-design-requirement ; https://en.wikipedia.org/wiki/Blue_shell ; https://mariowiki.com/Mario_Kart_7_item_probability_distributions

### A5. Corrida de compras / coleta (Mercado)

25. **Lista impossível ou item fora de alcance**
    - Por quê: produto da lista que não está na planta, prateleira bloqueada, mesmo produto pedido aos dois times quando só existe um.
    - Detectar: para cada sorteio de lista: todo produto existe, está numa célula alcançável a partir da entrada, e as listas dos times são disjuntas (o projeto já exige isso).
    - Fonte: análogo à alcançabilidade em PCG, https://arxiv.org/pdf/2201.10334v2

26. **Percurso desequilibrado entre as listas**
    - Por quê: a mesma quantidade de itens não é o mesmo trabalho; uma lista concentrada num corredor é bem mais rápida.
    - Detectar: calcular o percurso ótimo (TSP pequeno, força bruta até ~8 itens) de cada lista a partir da entrada e até o caixa; diferença máxima entre times como meta; rodar milhares de sorteios.
    - Fonte: https://arxiv.org/html/2503.24099v1 ("balanceado = os dois vencem igualmente em simulação") ; https://arxiv.org/html/2407.11396v1 (o equilíbrio simulado nem sempre é o percebido)

27. **"Manias" (atrasos) que empilham ou travam**
    - Por quê: duas manias ao mesmo tempo, mania sorteada no último item, mania que impede pegar o produto que falta.
    - Detectar: invariante: a lista sempre pode ser completada; tempo máximo de atraso acumulado limitado; testar mania disparada no primeiro e no último quadro da compra.
    - Fonte: classe geral de softlock, https://tvtropes.org/pmwiki/pmwiki.php/Main/SoftLock

### A6. Luta em tempo real (Ringue, 60 fps)

28. **Combos infinitos e laços**
    - Por quê: um golpe dá vantagem ≥ startup de si mesmo, ou o agarrão/empurrão leva de volta à mesma situação. Desenvolvedores raramente planejam infinitos; Skullgirls criou um detector de laço (IPS) para dar escapatória.
    - Detectar: a partir da tabela de frames, para cada golpe A e B checar se `hitstun(A) - recovery(A) ≥ startup(B)` e procurar ciclos no grafo "A conecta em B"; robô que repete a mesma sequência e mede o maior combo. Usar decaimento de hitstun e escalonamento de dano como trava.
    - Fonte: https://www.gamesradar.com/the-art-of-the-infinite-combo ; https://skullgirls.com/?p=234 ; https://wiki.gbl.gg/w/Skullgirls/Combo_Mechanics ; https://www.dustloop.com/w/BBCSE/Damage ; https://superjumpmagazine.com/how-damage-scaling-holds-fighting-games-together

29. **Golpe indefensável por acidente (unblockable)**
    - Por quê: duas coisas acontecendo no mesmo quadro (ex.: Street Fighter IV não deixa defender no quadro em que o Ultra ativa, então um projétil que acerta nesse quadro vira indefensável); projétil durante o levantar.
    - Detectar: varrer todos os pares (evento A no quadro t, evento B no quadro t+k, k ∈ -3..3) e checar que um defensor segurando defesa sempre defende; testes específicos de "mesmo quadro".
    - Fonte: https://words.infil.net/w01-bugs-p4.html ; https://words.infil.net/w01-bugs-p2.html ; https://tvtropes.org/pmwiki/pmwiki.php/GoodBadBugs/FightingGame

30. **Agarrão em laço / levantar sem proteção**
    - Por quê: depois de um agarrão o atacante chega antes de o defensor poder agir, e agarra de novo; jogos como Guilty Gear Strive dão uns 5 quadros de proteção contra agarrão ao levantar e depois de defender.
    - Detectar: robô que só agarra contra robô que tenta escapar: medir se o defensor tem algum quadro em que uma ação o salva; tabela "vantagem depois do agarrão" ≤ 0 sem proteção.
    - Fonte: https://itch.io/post/13921240 ; https://ki.infil.net/basics3.html ; https://engineered.at/articles/third-strike-defensive-and-offensive-mechanics

31. **Buffer de entrada que transforma um aperto em duas ações**
    - Por quê: o buffer guarda o aperto e não o consome ao usá-lo; ou a janela é longa demais e golpes saem "sozinhos".
    - Detectar: teste com uma única entrada: o número de ações iniciadas é 1; consumir o buffer ao usar; documentar a janela (Tekken usa ~8 quadros). Teste de entradas no mesmo quadro (A+B).
    - Fonte: https://dgmiwiki.wpi.edu/mechanic/input_buffer ; https://hotspawn.com/fgc/guide/tekken-8-taking-advantage-of-the-input-buffer ; https://www.wayline.io/blog/art-of-input-buffering

32. **Troca de lado (pular por cima, canto) que inverte defesa ou deixa lutadores sobrepostos**
    - Por quê: o lutador vira de frente no quadro errado; "defesa = segurar para trás" usa o lado antigo; empurrão no canto gera sobreposição ou atravessa a parede.
    - Detectar: invariantes: caixas de empurrão nunca se sobrepõem; os dois sempre dentro do ringue; o lado de cada um bate com a posição relativa em todos os quadros fora de animação. Teste de pulo por cima no meio e no canto, dos dois lados (Street Fighter 6 tirou o cruzamento no canto).
    - Fonte: https://dustloop.com/w/HKD (glossário: crossup/cross under) ; https://exputer.com/news/games/street-fighter-6-removes-cross-ups/ ; https://primagames.com/eguides/street-fighter-v-eguide/glossary/p-s

33. **Fim de round: KO duplo, tempo esgotado com vida igual, KO no último quadro**
    - Por quê: o código decide pelo primeiro `if` que checa; o relógio zera no mesmo quadro de um KO; vida igual no tempo esgotado.
    - Detectar: estados forçados: os dois com 1 de vida trocando golpe no mesmo quadro; tempo acabando no quadro do KO; vida igual. Resultado = regra escrita (ex.: Fatal Fury COTW: KO duplo = empate no round; vida igual no tempo = empate), e a partida ainda termina (sem round infinito de empates).
    - Fonte: https://snk-corp.co.jp/webmanual/fatalfury-cotw/rule/?lang=en-US ; https://kotaku.com/double-ko-leads-to-do-over-in-tekken-7-match-1795605986 ; https://www.wikipedia.org/wiki/Tie_(draw)

34. **Vantagem de P1/P2 (ordem de processamento)**
    - Por quê: o código processa P1 antes de P2 no mesmo quadro: em trocas simultâneas, P1 acerta primeiro, ou P1 vence empates de prioridade.
    - Detectar: espelhar: rodar a mesma luta com os lutadores trocados de lado e de índice e comparar o resultado (deve ser o espelho exato); taxa de vitória por lado em robôs idênticos.
    - Fonte: https://words.infil.net/w01-bugs-p5.html (bugs de interações simultâneas) ; https://arxiv.org/html/2503.18748v1 (equilíbrio por posição)

35. **Passo de tempo variável quebrando a tabela de frames**
    - Por quê: lógica de luta ligada ao `delta` do navegador em vez de quadros fixos; em monitor de 120 Hz, ou com a aba em segundo plano, golpes ficam mais rápidos ou pulam quadros; um acumulador sem teto faz "espiral da morte" depois de travar.
    - Detectar: rodar as regras com passo fixo e um acumulador com teto; teste no navegador com o laço forçado a 30, 60 e 144 Hz e com a aba escondida e mostrada de novo.
    - Fonte: https://gafferongames.com/post/fix_your_timestep/ ; https://medium.com/@tglaiel/how-to-make-your-game-run-at-60fps-24c61210fe75

### A7. Torneio e placar

36. **Desempate indefinido no placar final**
    - Por quê: número par de partidas, ou modos com empate; sem regra escrita, o código escolhe o primeiro time do array.
    - Detectar: gerar todas as sequências de resultados para N partidas (inclusive empates) e checar que o placar sempre aponta um vencedor ou mostra "empate" de forma explícita; regra de desempate documentada (confronto direto, partida extra, sorteio).
    - Fonte: https://help.start.gg/article/tiebreakers ; https://printyourbrackets.com/tiebreaker-in-round-robin-tournaments.html ; https://arxiv.org/pdf/2206.03961

37. **Estado que vaza de uma partida para outra**
    - Por quê: cenas reaproveitadas, variáveis em `this` não zeradas no `create`, checkpoints e contadores que sobram (ver A4/21).
    - Detectar: teste "jogar a mesma coisa duas vezes": rodar o modo, voltar, rodar de novo e comparar o estado inicial com o de uma página recém-aberta (snapshot das chaves de `this` de cada cena). Fazer em cadeia no torneio (modo A → B → A).
    - Fonte: https://bugnet.io/blog/qa-testing-for-long-session-stability ; https://www.speedrun.com/posts/0w7yp (checkpoints não zerados entre corridas)

38. **Vitória registrada duas vezes, ou nenhuma**
    - Por quê: o gancho de vitória é chamado num `update` que roda mais de um quadro antes da transição, ou por dois caminhos (KO e tempo).
    - Detectar: contar chamadas a `Torneio.vitoria` por partida (deve ser exatamente 1, ou 0 em empate); robô que vence no último quadro possível.
    - Fonte: invariante de "exatamente uma vez", https://fast-check.dev/docs/advanced/model-based-testing/

---

## B. Metodologia de QA para dev solo + agente de IA

39. **Invariantes por evento**
    - O quê: listar condições que valem em todo quadro/turno (HP em [0, max], entidades dentro do mapa, um único vencedor, saída fechada sem todos os maridos, contagem de voltas monotônica) e checá-las depois de cada `passo`. Fuzz sem asserção só pega exceção; a asserção é o que pega bug de lógica.
    - Fonte: https://cmu-313.github.io/assets/pdfs/17-pbt.pdf ; https://www.starknet.io/cairo-book/ch104-02-03-fuzz-testing.html

40. **Testes baseados em propriedades e em modelo (fast-check)**
    - O quê: gerar sequências aleatórias de comandos válidos (golpes, movimentos), aplicar no sistema real e num modelo simplificado, e comparar; o fast-check reduz (shrink) a sequência que falhou até um caso mínimo. Funciona em Node sem bundler, mas o projeto não tem npm: dá para escrever um gerador mínimo à mão, com semente.
    - Fonte: https://fast-check.dev/docs/advanced/model-based-testing/ ; https://github.com/dubzzz/fast-check ; https://www.offerzen.com/blog/ensuring-that-my-super-fast-simulation-was-simulating-the-right-thing-property-based-testing

41. **Varredura de sementes (seed sweep)**
    - O quê: rodar o gerador para 10 mil+ sementes e escalações, checar alcançabilidade e invariantes, guardar as sementes que falham como regressão. Medir também tentativas de geração e tempo.
    - Fonte: https://bugnet.io/blog/bug-reporting-for-games-with-procedural-dungeons ; https://kindatechnical.com/game-development/procedural-generation-dungeons-terrain-and-content

42. **Testes macaco (entradas aleatórias) com detector de travamento**
    - O quê: robô que aperta botões aleatórios (inclusive pausa, voltar, segurar) por minutos de jogo simulado; checar exceções, invariantes e "progresso parado". Um modo `-monkey` achou bugs graves em poucas execuções; o mesmo autor reiniciava um nível centenas de vezes. Limite: robôs aleatórios pouco avançam; misturar com robôs que seguem o objetivo.
    - Fonte: https://gamesfromwithin.com/lechimp-vs-dr-chaos/ ; https://arxiv.org/pdf/2102.13026v1.pdf ; https://www.gamedeveloper.com/programming/testing-games-with-ai-bots

43. **Replays determinísticos**
    - O quê: gravar só a semente e as entradas por quadro; repetir deve dar o mesmo estado (hash por quadro). Isso vira reprodução de bug e teste de regressão. Cuidado com `Math.random` fora do PRNG, ordem de iteração de objetos e tempo do relógio de parede. Em JS, ponto flutuante é IEEE no mesmo motor, mas evite depender de `Math.sin` etc. entre navegadores.
    - Fonte: https://gafferongames.com/post/deterministic_lockstep/ ; https://gafferongames.com/post/floating_point_determinism ; https://www.gamedeveloper.com/design/opinion-synchronous-rts-engines-and-a-tale-of-desyncs

44. **Simulação de equilíbrio com intervalo de confiança**
    - O quê: a vitória é binomial; com n lutas, use intervalo de Wilson. Para afirmar que 50% ± 5 pontos com 95% de confiança, precisa de ~400 partidas por confronto; para ± 2 pontos, ~2.400; 10 partidas (7-3) dão um intervalo de 35% a 93%, inútil. Para comparar duas versões, teste binomial exato contra p = 0,5. Ajuste para muitas comparações (muitos confrontos → alguns saem da faixa por acaso).
    - Fonte: https://strategy.channelfireball.com/mtg/channelmagic-articles/magic-math-how-many-games-do-you-need-for-statistical-significance-in-playtesting/ ; https://www.codingame.com/playgrounds/1984/statistical-significance-is-my-new-bot-really-better-than-the-previous-one/the-formulas ; https://arxiv.org/pdf/2503.18748

45. **Testes de longa duração (soak)**
    - O quê: repetir o ciclo título → modo → fim → título por horas (ou centenas de vezes) e medir memória, número de objetos/tweens/listeners e texturas; uma curva que sobe e não desce é vazamento. O bug que só aparece na segunda partida é o mais comum em cenas reaproveitadas.
    - Fonte: https://bugnet.io/blog/how-to-soak-test-a-game-for-memory-leaks ; https://bugnet.io/blog/qa-testing-for-long-session-stability ; https://en.wikipedia.org/wiki/Soak_testing

46. **Heurísticas de jogabilidade para revisão (HEP/PLAY, Federoff, Pinelle)**
    - O quê: listas de checagem para avaliar sem jogadores: Federoff (2002) dividiu em interface, mecânica e jogabilidade; Desurvire et al. (HEP, CHI 2004) em jogabilidade, história, mecânica e usabilidade; PLAY (2009) é a versão refinada para fases iniciais; Pinelle (CHI 2008) tirou 10 heurísticas de usabilidade de 108 resenhas (ex.: resposta consistente aos controles, mostrar o estado do jogo, deixar pular cenas não jogáveis, permitir aprender os controles). Para festa: o jogador entende o objetivo em segundos? sabe de que time é? sabe por que perdeu?
    - Fonte: https://hci.rwth-aachen.de/materials/conferences/CHI2004/2p1509.pdf ; https://link.springer.com/doi/10.1007/978-3-642-02774-1_60 ; https://course.khoury.northeastern.edu/is4300f13/ssl/pinelle-chi08.pdf ; https://dl.digra.org/index.php/dl/article/download/712/712

47. **Gravidade versus prioridade**
    - O quê: escala comum: bloqueador (o jogo não roda / a festa para), crítico (trava, softlock, perde progresso), maior (lógica errada com contorno), menor (UI), trivial (cosmético). Separar gravidade (o que o bug faz) de prioridade (o que corrigir primeiro: perto da festa, um softlock raro pode valer mais que um texto feio frequente).
    - Fonte: https://bugnet.io/blog/bug-severity-classification-for-game-developers ; https://en.training.qatestlab.com/blog/technical-articles/category-bug-game/ ; https://marker.io/blog/bug-severity-vs-priority

48. **Cartas de teste exploratório (session-based)**
    - O quê: sessões curtas (60 a 120 min, ou 15 a 30 para um agente) com uma carta "Explorar <área> com <recurso> para descobrir <informação>", e no fim notas, bugs e dúvidas. Ex.: "Explorar a troca de cena do diálogo para a luta segurando A para descobrir entradas que atravessam"; "Explorar o Ringue no canto com pulos por cima para descobrir trocas de lado erradas".
    - Fonte: https://en.wikipedia.org/wiki/Session-based_testing ; https://www.ida.liu.se/~TDDD04/labs/2019/exploratory_testing/stqe-sbtm.pdf ; https://www.infoq.com/articles/session-based-test-management

49. **Lista de casos de borda (para qualquer modo)**
    - Primeiro quadro: entrada já apertada ao entrar na cena (A2/10); valores ainda não iniciados.
    - Último quadro: vitória/KO/tempo no mesmo quadro (A6/33); ajuda disparando no quadro da vitória.
    - Dois eventos no mesmo quadro/turno: os dois caem, os dois pegam o mesmo item, os dois cruzam a chegada (A3/16, A6/29).
    - Valores-limite: 0 e máximo de HP, de voltas, de maridos por time (0, 1, todos), lista com 1 item, nome mais longo, escalação com um time vazio.
    - Pausa durante transição, tween ou diálogo; voltar ao título no meio de uma animação; aba escondida (o `requestAnimationFrame` para e o delta salta).
    - Repetição: segunda partida seguida, torneio com o mesmo modo duas vezes (B45).
    - Controles: desconectar o controle no meio, dois times apertando ao mesmo tempo, teclado e controle juntos.
    - Fonte: https://gafferongames.com/post/fix_your_timestep/ (delta grande) ; https://urls.greenkeeper.io/photonstorm/phaser/issues/3822 (teclas com cena pausada) ; https://words.infil.net/w01-bugs-p4.html (mesmo quadro)

50. **Relatório de bug reproduzível**
    - O quê: todo bug com semente, versão (commit), modo, escalação, passos e, se houver, o replay de entradas; transformar em teste antes de corrigir.
    - Fonte: https://bugnet.io/blog/bug-reporting-for-games-with-procedural-dungeons
