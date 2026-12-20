# Histórico dos bug hunts

A entrada mais nova vem primeiro. Descreva bugs pelo mecanismo: nada de perguntas, respostas, falas
ou surpresas (o repositório é público).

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
