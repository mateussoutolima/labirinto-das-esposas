# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## O projeto

"Caça ao Marido" (antes "O Labirinto das Esposas"; o repositório guarda o nome antigo): jogo de festa no estilo Game Boy Color, em Phaser 3, sem bundler nem npm.
Dois times jogam ao mesmo tempo em tela dividida na TV (`index.html`). Há também uma versão de
celular com uma noiva só e botões na tela (`index-solo.html`). Textos do jogo, comentários e
documentação são em português do Brasil; mantenha assim.

## Antes de começar

Leia o `JOURNAL.md`: ele guarda o que foi decidido e o que falta. Ao fim de uma leva de trabalho,
acrescente uma entrada nele.

## Publicação

- O GitHub Pages publica a raiz da `main`: **todo merge ou push na `main` muda o jogo online** em
  poucos minutos. Trabalhe numa branch e abra PR.
- O repositório e o jogo online são **públicos**, e o jogo é surpresa para as esposas. Não repita
  perguntas, respostas ou surpresas em README, journal ou descrição de PR.
- Pode haver outras sessões do Claude Code nesta pasta. Confira `git status` e a branch antes de
  editar.

## Comandos

- **Gerar os arquivos jogáveis:** `python3 tools/build.py`. Escreve `dist/jogo-das-noivas.html` e
  `dist/jogo-celular.html`, cada um em um único arquivo que funciona sem internet. `dist/` fica fora
  do git (é gerado depois de juntar as jornadas, para não dar conflito) e é o que se abre na festa.
- **Desenvolver:** sirva a raiz com `python3 tools/servidor.py [porta]` (ou `python3 -m http.server`) e abra
  `index.html` ou `index-solo.html`. Com o `servidor.py`, a página `editor/` (os maridos, os status e o
  visual de cada um) grava o visual direto no arquivo do marido; servida de outro jeito, ela só mostra.
  A tela de modos tem o botão "MARIDOS (M)" que abre essa página (não aparece no arquivo da festa nem no celular). Nesse modo os assets vêm de `assets/`. `index.html?testar=Nome` começa a
  partida sozinha com a esposa ao lado desse marido e, depois da aventura, a leva até o obstáculo dele.
- **Conferir jornadas:** `node tools/checar.js [Nome]` valida os arquivos de `maridos/` (sintaxe,
  `certa` dentro das opções, imagens e fotos existentes, nomes repetidos).
- **Equilíbrio do Duelo:** `node tools/duelo.js [lutas]` joga milhares de lutas com as regras reais e
  mostra quanto cada marido vence de cada outro, e cada divisão de trios.
- **Mercado:** `node tools/mercado.js [partidas]` mede o tempo das compras, quanto as manias atrasam e se as listas dos dois times (uma para cada, sem produto em comum) dão o mesmo trabalho.
- **Corrida de Kite:** `node tools/kite.js [corridas] [voltas]` confere o mapa e mede a corrida com dois
  robôs (duração, vantagem de lado, cortes, águas-vivas).
- **Ringue dos Maridos:** `node tools/luta.js --golpes [lutas]` confere os golpes próprios (comandos e equilíbrio) e
  `--repetir [lutas]`, que repetir um golpe só não vence sempre;
  `node tools/luta.js [lutas]` mostra a tabela de quadros dos golpes e faz
  robôs lutarem com as regras reais (duração dos rounds, vantagem de lado, maior combo).
- **Duração:** `node tools/duracao.js [tamanhos...] [--times=1,1,2,...]` simula partidas com o
  `config.js`, os maridos e o `src/maze.js` reais, com o resultado de cada time; `--times` simula outra
  escalação (o time de cada marido, na ordem do `index.html`; 12 = os dois, 0 = fora). Com 3 maridos por
  time, a meta é ~17 a 20 min (o teste real passou de 20 e agradou); os tempos de pessoa (`HUMANO`)
  são palpites e o simulador tende a subestimar.
- **Times:** `node tools/times.js [sorteios]` confere a formação dos times (sorteio, um por vez, coringa,
  torneio) e avisa quando a medida do sorteio ficou velha. `node tools/forca.js` a refaz
  (`src/times-medida.js`, uns 12 minutos): rode ao mudar jornadas, obstáculos, regras ou ajudas.
- **Regerar imagens e sons:** `tools/make_assets.py` gera os assets a partir de `fonte_assets/` e
  sobrescreve os arquivos em `assets/`. Os outros scripts geram peças isoladas: `esposas.py` faz as noivas,
  `duelo_itens.py` faz os itens dos golpes do Duelo, `kite_itens.py` as peças da Corrida de Kite, `mercado_itens.py` os produtos do Mercado,
  `obstaculos.py`, `obstaculo_matheus.py`, `magic_braulio.py`, `gatos_jureg.py`, `cachorros_kitcao.py` e `desafio_sulei.py` fazem obstáculos e
  itens de busca, `festa.py` a batida padrão da festa, `luta_itens.py` os cenários, a torcida, os efeitos e os sons do Ringue,
  `rostos.py` os rostos dos maridos (`src/rostos.js`, a partir dos retratos de `fotos/`) e `vinheta.py` a vinheta de encontro. Eles precisam de Pillow e, para áudio, de `ffmpeg`.
- **Caçar bugs:** a skill `bug-hunt` (`.claude/skills/bug-hunt/`) guia a revisão adversarial com um
  catálogo de falhas de jogos parecidos. `node tools/varredura.js [--sim]` confere montagem, cheiros de
  bug e (com `--sim`) todos os simuladores; `node tools/sementes.js [n]` joga milhares de labirintos e
  confere que todos têm solução; `tools/macaco.js` é um teste de teclas ao acaso para rodar no navegador.
- Não há testes automatizados, lint nem package manager. Para conferir sintaxe, use
  `node --check src/<arquivo>.js`.
- **Testar no navegador:** a partida começa no título com Enter. Por automação, a tecla precisa
  ficar apertada uns 200 ms (`keydown`, espera, `keyup`), porque a entrada é lida a cada quadro. Depois,
  `game.scene.getScene('world0' | 'ui0')` e `Match` permitem forçar luta (`ui.startBattle`),
  vitória (`ui.win`) ou as ajudas (recuando `Match.startAt`).

## Arquitetura

- **Ordem de carga:** os scripts são clássicos (sem módulos). A ordem está no bloco
  `<!--BUILD:SCRIPTS-->` de cada HTML. Cada arquivo é uma IIFE que publica globais em `window`:
  `CONFIG`, `Input`, `G` (constantes de tela e helpers de texto e caixa), `Maze`, `Match`, `Music`,
  `Scenes`, `WorldScenes`, `UIScenes`, `ControlesScene`, `Songs`, `Disco` e `DiscoScene`. Um arquivo
  novo precisa entrar nesse bloco nos **dois** HTML. O celular carrega também `src/touch.js`.
- **Build:** `tools/build.py` troca o bloco `BUILD:SCRIPTS` pelo código embutido e gera
  `window.ASSET_DATA` com todos os arquivos de `assets/` em base64. Sempre carregue assets por
  `window.ASSET(nome)`, nunca pelo caminho `assets/...`. Fotos citadas em `foto:` no `config.js` são
  embutidas por `window.PHOTO` (as das jornadas em `maridos/` também). Todo arquivo em `assets/` aumenta o tamanho de `dist/`.
- **Modo solo:** `window.SOLO = true` (só em `index-solo.html`) muda `G.W`, cria apenas
  `WorldScenes[0]` e `UIScenes[0]` em `src/main.js` e liga todas as teclas a uma noiva só. Ao mexer em
  layout ou input, confira as duas versões.
- **Cenas por time:** `World` (`src/world.js`, o labirinto) e `UI` (`src/ui.js`, status, diálogos,
  aventuras, luta e quiz dos magos) são instanciadas uma vez por time (`world0/world1`, `ui0/ui1`),
  cada uma em sua metade da tela. Elas compartilham o estado da partida em `window.Match`, criado em
  `src/scenes-menu.js`. `Maze.generate` (`src/maze.js`) gera o labirinto de um time; a partida usa
  `Maze.generatePair`, que dá a mesma planta aos dois e sorteia outra se algum marido, obstáculo
  ou item não couber. Os **dois** labirintos têm uma pedra no caminho e uma picareta no chão perto
  dela, do lado de cá, a uns 6 a 14 passos (`mz.gate` e `mz.pickaxe`): fácil de achar, sem travar ninguém.
  A picareta é usada com o botão A (`World.swingPickaxe`); esbarrar na pedra não a quebra.
- **Cenas reaproveitadas:** voltar ao título não recria os objetos das cenas. Todo estado guardado em
  `this` precisa ser zerado no `create`, senão sobra para a partida seguinte.
- **Modos:** depois do carregamento, a cena `modos` (`Scenes.Modes`) mostra os modos de
  `window.Modos` (`src/scenes-menu.js`). Ao escolher um, a cena `instrucoes` (`src/instrucoes.js`) mostra
  os comandos e o objetivo daquele modo (`window.Instrucoes[id]`; um modo novo precisa do seu texto ali); o Labirinto é o modo cuja tela inicial é `title`. Um modo
  novo fica no seu arquivo e acrescenta um item a `Modos`; o plano e o workflow das entregas estão em
  `docs/MODOS.md`. O celular e o `?testar=` vão direto ao `title`.
- **Duelo dos Maridos:** as regras (golpes, efeitos, vez de cada time) ficam em `src/duelo-regras.js`,
  sem nada de tela, para o simulador `node tools/duelo.js` usar o mesmo código. `src/modo-duelo.js` tem
  a escolha dos maridos (cena `duelo`) e a luta (cena `duelo-luta`), que só anima os eventos que as
  regras devolvem. Ao mexer em números ou golpes, rode o simulador: todo confronto entre 45% e 55%.
- **Corrida de Kite:** mesma divisão. `src/kite-regras.js` tem o mapa e a física (`passo` devolve
  eventos); `src/modo-kite.js` tem a escolha (cena `kite`), a corrida (`kite-corrida`, com uma câmera
  por time; o que é só de um time fica escondido da outra câmera com `camera.ignore`) e o painel
  (`kite-hud`, com pausa e fim). Ao mexer no mapa ou na física, rode `node tools/kite.js`.
- **Mercado:** mesma divisão. `src/mercado-regras.js` tem a planta, os produtos, as listas (uma por time, `p.listas[t]`) e as manias;
  `src/modo-mercado.js` tem a escolha (cena `mercado`), a loja (`mercado-loja`, uma câmera por time,
  zoom 3) e o painel (`mercado-hud`, lista, avisos, pausa e fim). Ao mexer, rode `node tools/mercado.js`.
- **Ringue dos Maridos:** luta de videogame em tempo real, um contra um, na tela inteira. Mesma divisão:
  `src/luta-regras.js` (60 quadros por segundo; `passo(est, entradas)` devolve eventos; golpes, defesa,
  agarrão, combos, rounds), `src/lutadores.js` (os maridos desenhados de lado, 104 x 130, a partir do
  `visual`, ou de sunga no cenário com `sunga: true`; `Lutadores.POSES` dá o quadro de cada pose) e `src/modo-luta.js` (cenas `luta`, a escolha
  do lutador e do cenário, e `luta-ringue`). Os cenários, a torcida, as faíscas e os sons saem de
  `tools/luta_itens.py`; os especiais pegam nome e desenho dos golpes do Duelo. Todos têm
  os mesmos números, menos no golpe próprio de cada marido (`ASSINATURAS`, com comando de jogo de luta; a tela
  os mostra na escolha, embaixo do nome e na pausa). Ao mexer nas regras, rode `node tools/luta.js` e
  `node tools/luta.js --golpes` e `--repetir`.
- **Torneio:** `src/torneio.js` (cenas `torneio`, que escolhe quantas partidas de cada modo, e
  `torneio-placar`). Cada modo chama `Torneio.vitoria(id, time)` quando alguém vence e, com
  `Torneio.ativo`, oferece só "Ver o placar do torneio" (no Labirinto, o vencedor vai do placar direto
  para lá, sem créditos nem a música deles). Um modo novo precisa dos dois ganchos. Durante o torneio,
  o B/Esc e o "Voltar aos modos" de cada modo levam a `Torneio.volta()` (o placar), para um aperto sem
  querer não acabar com ele; só sair pelo placar (ou chegar à cena `modos`) encerra o torneio.
- **Formação dos times:** `src/times.js` (cena `times`) vem depois do título do Labirinto e da montagem do
  Torneio. Oferece o sorteio parelho (`Times.sortear`: ao acaso entre as divisões com nota baixa, pela
  chance de vitória medida em `src/times-medida.js`), a escolha de um marido por vez, e arrumar à mão (a
  escalação) ou os times da festa (no Torneio). Com número ímpar, quem sobra fica fora do Labirinto; no
  Torneio ele é o coringa, que os dois times podem usar nos outros jogos. No Torneio os times ficam em
  `Torneio.times`, e cada modo só oferece os maridos de `Torneio.maridos(t)`; um modo novo precisa respeitar isso.
- **Pausa:** no Labirinto, Start (+), Esc ou o botão Início do celular abrem a cena `pausa` (`Scenes.Pause`), que
  congela os dois times e oferece continuar ou voltar ao título. Ao continuar, `Match.startAt` anda
  o tempo da pausa, para o relógio e as ajudas não contarem esse tempo. Duelo, Kite e Mercado têm o
  próprio menu de pausa, dentro da cena de cada um.
- **Pular:** depois da vitória as telas dos times congelam e só
  o time vencedor pula placar e créditos.
- **Luta:** os golpes das esposas e seus efeitos estão em `MOVES` e `applyEffect`/`groomTurn`
  (`src/ui.js`); o menu comporta 6. Com `foto:`, o marido aparece recortado do fundo liso
  (`semFundo`, em `src/scenes-menu.js`); sem foto, aparece o boneco.
- **Fim de jogo:** a música dos créditos começa já no placar; depois da vitória, `Music.refresh`
  e `Music.encounter` não trocam mais a faixa.
- **Música:** `Music` (`src/scenes-menu.js`) toca as faixas do Phaser e decide entre labirinto e
  batalha conforme o `Match`. `Songs` (`src/disco.js`) toca `CONFIG.festa.musica` e
  `CONFIG.creditos.musica` por `<audio>`. O modo festa e essas músicas são surpresas: o título só
  diz "R um agito" (no celular, "A + B um agito"); nada mais revela o que acontece. `CONFIG.festa.bpm` sincroniza as luzes da festa. O navegador só libera o
  som depois de um gesto do usuário, e `src/main.js` cuida disso, inclusive no iPhone.
- **Controles:** `src/input.js` unifica teclado e gamepad por time (`Input` e `TeamInput`). Os
  números dos botões do controle ficam em `CONFIG.controle`. A cena `controles` testa e calibra os
  controles.

## Conteúdo

Quase toda a personalização fica em `config.js`: times, noivos (boneco, prêmio, passos da
`aventura`), magos, regras, frases, festa e créditos. O formato dos passos está documentado no
próprio arquivo. `roteiro/index.html` é uma página à parte, para os noivos escreverem as aventuras
com ajuda de uma IA. Ao adicionar sons ou imagens de terceiros, registre a licença no README
(a base vem do Monster Tamer, licença MIT, em `fonte_assets/LICENSE-monster-tamer.txt`).

## Jornadas dos maridos

- Para entrevistar um marido e escrever a jornada dele, use a skill `config-marido`
  (`.claude/skills/config-marido/`).
- Cada marido fica em `maridos/NN-nome.js` e chama `marido({...})` (definido no `config.js`), que o
  coloca em `CONFIG.noivos`. O nome do arquivo não precisa bater com o nome no jogo. As 8 vagas já estão listadas nos dois HTML, para que ninguém precise
  editar arquivos compartilhados. Cada marido trabalha na sua worktree ou branch (`jornada/<nome>`)
  e mexe só no seu arquivo; veja `maridos/LEIAME.md`.
- `time: 1|2` coloca o marido só no labirinto daquele time; sem `time`, ele aparece nos dois. `time: 0` o deixa fora
  por padrão. Isso é só o padrão: na TV, depois da formação dos times (`src/times.js`), a tela de escalação (`src/escalacao.js`,
  cena `escalacao`) deixa os times pôr cada marido no Time A, no Time B, nos dois ou fora, e lembra a
  escolha entre as partidas (`Escalacao.ultimo`). A partida guarda a escolha em `Match.escalacao` e
  gera os labirintos com ela; `Maze.groomInTeam` e `Maze.timeDe` interpretam o valor. O celular e o
  `?testar=` pulam a tela e usam `Escalacao.atual()` (o celular deixa de fora quem tem `time: 0`; o
  `?testar=` põe o marido testado nos dois labirintos se ele estiver fora).
  `Match.mazes[t]` tem um labirinto por time, com a mesma semente e portanto a mesma planta, mas
  cada um com os seus maridos. Use `needGrooms(team)` e `Match.mazes[this.team]`, nunca um labirinto
  único.
- `obstaculo` (dentro do marido) vira um bloqueio no caminho certo, resolvido quando ele está
  seguindo a esposa. `src/maze.js` põe esse marido numa sala fora do caminho, alcançável antes do
  obstáculo (sem passar por pedras nem pelos obstáculos seguintes). Isso garante que a partida
  sempre tem solução; mantenha essa garantia ao mexer no gerador.
- `obstaculo.buscar` (lista de `{ imagem, nome }`) espalha itens que também precisam ser achados
  para o obstáculo abrir. Eles ficam em salas alcançáveis antes dele (mesma garantia acima).
- **Tamanho automático:** com `tamanhoLabirinto: 0`, `Maze.tamanhoPara` calcula o tamanho pela
  escalação (o time com mais maridos e itens de busca decide, porque a planta é a mesma para os dois),
  e `Maze.fatorAjudas` adia as ajudas quando há mais de 3 maridos por time. `Maze.estimativa` faz a
  conta do trabalho de cada time (a escalação mostra e sugere a troca que equilibra; se a chance medida for de 60 x 40
  ou pior, ela avisa e sugere sortear), e o time mais
  carregado recebe as ajudas antes (`Maze.AJUDA`); na última ajuda os maridos que faltam vêm um por vez
  e só para quem não está na frente (`Maze.naFrente`). Os maridos laterais ficam longe
  uns dos outros a pé (`ESPACO` em `src/maze.js`): antes, caíam em salas vizinhas e achar um era achar
  todos. Ao mudar times ou jornadas, rode `checar.js` e `duracao.js` (com `--times` para a escalação
  da festa) e olhe o tempo de **cada** time, não só o do vencedor.
- Ao mexer no gerador, gere milhares de sementes e confira: todos os maridos, obstáculos e itens
  presentes, e sempre há solução.
- Rostos: `visual.rosto: 'nome'` usa o rosto desenhado do marido em todos os modos: retrato e cabeça do
  lutador em `src/rostos.js` (gerado por `tools/rostos.py`; não edite à mão) e boneco do mapa, 24 x 24, em
  `src/bonecos-mundo.js` (desenhado à mão). Os bonecos têm tamanhos diferentes: use `G.groomLook().esc`.
- Bonecos: `visual: {...}` (uma linha só no arquivo do marido) é desenhado por peças em `src/bonecos.js`
  (cabelo, barba, óculos, chapéu, roupa, cores) e vira as texturas `noivo_v<i>` no `Boot`; edite pela página
  `editor/`. Sem `visual`, vale `boneco: 1..6` (prontos) ou `boneco: 'nome'` (`assets/noivo_nome.png`).
  Desenhos de obstáculo (`imagem: 'nome'` → `assets/nome.png`) são carregados pelo nome em `src/scenes-menu.js`.

## Ritmo e vibração

- Tochas no chão: `CONFIG.regras.tochasNoChao`; o raio por tocha está em `CONFIG.regras.visao`.
- Regra de vitória: vence quem encontra todos os maridos do seu labirinto e chega à saída. Nenhuma
  ajuda pode abrir a saída antes disso.
- As ajudas por tempo (`CONFIG.regras.ajudas`: bússola, todas as tochas e os maridos que faltam
  vindo até a esposa, via `World.summon`) ficam em `UI.checkHelp()`. Elas só disparam com o time
  andando, nunca no meio de um diálogo.
- Vibração: use `Input.buzz(team, 'tipo')`, que reúne os padrões num lugar só, ou
  `Input.pattern(team, [[ms, força, pausa]...])`. O radar do coração (`World.heartbeat`) pulsa
  conforme a distância andando até o marido mais próximo (`CONFIG.controle.radar`).
  `CONFIG.controle.vibrar: false` desliga tudo.
