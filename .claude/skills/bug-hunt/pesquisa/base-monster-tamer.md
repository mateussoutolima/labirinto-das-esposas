# O que o repositório base (devshareacademy/monster-tamer) ensina

Fonte: issues, PRs e commits de correção de https://github.com/devshareacademy/monster-tamer (Phaser 3, MIT),
lidos com `gh` em 20/12/2026. Nosso jogo herdou a ideia de cenas separadas mundo/batalha/diálogo.

| # | Bug da base | Mecanismo | Onde procurar no nosso | Fonte |
|---|---|---|---|---|
| 1 | Estado da batalha não zerava ao entrar de novo: o jogador era nocauteado no 1º golpe ou capturava sem jogar bola | `init` com `return` antes de zerar as flags; cenas reaproveitadas | toda cena: flags (`this.x = ...`) usadas mas não zeradas em `create`/`init`; `return` cedo no `create` | issue #145, commit 4b68cbb |
| 2 | Aperto de espaço durante a animação de entrada mostrava o menu de golpes | entrada não bloqueada fora do estado que espera escolha | menus e diálogos que leem `justDown` durante tweens/entradas; transições de cena | issue #37 |
| 3 | Dava para abrir o menu com o diálogo na tela | duas máquinas de estado ouvindo a mesma tecla | pausa/menu/festa (R, Start, Esc) abertos no meio de diálogo, luta, quiz, vitória | issue #61 |
| 4 | Duração 0 virava o padrão 1000 | `x || padrão` trata 0 como ausente | `|| ` em opções numéricas (duração, força, quantidade, tempo, índice 0) | issue #60 |
| 5 | Barra de vida começava cheia com o monstro ferido | a tela inicial não lê o estado, só a animação atualiza | HUD, barras, contadores no `create` (vida do Duelo, SUPER do Ringue que passa de round, placar do torneio) | issue #87 |
| 6 | Dados do cache (JSON) mutados por uma batalha voltavam alterados na seguinte | objeto compartilhado sem cópia profunda | `CONFIG.noivos`, golpes, listas, `obstaculo.buscar`: cópia rasa (`Object.assign`, `{...}`) e depois mexer em subobjetos | PR #171 |
| 7 | Direção do jogador não era salva quando virava sem andar | callback só no movimento | estado que só atualiza ao andar (radar, bússola, `facing`, picareta virada para cima) | issue #63 |
| 8 | NPC nascendo em cima do jogador | posição de nascimento ocupada | `summon` dos maridos, mago sobre a picareta, item sobre item, robô/kite nascendo na pedra | issue #99 |
| 9 | Depois de vencer, voltava para casa | flag de "nocauteado" sobrando de outra luta | flags de fim (vencedor, empate, TEMPO!) sobrando entre rounds/partidas | issue #126 |
| 10 | Imagens fora de sincronia com os dados | nome de arquivo e referência divergem | `checar.js` (fotos, imagens); `ASSET('nome')` sem arquivo em `assets/` | issues #162, #136 |
| 11 | Limites de câmera e NPCs errados ao trocar de área | dados de área por nível | câmeras por time (`camera.ignore`), `setBounds` no Kite e no Mercado | commits GH-146 |
| 12 | Item com quantidade 0 continuava selecionável | usos limitados sem tratar o zero | especiais de 2 usos (Duelo), 2 cortes (Kite), recargas, SUPER | issue #90 |
| 13 | Tela cheia com bug | `fullscreen` e escala | `Phaser.Scale.FIT` na TV, tela cheia pelo navegador | commit GH-135 |
| 14 | Batalha por linha de visão (aberta) | `spotted` precisa olhar parede, outro NPC e o caso do jogador parado na linha | `World.spotted` | issue #157 |
