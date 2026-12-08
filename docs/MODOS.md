# Modos de jogo: plano e workflow de cada entrega

O Caça ao Marido passa a ter uma **tela de modos** logo depois de carregar. Cada modo é uma entrega
separada, numa branch própria, com PR próprio.

| # | Entrega | O que é | Branch |
|---|---------|---------|--------|
| 1 | Tela de modos | Menu de entrada; o labirinto vira o primeiro modo | `modos/menu` |
| 2 | Duelo dos Maridos | Os times escolhem maridos e lutam 3 contra 3 | `modos/duelo` |
| 3 | Corrida de Kite | Corrida de kitesurf em tela dividida | `modos/kite` |
| 4 | (depois) Celular | Duelo e corrida contra o computador no `index-solo.html` | `modos/celular` |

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

**Escolha dos maridos.** Os 6 maridos ativos aparecem em cartões. Os times escolhem alternando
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
no 1 contra 1, todo confronto ficou entre 44% e 56%; nas 10 divisões de trios, entre 47% e 52%.
Uma luta de trios dura umas 46 vezes (23 de cada time).

**Golpes por marido** (aprovados; cada golpe tem animação própria):

| Marido | Desenho | Certeiro | Forte | De efeito | Especial |
|--------|---------|----------|-------|-----------|----------|
| Nego | cabelo cacheado, sorrisão, smoking com gravata-borboleta vermelha | FUSCA AZUL! (o fusca atravessa a arena) | GRAVATA BUMERANGUE (a gravata gira e volta) | TOALHA MOLHADA (cobre o rival; MOLHADO: acerta menos) | SORRISÃO (estrelinhas; cura) |
| Bruno | óculos, cavanhaque, suéter azul | REFLEXO DOS ÓCULOS (raio de luz) | PILHA DE LOUÇA (pratos caem do alto) | É O TDAH! (CONFUSO: pode se atrapalhar e se machucar) | JÁ IA LAVAR! (escudo) |
| Jureg | cabelo preto, bigode, camisa escura | JÁ FAÇO! (investida) | ATAQUE DOS PITOTOS (três gatos, um golpe cada) | 5 MINUTINHOS (carrega; na vez seguinte bate forte e o escudo só segura metade) | SÓ MAIS UM CHOCOLATE (cura) |
| Kitcao | barba, camiseta verde-limão | CAMISA NEON (raio verde) | SHIVA E BUDA (dois cachorros, um golpe cada) | FAÇO COM CALMA (COM SONO: pode perder a vez) | HOME OFFICE (escudo com notebook) |
| Sulei | cachos, barba cheia, camisa preta | PANELA DE MASTERCHEF | RASANTE DE KITE (a pipa desce em rasante) | HÃ? FALA DE NOVO (devolve parte do próximo golpe) | PIZZA DO SULEI (cura) |
| Castelo | cabelo ondulado com mecha grisalha, óculos redondos, bigode, cavanhaque grisalho | ACHEI QUE ERA TOALHA (pano voando) | CENTRIFUGAÇÃO (gira o rival) | ROUPA ENCARDIDA (ENCARDIDO: bate mais fraco) | MAS FICOU LIMPINHO (limpa os efeitos e cura) |


## Entrega 3: Corrida de Kite

**Pista.** Mar visto de cima, com praia de largada e chegada, boias numeradas que precisam ser
contornadas na ordem, pedras e ilhotas. São 2 voltas, perto de 3 a 4 minutos. A pista é desenhada à
mão (lista de boias e contornos em `src/modo-kite.js`); as águas-vivas e as rajadas são sorteadas
a cada corrida.

**Quem veleja.** Cada time escolhe quem veleja: um dos maridos ou a noiva do time. Antes da largada
também se escolhe o número de voltas.

**Tela.** Dividida como no labirinto: cada metade segue quem veleja pelo seu time, com
um minimapa das duas e a posição (1º ou 2º).

**Controles.** Direcional vira e controla a velocidade; A bombeia a pipa (arrancada curta com
recarga); B corta a linha.

**Regras.**
- **Cortar a linha:** perto da rival, se a sua pipa cruza a linha dela, B corta. Recarga de 20 s
  para não virar briga sem fim.
- **Pipa perdida:** a pipa voa com o vento e cai na água. Quem perdeu nada (bem mais devagar) até ela,
  aperta A várias vezes para amarrar e volta a velejar.
- **Águas-vivas:** encostar deixa mais lenta por alguns segundos (a tela pisca roxo e o controle vibra).
- **Rajadas:** faixas de vento que andam pelo mar. A favor, acelera; contra, freia. Aparecem com
  setas para dar para escolher entrar ou desviar.
- Vence quem cruzar a chegada primeiro depois das voltas.

**Simulador** (`tools/kite.js`): mede a duração da corrida, confere se toda boia tem passagem e
se as rajadas e águas-vivas sorteadas não prejudicam sempre o mesmo lado.

