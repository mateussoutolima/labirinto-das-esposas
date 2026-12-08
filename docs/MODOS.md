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

**Luta.** Estilo das lutas do labirinto, mas marido contra marido. A arena ocupa a tela inteira;
o menu de cada time fica no seu lado. Os dois escolhem o golpe ao mesmo tempo, em segredo, e os golpes
acontecem em sequência. Um marido que chega a 0 sai, e o time põe o próximo. Também dá para trocar de
marido no lugar de atacar. Vence quem derrubar os 3 do outro.

**Mesmo nível para todos.** Todos têm 100 de vida e 4 golpes feitos com os mesmos moldes:

| Molde | Como funciona |
|-------|---------------|
| Certeiro | 18 a 22 de dano, nunca erra |
| Forte | 28 a 34 de dano, acerta 75% |
| De efeito | 8 a 12 de dano e um efeito próprio, que dura 2 turnos |
| Especial | cura, escudo ou um truque próprio |

Quem ataca primeiro é sorteado a cada turno; o escudo sempre vem antes. Os números finais saem do
simulador (`tools/duelo.js`): todo confronto 1 contra 1 precisa ficar entre 45% e 55% de vitórias,
e todo trio contra trio também.

**Golpes por marido** (proposta tirada do desenho e da jornada de cada um; cada golpe tem animação
própria):

| Marido | Desenho | Certeiro | Forte | De efeito | Especial |
|--------|---------|----------|-------|-----------|----------|
| Nego | cabelo cacheado, sorrisão, smoking com gravata-borboleta vermelha | FUSCA AZUL! (soquinho no ombro) | GRAVATA BUMERANGUE (a gravata gira e volta) | TOALHA MOLHADA (cobre o rival; MOLHADO: acerta menos) | SORRISÃO (brilho nos dentes; cura) |
| Bruno | óculos, cavanhaque, suéter azul | REFLEXO DOS ÓCULOS (raio de luz) | PILHA DE LOUÇA (pratos caem do alto) | É O TDAH! (CONFUSO: pode usar um golpe sorteado) | JÁ IA LAVAR! (escudo: o próximo golpe não pega) |
| Jureg | cabelo preto, bigode, camisa escura | JÁ FAÇO! (empurrão rápido) | ATAQUE DOS PITOTOS (três gatos, um golpe por gato) | 5 MINUTINHOS (carrega e acerta forte no turno seguinte) | SÓ MAIS UM CHOCOLATE (cura) |
| Kitcao | barba, camiseta verde-limão | CAMISA NEON (ofusca e acerta) | SHIVA E BUDA (dois cachorros correm) | FAÇO COM CALMA (SONOLENTO: pode perder a vez) | HOME OFFICE (escudo: entra em reunião) |
| Sulei | cachos, barba cheia, camisa preta | PANELA DE MASTERCHEF | RASANTE DE KITE (a pipa desce em rasante) | HÃ? FALA DE NOVO (devolve parte do próximo golpe) | PIZZA DO SULEI (cura) |
| Castelo | boneco pronto (sem desenho próprio ainda) | ACHEI QUE ERA TOALHA (pano voando) | CENTRIFUGAÇÃO (gira o rival) | ROUPA ENCARDIDA (ENCARDIDO: tira menos vida) | MAS FICOU LIMPINHO (limpa os efeitos e cura um pouco) |

A confirmar: um boneco próprio para o Castelo, para ele ter um desenho como os outros.

## Entrega 3: Corrida de Kite

**Pista.** Mar visto de cima, com praia de largada e chegada, boias numeradas que precisam ser
contornadas na ordem, pedras e ilhotas. São 2 voltas, perto de 3 a 4 minutos. A pista é desenhada à
mão (lista de boias e contornos em `src/modo-kite.js`); as águas-vivas e as rajadas são sorteadas
a cada corrida.

**Tela.** Dividida como no labirinto: cada metade segue a velejadora do seu time, com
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

**A confirmar:** quem veleja (a noiva de cada time, como no labirinto, ou um marido escolhido) e o
número de voltas.
