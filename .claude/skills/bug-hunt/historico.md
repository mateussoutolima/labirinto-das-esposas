# Histórico dos bug hunts

A entrada mais nova vem primeiro. Descreva bugs pelo mecanismo: nada de perguntas, respostas, falas
ou surpresas (o repositório é público).

## 20/12/2026: primeiro bug hunt completo

Commit base: `11a0ffb` (branch `skills/bug-hunt`); correções na branch `bughunt/primeiro`. Escopo
completo: quatro revisores (cenas e entrada; tempo, fim e torneio; Labirinto; Duelo, Kite, Mercado e
Ringue), testes de navegador e, a pedido do usuário, uma passada visual pelos cinco modos (seção 11b
do catálogo e roteiro 15, criados nesta leva).

### Achados corrigidos (cada um com teste antes e depois)
| Gravidade | Onde | Mecanismo | Teste |
|---|---|---|---|
| crítico | Torneio | um B no placar encerrava o torneio | `tools/torneio.js` |
| maior | Entrada | `repeatAt` antigo rolava o cursor da pausa com o direcional segurado | `tools/entrada.js` |
| maior | Ringue | o A/B que fechava a pausa virava golpe (`isDown` + `f.ant` velho) | navegador |
| maior | ferramenta | robô do `duracao.js` parava esperando ajuda (45% dos times); nova mediana 16:05, 80% entre 15:11 e 17:35 | `ajudas.js` do revisor |
| menor | Entrada | repetição automática do teclado contava como toque | `tools/entrada.js` |
| menor | Entrada | fim do agito soltava botões segurados como aperto novo; aperto que liga o agito agia no jogo | `tools/entrada.js` |
| menor | Entrada | direção com prioridade fixa (E4): agora vale a última apertada | `tools/entrada.js` |
| menor | Labirinto | visão do marido atravessava obstáculo, mago e outro marido (L3) | semente 122618498, time A, escalação padrão |
| menor | Labirinto | ajuda por tempo no meio do passo engolia o encontro; agito no meio do passo começava aventura | leitura + navegador |
| menor | Labirinto | `generatePair` desistia com tamanho fixo pequeno (time sem marido e saída fechada): agora cresce o labirinto | `sementes.js --tamanho=5` e `6` |
| menor | Labirinto | "Aventura n de m" usava a posição no caminho, não a ordem de encontro | navegador |
| menor | Kite | pedra freava por quadro (quase parava a 144 Hz) | 30/60/144 Hz: 255/247/241 px (antes 108/79/61) |
| menor | Duelo | escudo "duas vezes seguidas" não zerava com vez perdida | `duelo-inv.js` do revisor |
| menor | Áudio | efeitos tocados com som bloqueado saíam todos juntos ao liberar (A1) | macaco: 10 sons antes, 0 depois |
| menor | Áudio | sair pela pausa deixava a música viva | navegador |
| menor | Tempo | aba escondida andava relógio e ajudas | navegador (`game.events.emit('hidden')`) |
| trivial | Cenas | `on('shutdown')` virou `once` (C4); base dos eixos por painel nos controles | leitura |

### Propostos, esperando o coordenador (gosto, regra ou equilíbrio)
- Duelo: quem começa vence 56% no 3x3 (58% 2x2, 61% 1x1; 30.000 lutas). Opções: o time que escolhe
  depois começa; alternar no torneio; compensação pequena. Pôr a linha no `duelo.js`.
- Kite: empate no mesmo quadro (tesourada e chegada) favorece o time A (índice 0 vence 53,7% com
  cortes, 50,2% sem). Decidir as duas tesouradas pelo estado do começo do quadro.
- Visual: relógio central cobre o "1º/2º" e o nome do Time B (Kite e Mercado); aviso de som bloqueado
  cobre o HUD do Time A; arte do paredão do Kite invade a pista (~0,55 do raio).
- Escalação: Enter marca marido mas a dica diz "Enter: começar".
- Labirinto: a última ajuda decide o vencedor em 10-13% e dispara em ~95% das partidas; a escalação
  padrão dá 76% x 24% (itens de busca só de um lado) e a tela não avisa; espiar a outra metade mostra
  saída e pedra (mesma planta).
- Agito conta no relógio e nas ajudas; espera dos magos não desconta a pausa; recarregar perde o
  torneio (propor `sessionStorage`); Y troca de lado no meio do torneio.

### Pistas em aberto
- A3: `<audio>` das músicas não pausa quando a janela perde o foco (de ouvido, no ensaio).
- Ringue: duas assimetrias de 1 quadro (ordem do laço; `ameaca` vê o golpe do mesmo quadro) sem
  efeito no resultado (A 50% x B 50%). Corrigir para o espelho virar invariante.
- Ringue: comentário `JUNTOS = 4` não bate com o efeito (`KARA = 3`).
- A ajuda "maridos" dá a picareta e a do chão continua lá (aviso repetido).
- Kite: um corte no fim decide a corrida; Mercado: a mania de esquecer a lista só aparece abrindo a lista.

### Lições do processo
- Não use `git stash` nesta pasta: ele levou para o índice a worktree de outra sessão.
- Print no meio de um esmaecimento engana (o "JÁ!" parecia cinza): confirme no código.
- Simulador que sorteia uma vantagem (quem começa) a esconde: meça separado.

## 20/12/2026: criação da skill (ainda sem bug hunt)

Commit base: `e5f2a47` (main com o Ringue). Pesquisa em 6 frentes mais o repositório base
(`pesquisa/`). Ferramentas novas: `tools/varredura.js`, `tools/sementes.js`, `tools/macaco.js`.

Conferido ao criar as ferramentas:
- `sementes.js`: 3.600 partidas (25 escalações, também com tamanho 9) sem problema. Com dois erros
  plantados numa cópia do gerador, marcou 33% e 100% das partidas: o resolvedor pega o que deve.
- `varredura.js --sim`: tudo ✓ em ~2 min (montagem, jornadas, 3.600 labirintos, duração, Duelo,
  Kite, Mercado, Ringue).
- `macaco.js`: 90 s de teclas ao acaso, do título à partida do Labirinto com pausa, sem erro de
  JavaScript, fps mínimo 60, maior parada 38 s (dentro da partida).

### Pistas em aberto (nenhuma confirmada: verificar no primeiro bug hunt)
- **T1** Kite (`src/modo-kite.js` ~244) e Mercado (`src/modo-mercado.js` ~232) passam o `delta` do
  quadro para as regras (`dt = min(0.05, delta/1000)`): ritmo e colisão podem mudar com 120/144 Hz e
  com quadros lentos.
- **K4** `node tools/kite.js` com o padrão (300 corridas, 2 voltas) deu lado de cima 56% x 44%, fora
  da margem de 300 corridas (± 5,7); na varredura completa (150 corridas) deu 51% x 49%, e o JOURNAL
  registra 53% x 47% com 3 voltas. Provavelmente ruído: fechar com 1000 corridas.
- **L3** `World.spotted` pode ver a esposa através de obstáculo, mago ou outro marido (só parede e
  pedra cortam a visão); `challenge` leva o marido até ela sem checar a passagem; `summon` pode pôr
  um marido em cima de um seguidor.
- **C4** `this.events.on('shutdown', ...)` no `create` de `src/ui.js` (~38) e `src/world.js` (~114):
  um ouvinte a mais por partida.
- **E4** `TeamInput.dir()` tem prioridade fixa (cima > baixo > esquerda > direita): segurar cima e
  apertar direita não vira a esquina.
- **A3** o Phaser pausa o som quando a janela perde o foco; as músicas por `<audio>` (`Songs`) não.
- **D1** `fimDaVez` em `src/duelo-regras.js`: conferir se o efeito do outro lado conta na vez certa e
  o que acontece com o contador de um marido que sai do campo com efeito.
- **L2** `Maze.generatePair` devolve o último labirinto, mesmo incompleto, depois de 50 tentativas
  (nenhum caso visto em 3.600 partidas).
- **A1** (visto no teste do macaco, áudio bloqueado): os efeitos tocados com o som bloqueado ficam
  presos e, quando alguém libera o som, tocam todos juntos (19 `sfx_magia` de uma vez, depois de 90 s
  de jogo só com teclas). Na festa, botão de controle não libera o som. Conferir de ouvido e decidir:
  não tocar efeitos com `game.sound.locked`, ou descartar os presos ao liberar.
- **V2** o aviso "Som bloqueado" (`src/main.js`) fica em cima do HUD do Time A (cobre o contador de
  maridos).
- **A2** com o som bloqueado havia duas `musica_labirinto` (uma parada e não destruída): conferir
  `Music.play` com o som liberado.
- **M1** `tools/mercado.js` (300 partidas): com 8 itens, Time A x B deu 41% x 59%, fora da margem
  (± 5,7); as outras linhas ficaram perto de 50%. Rodar com mais partidas antes de concluir.
- Cheiros da varredura ainda não triados: `this.placarDesde` (Mercado, Painel) e `this.rest`
  (cena `controles`) não zeram no `create`.

### Sementes de regressão
(nenhuma ainda)
