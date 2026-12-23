# Catálogo de falhas do Caça ao Marido

Cada linha é uma **classe** de falha comum em jogos como o nosso, com onde ela pode morar aqui e como
conferir. A coluna "Ref." aponta o item da pesquisa com as fontes (`pesquisa/<arquivo>.md`, item):
TEC = tecnico-phaser-html5, FES = festa-tela-dividida, GEN = generos-e-metodos, LAB = labirinto,
TR = tempo-real, DTD = duelo-torneio-dia, MT = base-monster-tamer.

Como conferir: **V** = `node tools/varredura.js` (`--sim` para os simuladores), **S** = simulador ou
invariante em node, **N** = navegador (`navegador.md`), **L** = ler o código, **E** = só no ensaio
com o equipamento da festa (`dia-da-festa.md`).

Um item do catálogo é uma pista, não um achado. Só vira achado depois de reproduzido ou lido no código
com o caminho exato da falha (ver "Confirmar" no SKILL.md). As pesquisas erraram em coisas que o
código já trata (ex.: disseram que faltava limpar teclas no `blur`, e o `src/input.js` limpa).

## 1. Cenas reaproveitadas e estado entre partidas
O risco número 1 deste jogo: voltar ao título não recria as cenas (CLAUDE.md).

| ID | Falha | Onde olhar aqui | Conferir | Ref. |
|---|---|---|---|---|
| C1 | Estado em `this` que não zera no `create` e sobra para a partida seguinte | toda classe `extends Phaser.Scene` | V (candidatos), N (jogar 2 vezes seguidas) | TEC 1, MT 1, FES B1 |
| C2 | `return` cedo no `create`/`init` pula o resto da limpeza | `create` com `if (...) return` | V, L | MT 1 |
| C3 | Ouvinte em emissor que vive mais que a cena (`game.events`, `window`, `scale`, `sound`) somando a cada partida | `world.js` (disco), modos | V, N (`Macaco.amostra().ouvintesDoJogo` antes e depois de 3 partidas) | TEC 3, LAB A20 |
| C4 | `this.events.on('shutdown')` dentro do `create` empilha um por partida | `ui.js`, `world.js` | V (`--tudo`), N (`ouvintesShutdown`) | TEC 4 |
| C5 | `setTimeout`/`delayedCall`/promessa que dispara depois da cena parar ou da vitória do outro time | `Input.pattern`, `async` de `World`/`UI` (`challenge`, `swingPickaxe`, `say`) | V, L (todo `await` seguido de mudança de estado confere `Match.winner` e a cena ativa?) | TEC 5, LAB A21 |
| C6 | Dado compartilhado mutado (cópia rasa do `CONFIG`, de golpes, listas, `buscar`) | `Object.assign({}, n)`, `{...cfg}` seguidos de mexer em subobjeto | V, L | MT 6 |
| C7 | Tela inicial não lê o estado (barra cheia com vida parcial, SUPER que passa de round, placar) | HUD de cada modo no `create` | N, L | MT 5 |
| C8 | Vazamento de memória por partida: texturas geradas (`noivo_v<i>`, lutadores), sons, tweens infinitos | `generateTexture`, `sound.add`, `repeat: -1` | N (`Macaco.comparar` depois de 3-5 ciclos) | TEC 11-15 |
| C9 | `scene.start(chave)` sem dados: o Phaser repete os últimos dados daquela cena (o Labirinto avulso abria a tela do torneio anterior) | todo `scene.start` de cena com `create(data)`: passar `{}` | V | hunt 23/12 |
| C10 | `this.time.now` no `create` é o da última vez em que a cena rodou: travas e prazos nascem vencidos. O `src/main.js` acerta o relógio no START; não tirar | `src/main.js`, todo `this.since` | S (`entrada.js`), N (`since - game.loop.now` ao abrir) | hunt 23/12 |

## 2. Entrada (teclado compartilhado, controles, toque)
| ID | Falha | Onde olhar aqui | Conferir | Ref. |
|---|---|---|---|---|
| E1 | O aperto que fecha uma tela age na seguinte (pausa, diálogo, fim, escolha) | todo fim de menu/diálogo: chama `engolir()`? | N (segurar A 300 ms ao fechar cada tela) | FES A6, TR 9, MT 2 |
| E2 | A lido por duas cenas no mesmo quadro (UI e World) ou avanço duplo de texto | `UI.say`, `World.update` | N (martelar A a 10/s nos diálogos e no quiz) | LAB A4-A5, FES A7 |
| E3 | Menu/pausa/festa abrem por cima de diálogo, luta, quiz ou vitória | Start, Esc, R/P, `Disco` | N | MT 3 |
| E4 | Prioridade fixa de direção (`dir()`: cima > baixo > esq. > dir.) | `TeamInput.dir` | L, N | LAB A2, TR 7 |
| E5 | Esquerda + direita juntas (SOCD) no Ringue e no Kite | `luta-regras.js`, `kite-regras.js` | S | TR 7 |
| E6 | Ghosting: o teclado do notebook não registra WASD + F com setas + K | hardware | E (cena `controles`, todas as teclas dos dois times seguradas) | TR 6, FES A5, TEC 30 |
| E7 | Controle só aparece depois de um botão; troca de time ao reconectar | `Input.assign`, `slots` | E, L | TEC 21-23, FES A1-A3 |
| E8 | Controle fora do padrão (direcional em eixo/hat, botões trocados) | `padState`, calibração | E | TEC 24, TR 10 |
| E9 | Toque curto perdido no passo fixo do Ringue (aperto entre dois passos) | `modo-luta.js` (acumulador) | S, L | TR 2, TR 11 |
| E10 | Celular: botão de toque preso, multitoque, zoom de toque duplo | `src/touch.js` | N (celular), E | TEC 33-35, FES A8 |
| E11 | Repetição de menu (`repeatAt`) de um aperto antigo rola sozinho o cursor de um menu novo (direcional segurado andando abre a pausa já descendo) | `TeamInput.menu`, `update` | S (`tools/entrada.js`) | 1º bug hunt |
| E12 | Modo que lê `isDown` (Ringue) transforma o A/B que fechou a pausa em golpe: `engolir()` só vale para `justDown` | `modo-luta.js` pausar, `f.ant` | N, L | 1º bug hunt |
| E13 | Repetição automática do teclado (`e.repeat`) conta como toque novo em `keyTapped` (Esc pisca a pausa, Enter pula telas) | `input.js` keydown | S (`tools/entrada.js`) | 1º bug hunt |
| E14 | Fim de um bloqueio de entrada (agito): o que continua apertado vira `justDown` | `Input.blocked` | S (`tools/entrada.js`) | 1º bug hunt |

## 3. Tempo e taxa de quadros
| ID | Falha | Onde olhar aqui | Conferir | Ref. |
|---|---|---|---|---|
| T1 | Passo variável: física diferente a 60, 120 e 144 Hz e tunelamento perto de 20 fps | Kite e Mercado (`dt = min(0.05, delta/1000)`) | S (mesma corrida com dt 1/60, 1/144 e 0.05) | TR 1, TR 27, TEC 16 |
| T2 | Pico de delta ao voltar de aba escondida ou da tela que dormiu | modos em tempo real, relógios | N (esconder a aba 20 s no meio da corrida/luta) | TEC 18, TR 4 |
| T3 | Relógio de parede (`Date.now`) contando a pausa e a aba escondida | V lista; `Match.startAt` | V, N (pausar 60 s e ver se as ajudas adiantaram) | TEC 19, FES B4 |
| T4 | Cronômetro que ignora pausa ou dá para explorar pausando | ajudas, Mercado de memória, Ringue | N | FES B4 |
| T5 | Atrito ou freada aplicado por quadro e não por segundo (`vel *= k` sem `dt`): pior em tela de 120/144 Hz | `*-regras.js` | S (mesma cena a 30/60/144 Hz) | 1º bug hunt |
| T6 | Aba escondida: `time.now` pula e relógio e ajudas andam | `main.js` HIDDEN/VISIBLE | N (`game.events.emit('hidden')`) | 1º bug hunt |

## 4. Fluxo da partida, fim e empate
| ID | Falha | Onde olhar aqui | Conferir | Ref. |
|---|---|---|---|---|
| F1 | Empate e evento duplo no mesmo quadro/vez (K.O. duplo, dois times vencem juntos, os dois pagam juntos) | `Match.winner`, `fimDaVez`, `luta-regras`, Mercado | S (forçar o empate), L | GEN A3, A6, DTD C7, FES B3 |
| F2 | Partida sem fim (retranca, cura e escudo infinitos, laço de resposta errada) | Duelo, Ringue, quiz | S (limite p95 da duração) | GEN A2-A3, DTD C9 |
| F3 | Softlock: um estado sem saída (troca forçada, agarrão, projétil parado, round que não começa) | regras de cada modo | S (robôs ao acaso + "preso há N quadros"), N (Macaco: maior parada) | TR 20, DTD C6 |
| F4 | Sair sem querer acaba a partida ou o torneio | B/Esc/Start em toda tela | N (segurar B, Esc e Start 200 ms em cada tela do torneio) | FES B9, DTD C20 |
| F5 | Perdedor travado ou ignorado depois da vitória do outro | telas congeladas, `End` | N | FES C1 |
| F6 | Torneio: vitória contada duas vezes ou nenhuma; empate sem regra; recarregar perde tudo | `Torneio.vitoria`, `torneio-placar` | L, N | GEN A7, DTD C15-C21 |
| F7 | Empate no mesmo quadro decidido pela ordem do laço (time A primeiro): chegada, tesourada, caixa | `passo` dos modos | S (montar os dois no mesmo quadro) | 1º bug hunt |
| F8 | Quem começa vence (por turnos) e o simulador esconde porque sorteia quem começa | `duelo.js` | S (separar por quem começa) | 1º bug hunt |
| F9 | Recarregar (F5) no meio do torneio perde o placar, ou volta com os lados trocados ou com um ponto que só contava numa tela final | `Torneio.salvar`, `Input.swapped`, `vencer()` | S (`tools/torneio.js`) | 1ª leva de correções |
| F10 | Pausa em que o outro time decide (fecha ou sai sem querer), ou em que alguém fica trancado (controle de quem pausou caiu) | `G.quemPausou`, `G.timesDoMenu` | L, N | 1ª leva de correções |

## 5. Labirinto
| ID | Falha | Onde olhar aqui | Conferir | Ref. |
|---|---|---|---|---|
| L1 | Labirinto sem solução: chave atrás da própria fechadura, marido fora, item inalcançável | `src/maze.js` | `node tools/sementes.js` (resolvedor com as regras do `world.js`) | GEN A1, LAB A14 |
| L2 | `generatePair` desiste depois de 50 tentativas e devolve um labirinto incompleto | `Maze.generatePair` | `sementes.js` com tamanhos pequenos e escalações grandes | GEN A1 |
| L3 | Marido vê a esposa através de obstáculo, mago ou outro marido; caminha até ela sem checar a passagem | `World.spotted`, `challenge` | L, S (varrer em node), N | LAB A9-A10 |
| L4 | Dois maridos veem a esposa ao mesmo tempo; visto no meio de outra ação | `spotted`, `challenge` | N, L | LAB A6-A8 |
| L5 | Seguidores empilhados (depois de `teleportNear`/`summon`), presos num beco, fila maior que o rastro | `moveFollowers`, `trail` (12 casas) | N, L | LAB A11-A13, MT 8 |
| L6 | Algo nascendo em cima de outra coisa (mago na picareta, `summon` em cima de seguidor) | `generate`, `summon` | `sementes.js` (sobreposição), L | MT 8 |
| L7 | Ajuda por tempo que decide a corrida ou dispara no meio de uma transição | `UI.checkHelp`, `maridosVem` | S (`duracao.js`: quantas vezes a ajuda inverte o vencedor), N | LAB A22-A23, FES C5 |
| L8 | Injustiça entre os times na mesma planta (rota ótima de um bem maior) | `generatePair` | S (distribuição da diferença por semente, não só a média) | LAB A17 |
| L9 | Espiar a outra metade da TV vira informação demais (mesma planta, maridos no mesmo lugar) | design | L, conversa com o coordenador | LAB A24, FES D4 |
| L10 | Texto longo demais para a caixa ou para ler em grupo na metade da tela | `maridos/*.js`, `UI.say` | S (medir o maior texto), N (print) | LAB A25, GEN A2 |
| L11 | Visão do marido atravessa obstáculo, mago ou outro marido | `World.spotted`, `challenge` | S (`sementes.js`), L | 1º bug hunt |
| L12 | Ajuda por tempo ou agito no meio de um passo engole ou dispara o encontro | `checkHelp`, `world.moving`, `arrived` | L, N | 1º bug hunt |
| L13 | Robô do simulador fica parado esperando ajuda (picareta à vista, objetivo atrás de pedra): números calibrados errados | `tools/duracao.js` | S (contar times parados) | 1º bug hunt |
| L14 | Ajuda de recuperação que se mede com o próprio efeito ("na frente" contando o que a ajuda abriu) | `World.progresso`, `Maze.naFrente`, `duracao.js` | S (reprodução com dois mundos) | 1ª leva de correções |

## 6. Duelo (por turnos)
| ID | Falha | Onde olhar aqui | Conferir | Ref. |
|---|---|---|---|---|
| D1 | Efeito que acumula ou renova sem limite; contador que zera ou congela na troca | `duelo-regras.js` (`fimDaVez`, `DURACAO`) | S (invariante a cada vez) | DTD C1-C3 |
| D2 | Ação depois do desmaio (golpe múltiplo, carga, devolução) | `usarGolpe` | S | DTD C4 |
| D3 | Vida abaixo de 0 ou acima do máximo | regras e barra | S, N | DTD C5 |
| D4 | Vantagem de quem começa; estratégia dominante | `tools/duelo.js` | S (separar por quem começou; liga de robôs) | DTD C8-C10 |
| D5 | Usos limitados chegando a 0 e ainda selecionáveis | especiais (2 usos), escudo que não repete | S, N | MT 12 |
| D6 | Vez perdida sem explicação na tela (sono, carga) | `modo-duelo.js` | N | DTD C14 |
| D7 | Regra "não pode duas vezes seguidas" não zera quando a vez é perdida (sono, confusão) | `ultEscudo` | S | 1º bug hunt |

## 7. Kite (corrida)
| ID | Falha | Onde olhar aqui | Conferir | Ref. |
|---|---|---|---|---|
| K1 | Atravessar paredão, boia ou chegada em velocidade alta | `kite-regras.js` (`passo`) | S (segmento varrido entre dois passos, com dt grande) | TR 21, GEN A4 |
| K2 | Volta contada errado: atalho, ré na chegada, oscilar na linha | contagem de boias | S (robô que dá ré e oscila) | TR 23, GEN A4 |
| K3 | Grudar no muro, perder tudo no canto | colisão | S (comandos ao acaso, já existe no `kite.js`) | TR 22 |
| K4 | Vantagem de lado de largada | `tools/kite.js` | S (com várias voltas e mais corridas; intervalo de confiança) | GEN A4, FES C6 |
| K5 | Água-viva inescapável ou inofensiva; corte decidindo a corrida | perseguição, `cortes` | S | TR 24-25 |

## 8. Mercado
| ID | Falha | Onde olhar aqui | Conferir | Ref. |
|---|---|---|---|---|
| M1 | Lista impossível ou de rota bem diferente entre os times | `listas`, `percurso` | S (`mercado.js`, A x B) | GEN A5, TR 26 |
| M2 | Mania acumulando com outra ou decidindo a partida | `MANIAS`, `ANIMO` | S | GEN A5 |
| M3 | Empate no modo memória, quem não pagou a tempo | `pontuar` | S, N | DTD C16 |
| M4 | Passo variável no movimento em grade | `modo-mercado.js` | S | TR 27 |

## 9. Ringue (luta em tempo real)
| ID | Falha | Onde olhar aqui | Conferir | Ref. |
|---|---|---|---|---|
| R1 | Combo infinito ou prisão no canto | tabela de quadros | S (`luta.js`: maior combo; ciclos de golpes que ligam) | GEN A6, TR 16 |
| R2 | Vantagem do Time A ou B pela ordem de processamento | `passo(est, entradas)` | S (lutas espelhadas: trocar os lados tem de dar o resultado espelhado) | GEN A6, TR 17-18 |
| R3 | Agarrão simultâneo, agarrão contra golpe no mesmo quadro, levantar e ser agarrado | regras | S | TR 17 |
| R4 | Troca de lado no meio do comando; atravessar o rival no canto | lado, empurrão | S | TR 14-15 |
| R5 | Meia-lua difícil no teclado ou especial sem querer | buffer, `cmdOk` | S, E | TR 13 |
| R6 | Retranca vence no tempo | relógio, dano na defesa | S (`luta.js` "só retranca") | TR 19 |
| R7 | Um golpe repetido vence sozinho (vantagem na defesa contada pelo primeiro acerto, e não pelo último) | `GOLPES` com `golpes`/`ativo` longo | S (`luta.js --repetir`) | hunt 23/12 |
| R8 | Comando que sai para quem só anda ou defende (última direção segurada, rival que troca de lado) | `achou`, `carregou`, `RECENTE` | S (`luta.js --golpes`) | hunt 23/12 |
| R9 | Equilíbrio que só vale para uma habilidade de robô | `confrontos` | S (`luta.js --golpes`, três habilidades) | hunt 23/12 |

## 10. Áudio
| ID | Falha | Onde olhar aqui | Conferir | Ref. |
|---|---|---|---|---|
| A1 | Som bloqueado até o primeiro gesto (botão do controle não conta) | `src/main.js` (aviso) | N, E | TEC 36, FES F1 |
| A2 | Duas músicas ao mesmo tempo (`Music` do Phaser e `Songs` por `<audio>`); música que não para | `Music`, `Songs`, `Disco` | N (`sonsTocando` e os `<audio>` tocando) | TEC 40, FES F2 |
| A3 | O Phaser pausa o som quando a janela perde o foco; o `<audio>` não | `pauseOnBlur` | N | TEC 39 |
| A4 | iPhone: chave de silêncio, contexto suspenso depois de bloquear a tela | `audioSession`, `silencio.mp3` | E (celular) | TEC 37-38 |

## 11. TV, tela dividida e leitura
| ID | Falha | Onde olhar aqui | Conferir | Ref. |
|---|---|---|---|---|
| V1 | Objeto de um time aparecendo na câmera do outro | `camera.ignore` (Kite, Mercado) | N (print das duas metades com marcas, avisos, setas) | TEC 45, FES D5 |
| V2 | Texto pequeno demais em meia tela vista do sofá | `G.txt`, caixas | N (print), E | FES D1, DTD C27 |
| V3 | Overscan corta bordas e HUD | margens | E (HUD dentro dos 90% do meio) | FES D2, DTD C24 |
| V4 | Informação só por cor (times, itens) | HUD, marcas | L, N | FES D3 |
| V5 | Pixel art borrado com escala não inteira | `pixelArt`, `Scale.FIT` | N, E | TEC 42-43 |

## 11b. Visual, animação e dinâmica na tela
Vale para todo escopo que mexa em tela. Pede print de verdade, das duas metades e no meio do movimento.
| ID | Falha | Onde olhar aqui | Conferir | Ref. |
|---|---|---|---|---|
| G1 | HUD sobreposto: relógio central em cima de posição/nome do time, aviso em cima do HUD | `relogio` (Kite, Mercado), avisos | N (print das duas metades) | 1º bug hunt |
| G2 | Texto que contradiz o estado (contador, "Aventura n de m", vez de quem, placar) | `ui.js` portrait, HUDs | N, L | 1º bug hunt |
| G3 | Animação que não termina, termina no lugar errado ou deixa objeto para trás (tween sem `onComplete`, `!` que fica, sprite fora da casa) | `tweens.add`, `destroy` | N (print no meio e depois) | TEC 11-15 |
| G4 | Duas animações brigando pelo mesmo objeto (tween novo sem matar o antigo: escala, alpha, posição) | `tweens.add` no mesmo alvo | L, N | TEC |
| G5 | Personagem atravessando ou se sobrepondo a parede, obstáculo, seguidor ou outro personagem | movimento por tween (`challenge`, `summon`, seguidores) | N, S | L5, L6 |
| G6 | Arte do cenário invadindo a área jogável (paredão, prateleira desenhados maiores que a colisão) | desenho x `*-regras.js` | N (comparar com a colisão) | 1º bug hunt |
| G7 | Mesma ação com resposta visual diferente nas duas metades (cor, tamanho, efeito só de um time) | cenas por time | N (mesma ação nos dois times) | FES D5 |
| G8 | Profundidade (`setDepth`) errada: HUD atrás do mundo, escuridão por cima de diálogo | `setDepth` | N | — |
| G9 | Ritmo das animações: espera longa sem retorno visual, ou animação curta demais para ser lida do sofá | `delay`, `duration`, `G.wait` | N (cronometrar) | X2 |
| G10 | Transição de cena com quadro vazio, piscada ou objeto da cena anterior visível | `scene.start`, fades | N (print logo depois da troca) | C1 |
| G11 | Aviso por cima do jogo (HTML) sem lugar livre: cobre HUD, menus ou o título conforme a tela | `main.js` aviso | N (cada tipo de tela) | 1ª leva de correções |
| G12 | Caractere que a fonte de pixel não tem (~, ≈, emojis): aparece deformado | `txt` | N (zoom) | 1ª leva de correções |

## 12. Arquivo da festa (`dist/`, `file://`) e celular
| ID | Falha | Onde olhar aqui | Conferir | Ref. |
|---|---|---|---|---|
| P1 | Asset carregado por caminho em vez de `ASSET()` (some no arquivo único) | `src/*.js` | V | CLAUDE.md |
| P2 | `fetch`/XHR, `getImageData` em imagem de `file://` (canvas "tingido"; recorte do fundo das fotos) | `semFundo` | N (abrir `dist/` por `file://`) | TEC 55-56 |
| P3 | `localStorage` diferente em `file://` (calibração, escalação lembrada) | `input.js`, `Escalacao` | N (`file://`) | TEC 57 |
| P4 | Página grande demais no iPhone (tudo em base64) | `dist/jogo-celular.html` | E | TEC 52 |
| P5 | `100vh`, área segura, rotação | `index-solo.html` | N (celular) | TEC 48-50 |

## 13. Ritmo e experiência (melhorias, não bugs)
| ID | Ponto | Conferir | Ref. |
|---|---|---|---|
| X1 | Um time termina muito antes e o outro fica esperando ou humilhado | S (`duracao.js` por time), N | FES C1 |
| X2 | Tempo morto: animações, menus e telas entre os jogos (meta: menus < 20% da sessão) | N (cronometrar) | FES C2, DTD C19 |
| X3 | Partida longa demais para a atenção da festa | S (`duracao.js`) | FES C3, DTD C36 |
| X4 | Ninguém lê as instruções: o objetivo precisa aparecer na hora em que importa | N | FES E1, DTD C22 |
| X5 | Catch-up que parece roubado | S, conversa | FES C5 |
| X6 | Sorte demais decidindo | S | FES C7 |
