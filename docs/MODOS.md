# Modos de jogo: plano e workflow de cada entrega

O Caça ao Marido passa a ter uma **tela de modos** logo depois de carregar. Cada modo é uma entrega
separada, numa branch própria, com PR próprio.

| # | Entrega | O que é | Branch |
|---|---------|---------|--------|
| 1 | Tela de modos | Menu de entrada; o labirinto vira o primeiro modo | `modos/menu` |
| 2 | Duelo dos Maridos | Os times escolhem maridos e lutam 3 contra 3 | `modos/duelo` |
| 3 | Corrida de Kite | Corrida de kitesurf em tela dividida | `modos/kite` |
| 4 | Mercado | Compras em tela dividida: pegar a lista toda e passar no caixa | `modos/mercado` |
| 5 | (depois) Celular | Duelo e corrida contra o computador no `index-solo.html` | `modos/celular` |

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

## Torneio

Na tela de modos, o cartão **Torneio** deixa escolher quantas partidas de cada jogo (0 a 5). A ordem
intercala os jogos (um de cada, depois a segunda rodada). Antes de cada partida aparece a tela de
comandos do jogo; depois dela, o placar do torneio (cada vitória vale 1 ponto). No fim, quem venceu mais
é a campeã; empatado, dá para jogar um desempate sorteado entre os jogos escolhidos ou terminar assim.
Durante o torneio, B/Esc nas telas de instruções e de escolha e o "Voltar" das pausas levam ao placar do
torneio (um aperto sem querer não acaba com ele); sair de verdade é pelo B do placar. Um empate no Mercado
não conta ponto: o placar repete o jogo. O Labirinto, no torneio, não mostra créditos. Código em
`src/torneio.js`; cada modo chama `Torneio.vitoria(id, time)` e, no torneio, só oferece "Ver o placar".
