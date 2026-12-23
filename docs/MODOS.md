# Modos de jogo: plano e workflow de cada entrega

O Caça ao Marido passa a ter uma **tela de modos** logo depois de carregar. Cada modo é uma entrega
separada, numa branch própria, com PR próprio.

| # | Entrega | O que é | Branch |
|---|---------|---------|--------|
| 1 | Tela de modos | Menu de entrada; o labirinto vira o primeiro modo | `modos/menu` |
| 2 | Duelo dos Maridos | Os times escolhem maridos e lutam 3 contra 3 | `modos/duelo` |
| 3 | Corrida de Kite | Corrida de kitesurf em tela dividida | `modos/kite` |
| 4 | Mercado | Compras em tela dividida: pegar a lista toda e passar no caixa | `modos/mercado` |
| 5 | Ringue dos Maridos | Luta de videogame: vida, relógio, pulo, defesa e especiais | `modos/ringue` |
| 6 | (depois) Celular | Duelo e corrida contra o computador no `index-solo.html` | `modos/celular` |

## Workflow de toda entrega

Cada entrega passa por estas etapas, nesta ordem. Uma etapa só começa quando a anterior está pronta.

1. **Branch:** saia da `main` atualizada (`git switch main && git pull && git switch -c modos/<nome>`).
2. **Desenho no papel:** escreva neste arquivo as regras, os controles e a tela do modo. O que
   depende de gosto (golpes, nomes, mapa) vai para o coordenador aprovar antes do código.
3. **Imagens e sons:** cada peça nova sai de um script em `tools/` (Pillow; `ffmpeg` para som), nunca
   desenhada à mão em `assets/`. Pixel art no tamanho dos bonecos (16 px no mundo, 48 px no retrato).
   Licença de terceiros vai para o README.
4. **Código:** cada modo fica no seu arquivo (`src/modo-<nome>.js`), uma IIFE que registra as cenas
   e se inscreve em `window.Modos`. O arquivo entra no bloco `BUILD:SCRIPTS` dos **dois** HTML e as
   cenas entram nas listas do `src/main.js`. Textos em português do Brasil.
5. **Equilíbrio no simulador:** cada modo ganha uma ferramenta em `tools/` (como o `duracao.js`)
   que joga milhares de partidas sozinha e mostra se alguém leva vantagem.
6. **Conferência:** `node --check` nos arquivos mexidos, `node tools/checar.js`, o simulador do modo
   e `python3 tools/build.py`.
7. **Teste no navegador:** os dois times no teclado (W A S D + F e setas + K), pausa, voltar ao
   menu, jogar duas vezes seguidas (as cenas são reaproveitadas: todo estado zera no `create`).
   Confira se o labirinto continua funcionando.
8. **Prints e entrada no `JOURNAL.md`.**
9. **Commit, push e PR** quando o coordenador pedir. O merge na `main` publica o jogo online.

**Pronto quando:** o simulador mostra equilíbrio, o teste no navegador passou nas duas rodadas e
o coordenador aprovou o PR.

## Entrega 1: tela de modos

- Depois do carregamento aparece o menu: o título, três cartões (Labirinto, Duelo dos Maridos,
  Corrida de Kite) e quem escolhe é qualquer um dos dois times (esquerda/direita + A).
- Um modo ainda não feito aparece como "em breve" e não abre.
- No título do Labirinto, B (ou Esc) volta ao menu. A pausa continua voltando para a escolha das
  jogadoras do modo em que se está.
- O celular continua indo direto ao Labirinto até os outros modos terem versão de celular.
- `?testar=Nome` continua pulando o menu.
- Os modos ficam numa lista, `window.Modos`: cada entrega nova só acrescenta um item.

## Entrega 2: Duelo dos Maridos

**Escolha dos maridos.** Os maridos ativos (hoje 7) aparecem em cartões (4 colunas quando passam de 6). Os times escolhem alternando
(A, B, B, A, A, B) até cada um ter 3. Um marido escolhido sai da lista: ninguém está nos dois times.
Atalho: Y usa os times da festa (`time: 1|2` dos maridos).

**Luta.** Como no Pokémon: vai um time por vez. O time da vez escolhe LUTAR (um dos 4 golpes do
marido em campo) ou TROCAR (põe outro marido, gastando a vez); o golpe acontece e a vez passa. Quem
começa é sorteado. Marido sem vida sai, e o dono escolhe quem entra. Vence quem derrubar os 3 do outro.
A arena ocupa a tela inteira; o menu abre do lado do time da vez e só o controle dele mexe.

**Mesmo nível para todos.** Todos têm 100 de vida e 4 golpes feitos com os mesmos moldes:

| Molde | Como funciona |
|-------|---------------|
| Certeiro | 24 a 28 de dano, nunca erra |
| Forte | 36 a 42 de dano, acerta 75% (ou vários golpes menores) |
| De efeito | 12 a 16 de dano e um efeito próprio por 2 vezes do rival |
| Especial | cura (2 usos) ou escudo que recupera um pouco (2 usos, não repete seguido) |

Os números finais estão em `src/duelo-regras.js` e foram acertados no simulador (`node tools/duelo.js`):
no 1 contra 1, todo confronto ficou entre 45% e 55%; nos 70 confrontos de trios possíveis com 7 maridos
(quem sobra fica de fora), entre 46% e 54%. Uma luta de trios dura umas 47 vezes (23 de cada time).
O forte do Braulio é um golpe só e acerta 72% (não 75%): com o sono e a cura juntos, ele ficava um
pouco à frente.

**Golpes por marido** (aprovados; cada golpe tem animação própria):

| Marido | Desenho | Certeiro | Forte | De efeito | Especial |
|--------|---------|----------|-------|-----------|----------|
| Nego | cabelo cacheado, sorrisão, smoking com gravata-borboleta vermelha | FUSCA AZUL! (o fusca atravessa a arena) | GRAVATA BUMERANGUE (a gravata gira e volta) | TOALHA MOLHADA (cobre o rival; MOLHADO: acerta menos) | SORRISÃO (estrelinhas; cura) |
| Bruno | óculos, cavanhaque, suéter azul | REFLEXO DOS ÓCULOS (raio de luz) | PILHA DE LOUÇA (pratos caem do alto) | É O TDAH! (CONFUSO: pode se atrapalhar e se machucar) | JÁ IA LAVAR! (escudo) |
| Jureg | cabelo preto, bigode, camisa escura | JÁ FAÇO! (investida) | ATAQUE DOS PITOTOS (três gatos, um golpe cada) | 5 MINUTINHOS (carrega; na vez seguinte bate forte e o escudo só segura metade) | SÓ MAIS UM CHOCOLATE (cura) |
| Kitcao | barba, camiseta verde-limão | CAMISA NEON (raio verde) | SHIVA E BUDA (dois cachorros, um golpe cada) | FAÇO COM CALMA (COM SONO: pode perder a vez) | HOME OFFICE (escudo com notebook) |
| Sulei | cachos, barba cheia, camisa preta | PANELA DE MASTERCHEF | RASANTE DE KITE (a pipa desce em rasante) | HÃ? FALA DE NOVO (devolve parte do próximo golpe) | PIZZA DO SULEI (cura) |
| Castelo | cabelo ondulado com mecha grisalha, óculos redondos, bigode, cavanhaque grisalho | ACHEI QUE ERA TOALHA (pano voando) | CENTRIFUGAÇÃO (gira o rival) | ROUPA ENCARDIDA (ENCARDIDO: bate mais fraco) | MAS FICOU LIMPINHO (limpa os efeitos e cura) |
| Braulio | cabelo castanho ondulado, barba curta, camiseta listrada marrom, corrente prateada | SKATEEE! (o skate atravessa a arena) | COMBO DE MAGIC (três cartas correm até o rival; um golpe só, 36 a 42, acerta 72%) | TÁ DORMINDO AINDA? (COM SONO: pode perder a vez) | RAMEN QUENTINHO (cura) |


## Entrega 3: Corrida de Kite

**Escolha.** Cada time escolhe quem veleja (cima/baixo): um dos maridos, com os do time primeiro, ou a
noiva do time. Os dois não podem pegar o mesmo marido. Esquerda/direita escolhe de 1 a 5 voltas
(3 de partida). Com os dois prontos (A), a corrida começa.

**Pista.** Mar visto de cima (6400 x 4000), desenhado à mão em `src/kite-regras.js`: praia à esquerda,
largada e chegada quadriculadas, 4 boias numeradas que precisam ser contornadas na ordem, uma ilha
com palmeiras no meio e quatro pedras perto do caminho. A pista é um corredor de 960 px em volta do
caminho das boias, fechado por paredões de pedra (como as rotas do Pokémon), para ninguém se perder
no mar aberto; fora dele o mar fica escuro. A colisão usa a distância até o caminho (`MAPA.pista`),
então não dá para atravessar o paredão; as pedras (`MAPA.paredes`, `assets/kite_pedra.png`) são só
desenho. As águas-vivas (20, a até 300 px do caminho) e as rajadas (8, dentro da pista; a que sai
dela nasce em outro ponto) são sorteadas a cada corrida. As duas partidas ficam à mesma distância da
primeira boia. O mapinha mostra o corredor e os paredões.

**Tela.** Dividida: uma câmera para cada time segue quem veleja. Cada metade mostra volta, próxima
boia, posição (1º ou 2º), as recargas de A e B, um mapinha e avisos. Um aro e uma seta na cor do time
apontam a próxima boia (só na metade daquele time).

**Controles.** Esquerda/direita viram (a prancha anda sozinha), baixo freia, A dá uma arrancada
(recarga de 5 s), B corta a linha da rival, Start ou Esc pausam.

**Regras.**
- **Cortar a linha:** com a rival a até 110 px, B corta. Só 2 cortes por corrida (tesourada que erra não gasta), recarga de 15 s. Cada aperto mostra uma tesoura e o aro do alcance.
- **Pipa perdida:** a pipa voa com o vento e cai na água, sempre dentro da pista (se o voo passaria
  do paredão, ela cai antes). Quem perdeu nada (bem mais devagar) até ela, aperta A 6 vezes para
  amarrar e volta a velejar.
- **Águas-vivas:** encostar deixa com metade da velocidade por 2,5 s (a tela pisca roxo e o controle
  vibra). Quem passa a até 380 px de uma água-viva é seguido por ela, devagar (55 px/s, contra 240 da
  prancha e 85 nadando): dá para fugir. Seguindo alguém, ela pulsa rápido e fica avermelhada. Ela não
  sai da pista, não se afasta mais de 700 px de casa, volta para casa sem ninguém por perto e descansa
  2,5 s depois de queimar alguém.
- **Rajadas:** círculos de vento com aro, riscos e setas que andam pela pista. A favor, até +55% de
  velocidade; contra, até -55%.
- **Pedras, ilha e paredão:** bater de frente freia quase tudo; encostar de lado no paredão só
  desliza, para ninguém ficar preso.
- Vence quem cruzar a chegada primeiro depois das voltas. No fim, quem venceu escolhe entre revanche,
  escolher de novo ou voltar aos modos.

**Simulador** (`node tools/kite.js [corridas] [voltas]`): confere o mapa (pontos dentro da pista,
pedras longe do paredão, partidas equidistantes) e põe dois robôs para correr. Com 3 voltas: ~53 s
por volta, ~2 min 37 s de corrida, 53% x 47% entre os lados, ~1 corte, ~28 águas-vivas e ~24 rajadas
por corrida (os robôs não desviam de nada; antes dos paredões eram ~10 e ~10). No fim, corridas com
comandos ao acaso conferem que ninguém atravessa o paredão nem fica preso nele e que toda pipa cai
dentro da pista.

## Entrega 4: Mercado

**Escolha.** Cada time escolhe quem faz as compras (cima/baixo: um marido ou a noiva do time) e,
juntos, o tamanho da lista (esquerda/direita, de 3 a 12 itens; 6 de partida). A marca que os dois
estão prontos.

**Loja.** Planta de 44 x 30 casas desenhada em `src/mercado-regras.js`, seguindo o layout comum de
supermercado: entrada à direita, hortifrúti logo na entrada, padaria, açougue e laticínios nas
paredes do fundo, congelados na lateral, gôndolas de mercearia, matinais, bebidas, doces, limpeza e
higiene no meio (com um corredor cruzando), e os caixas perto da saída. Os produtos mudam de
prateleira dentro da própria seção a cada partida. Cada time tem a sua lista, sorteada espalhando as
seções e sem nenhum produto em comum com a do outro (para um time não copiar o outro pela TV). Para
nenhuma sair mais fácil, a do Time B é, entre até 40 sorteadas, a de percurso mais parecido com o da
do Time A (`percurso`: do produto mais perto ao mais perto e depois ao caixa, cada time saindo da sua
entrada, `LARGADA`); a diferença mediana fica em ~1%.

**Controles.** Direcional anda, A pega o produto da prateleira em frente (só se estiver na lista) e
paga no caixa (só com tudo no carrinho), B abre e fecha a lista (riscado o que já foi pego).
Com a lista aberta, o boneco fica parado. Start ou Esc pausam.

**Lista de memória.** Na escolha, E ou O troca o modo da lista. De memória, a lista aparece só antes
da largada (4 s + 1,2 s por item) e depois não abre mais. Pega-se o que quiser (sem aviso de certo ou
errado) e paga-se quando quiser; o relógio conta até o limite (60 s + 20 s por item), e quem não pagou
até lá passa no caixa sem bônus. Quando os dois pagam, o placar mostra a lista de verdade e os pontos
(`PONTOS` e `pontuar` em `src/mercado-regras.js`), com a lista de cada time:
- +1 por produto da lista, -1 por produto de fora, 0 pelo que faltou;
- bônus de tempo: 1 ponto a cada 20 s que sobraram até o limite (25 s com 3 ou 4 itens);
- mais pontos vence; empate, quem pagou antes.

O bônus foi calibrado num simulador (pessoa que lembra 80% da lista e às vezes pega um produto errado).
Com 20 s por ponto, pular um item da lista para chegar antes ao caixa faz perder (vence 39% a 46%), e
quem anda 25% mais rápido (55% a 59%) ou lembra melhor (74% a 80%) ganha. Com 8 ou 12 s por ponto,
correr para o caixa compensaria; com 30 s ou mais, a velocidade quase não pesaria.

**Manias.** Alguns maridos têm manias que atrasam um pouco (`MANIAS` em `src/mercado-regras.js`). Para
não decidir a partida, toda mania devolve parte do atraso: depois dela, o marido anda mais rápido
por um tempo (`ANIMO`) ou ganha uma pista do próximo produto.

**Simulador** (`node tools/mercado.js [partidas]`): uma pessoa que procura cada produto (3 a 15 s)
e anda pelo caminho mais curto. Com 6 itens, ~1 min 20 s; as manias atrasam de 2 a 5 s e, com o
ânimo de 1,6x por 14 s, vencem entre 39% e 43% contra quem não tem mania.

## Entrega 5: Ringue dos Maridos

Luta de videogame de verdade, em tempo real, um contra um, na tela inteira (sem dividir). Gênero de
luta 2D com mecânicas comuns ao gênero; personagens, golpes, cenário e nomes são nossos.

**Escolha.** Cada time escolhe o seu lutador entre todos os maridos (cima/baixo) e aperta A quando
estiver pronto; os dois podem ser o mesmo marido (o segundo ganha outra cor de roupa). Depois, os
dois escolhem juntos o cenário (esquerda/direita, ou "sorteado"): festa, praia do kite, mercado,
churrasco e a cozinha de casa. B volta.

**Partida.** Melhor de 3 rounds (vence quem ganhar 2), 60 s por round. Vida 1000 para todos. No fim
do tempo vence quem tiver mais vida; empate (no tempo ou K.O. duplo) não dá o round a ninguém. Se
ninguém chegar a 2 rounds em 5, vence quem tiver mais rounds e, se ainda empatar, quem bateu mais
na partida; só sem nenhum dano a partida termina empatada (no torneio, o jogo se repete). Com 99 s
e empate valendo ponto, dois jogadores na retranca ficavam 10 minutos sem vencedor. A barra de
SUPER passa de um round para o outro. Avisos grandes: "ROUND 1", "LUTEM!", "K.O.!", "TEMPO!",
"PERFEITO!" (sem tomar dano).

**Tela.** Em cima: as barras de vida (a do Time A da esquerda, a do B da direita, com o nome e uma
estrela por round ganho), o KO e o relógio no meio. A vida perdida fica vermelha um instante
antes de sumir. Embaixo: a barra de SUPER de cada um. O cenário é fixo, do tamanho da tela; as
bordas são paredes (o canto). Nos cenários abertos, a torcida de convidados pula e bate palmas.

**Controles** (os mesmos de todos os lutadores; o lutador olha sempre para o rival):

| Comando | O que faz |
|---|---|
| Esquerda/direita | anda; segurar **para trás** defende |
| Cima (com diagonal) | pula parado, para frente ou para trás |
| Baixo | agacha; baixo + trás defende agachado |
| Frente, frente / trás, trás | corrida curta / passo para trás |
| A | soco (rápido, curto) |
| B | chute (mais lento, mais longe, mais forte) |
| A + B juntos, colado no rival | agarrão (não se defende) |
| Botão Especial (X/Y no controle, E ou O no teclado) | especial fácil: parado = projétil, + frente = investida, + cima = golpe para cima, + baixo = SUPER (com a barra cheia) |
| ↓ ↘ → + A | projétil |
| → ↓ ↘ + A | golpe para cima (anti-aéreo) |
| ↓ ↙ ← + B | investida |
| ↓ ↘ → ↓ ↘ → + A | SUPER (com a barra cheia) |
| o comando do golpe próprio | cada marido tem um; aparece na escolha, embaixo do nome durante a luta e na pausa ("Ver os golpes") |
| Start | pausa |

**Golpes próprios.** Além dos especiais de todos, cada marido tem um golpe só dele, com o comando de um
clássico dos jogos de luta. Só sai pelo comando (o botão Especial não o faz). As regras estão em
`GOLPES` e `ASSINATURAS` (`src/luta-regras.js`), os desenhos em `porProprio`, `moverProprio` e
`corpoProprio` (`src/modo-luta.js`). Um marido novo, sem entrada em `ASSINATURAS`, ganha a voadora.

| Golpe | Comando | Como é |
|---|---|---|
| surfe | carga: segure ← (0,8 s), → + B | atravessa a tela e derruba; na defesa, fica exposto |
| espuma | ← ↙ ↓ ↘ → + A | jato parado e comprido, 3 acertos |
| martelo | A bem rápido (6 vezes em 0,7 s); recarga de 3 s | 5 acertos curtos, avançando devagar |
| mortal | carga: segure ↓ (0,6 s), ↑ + B | chute para cima; o melhor contra quem pula |
| cortada | ↓ ↘ → + B | bola por cima: só em pé defende |
| ciclo | → ↘ ↓ ↙ ← + A, colado | agarrão que não dá para defender nem escapar; pule ou bata antes |
| sumico | → ↓ ↘ + B | some e reaparece atrás do rival, chutando |
| voadora | ↓ ↘ → + B | avança chutando |

As diagonais podem ficar de fora, e as setas da tela viram quando o lutador troca de lado. O ← da
espuma tem de ser curto: quem estava defendendo e faz ↓↘→ solta o projétil. O mortal ainda sai no
comecinho do pulo, porque o ↑ vem junto com o B. O botão tem de vir até 22 quadros depois da última seta
(`RECENTE`): quem só está andando e chuta quer o chute. Para repetir o martelo é preciso bater de novo
depois que ele acaba (os apertos durante o golpe não contam) e esperar a recarga. Isso vale também para os
especiais de todos: seta segurada há muito tempo é alguém andando, não um comando. O botão pode vir até 3
quadros antes da última seta: o soco ou chute que mal começou vira o especial.

Os comandos de meia-lua dão o dano cheio; o botão Especial dá 20% menos (como o "modern" dos
jogos atuais): quem não sabe fazer o comando joga, quem sabe ganha um pouco. Pelo botão, o projétil
tem recarga (~2 s entre um e outro) e o golpe para cima não fura golpes: senão, segurar para trás e
apertar Especial vencia tudo. Os comandos são tolerantes: cada direção vale pelo quadro em que
terminou (agachar e depois fazer ↘→ conta), ↓← sem a diagonal faz a investida, e a corrida aceita
dois toques com até 16 quadros entre eles.

**Defesa.** Em pé defende golpes altos e médios; agachado defende baixos e médios. Rasteira (baixo +
B) é baixa: só agachado defende. Soco e chute no ar são altos: só em pé defende. Especiais tiram um
pouco mesmo na defesa (1/6, nunca o último ponto de vida). Travado na defesa, o lutador continua
defendendo sozinho (só a altura depende de estar agachado). O agarrão vence a defesa; dá para escapar
apertando A + B em até 22 quadros (~1/3 s; a tela mostra "A + B!" e o controle vibra). Se os dois
agarram no mesmo quadro, os dois escapam. De longe, A + B é só um chute (nada de agarrão no vazio), e
quem acabou de levantar não pode ser agarrado por mais 8 quadros.

**Regras de tempo** (60 quadros por segundo, em `src/luta-regras.js`): cada golpe tem preparo,
quadros ativos e recuperação; quem é atingido fica atordoado (mais tempo do que na defesa), o que
abre combos curtos: soco → soco → chute (encadear, até 3) e soco/chute → especial (cancelar). O
dano cai a cada golpe do mesmo combo (100%, 100%, 80%, 70%... até 30%) e, depois do 6º golpe, o
atordoamento também (nada de combo infinito). Acertar o rival no preparo ou no meio do golpe dele é
CONTRA-ATAQUE: 20% a mais de dano e mais tempo atordoado. Golpes no mesmo quadro trocam: os dois
apanham. Golpe no ar derruba; derrubado fica no chão e levanta invulnerável. Pausa de impacto
(hitstop) em todo golpe, tremor de tela nos fortes, câmera lenta no K.O. Empurrão para trás no
golpe; no canto, quem empurra recua. Comandos: cada passo da meia-lua vale por 12 quadros, o botão
fica guardado por 9 quadros (o relógio da luta para durante o impacto), a direção do golpe é a de
quando o botão foi apertado, e o outro botão até 3 quadros depois de um soco ou chute vira agarrão.
A barra de SUPER enche dando golpes (e um pouco apanhando).

**Lutadores.** Todos com a mesma vida, os mesmos passos e os mesmos golpes comuns; o que muda é o
golpe próprio (equilibrado pelo simulador), o visual (o `visual` do marido, desenhado de lado em `src/lutadores.js`) e o tema dos especiais: o
projétil usa o desenho do golpe certeiro do Duelo (fusca, panela, skate...) e o nome dos golpes vem
de lá.

**Imagens e sons** (`tools/luta_itens.py`): os 6 cenários (num deles, a areia da praia, todos lutam de sunga) e as miniaturas, a torcida, faíscas de golpe e de defesa, poeira e os sons
de soco, chute, defesa, especial e K.O.

**Simulador** (`node tools/luta.js [lutas]`): robôs lutam com as regras reais. Mostra a duração dos
rounds (meta: 30 a 60 s), a vantagem de lado (perto de 50%), o maior combo encontrado (sem combo
infinito, nenhum passa de 40% da vida) e a tabela de quadros de cada golpe (vantagem na defesa).
Também joga "gente que só faz uma coisa" (só apertar tudo, só retranca, só Especial, só pular)
contra o robô, e avisa se algum lutador ficou preso num estado. Hoje: rounds de ~33 s, partida de
~1 min 40 s, lados 50% x 50% (mil lutas), maior combo 32% da vida (o SUPER), o robô que defende e
reage melhor vence ~80%, quem só aperta tudo vence ~20% e as outras estratégias de uma coisa só,
quase nunca. `node tools/luta.js --golpes [lutas]` confere os golpes próprios: os comandos com dedos de
gente (rápidos, lentos, sem as diagonais, dos dois lados) e cada confronto, com robôs fracos, médios e bons
(0,35, 0,6 e 0,85). Metas: a média de cada marido entre 45% e 55%, nenhum confronto pior que 65 x 35, e em
cada habilidade a média a até 10 pontos de 50% (15 entre os robôs muito bons, onde o mortal rende menos e
o ciclo, mais). Hoje, com 100 lutas por confronto e habilidade: médias de 45% a 52%, pior confronto
62 x 38. `node tools/luta.js --repetir [lutas]` confere quem só repete um golpe, ou só anda apertando A:
ninguém pode passar de ~75% contra nenhum dos robôs (sem isso, o martelo já venceu 100% assim). Ele também
põe dois novatos frente a frente, batendo num botão só: ter um golpe próprio não pode dar mais de ~75%. O martelo é
o que chega perto (74% para quem bate muito rápido); enfraquecê-lo mais o derruba contra quem sabe jogar.

**Referências.** A dinâmica segue o que os jogos de luta fazem (quadros de preparo, ativos e
recuperação; atordoamento maior no acerto que na defesa; pausa de impacto; dano decrescente; botão
fácil com 20% menos dano, como os controles "modern"). Os números de buffer, contra-ataque, troca de
golpes e janela do agarrão foram comparados com o Sakuga-Engine (licença MIT,
github.com/NoisyChain/Sakuga-Engine). Nenhum código, desenho, som ou personagem de jogo comercial foi
usado: os clones de jogos famosos que existem no GitHub não têm licença e usam arte da Capcom.

## Formação dos times

Antes do Labirinto e do Torneio, a tela `times` (`src/times.js`) oferece três jeitos de dividir os maridos:
**sorteio parelho**, **um por vez** (um time sorteado começa, e os dois se alternam; B desfaz) e **à mão** (no
Torneio, os times da festa). Com número ímpar de maridos sobra um: fora do Labirinto, ele é o coringa do
Torneio, que os dois times podem usar.

**Sorteio.** Escolhe ao acaso entre as divisões mais parelhas, sem repetir a anterior. A nota é o desvio de
50% nas vitórias do Labirinto simulado, medido para cada divisão (`tools/forca.js` →
`src/times-medida.js`); o tempo estimado das jornadas também entra, para a escalação não avisar que os times
estão desiguais. No Torneio somam-se as manias do Mercado e a força no Duelo. Só o tempo das jornadas não
bastava: havia divisões com o mesmo tempo estimado e 39% x 61% de vitórias.

## Torneio

Na tela de modos, o cartão **Torneio** deixa escolher quantas partidas de cada jogo (0 a 5). A ordem
intercala os jogos (um de cada, depois a segunda rodada). Antes de cada partida aparece a tela de
comandos do jogo; depois dela, o placar do torneio (cada vitória vale 1 ponto). No fim, quem venceu mais
é a campeã; empatado, dá para jogar um desempate sorteado entre os jogos escolhidos ou terminar assim.
Durante o torneio, B/Esc nas telas de instruções e de escolha e o "Voltar" das pausas levam ao placar do
torneio (um aperto sem querer não acaba com ele); sair de verdade é pelo B do placar. Um empate no Mercado
não conta ponto: o placar repete o jogo. O Labirinto, no torneio, não mostra créditos. Código em
`src/torneio.js`; cada modo chama `Torneio.vitoria(id, time)` e, no torneio, só oferece "Ver o placar".
