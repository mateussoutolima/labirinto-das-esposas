# O Labirinto das Noivas

Um jogo no estilo dos RPGs antigos de Game Boy Color, feito para uma festa de noivas.
Dois times jogam ao mesmo tempo, cada um com um controle, com a tela dividida na TV. Cada time
anda por um labirinto escuro e encontra os noivos pelo caminho. Cada noivo tem a sua aventura,
com falas, perguntas de SIM/NÃO ou de alternativas e, às vezes, uma luta. Com todos os noivos
seguindo a noiva, o altar abre. O primeiro time a chegar lá vence, e então rolam os créditos.

Tem também uma versão de celular, com uma noiva só e controles na tela.

**Jogue online:** https://mateussoutolima.github.io/labirinto-das-esposas/

## Como jogar

Primeiro gere os arquivos jogáveis com `python3 tools/build.py` (a pasta `dist/` fica fora do git).

- **Na TV (dois times):** abra `dist/jogo-das-noivas.html` no Chrome. Funciona sem internet.
- **No celular:** abra `dist/jogo-celular.html`.

Vence o primeiro time que encontrar todos os seus maridos e chegar à saída. A partida dura uns 15
minutos. Se um time demorar, o jogo ajuda sozinho: aos 12 minutos dá uma bússola, aos 13 acende
todas as tochas e aos 14 e meio os maridos que faltam vêm até a esposa, cada um ainda com a sua
aventura (`regras.ajudas` no `config.js`).

Os controles vibram: na contagem, nas lutas, nos acertos e quando o outro time pega um marido. Um
"coração" pulsa no controle quando um marido está perto, e bate mais rápido quanto mais perto ele está.

Antes de começar, clique na tela ou aperte uma tecla uma vez. O navegador só libera o som depois disso.

| Ação | Controle | Teclado (time esquerdo / direito) |
| --- | --- | --- |
| Andar | direcional ou analógico | W A S D / setas |
| Confirmar | A | F / K |
| Voltar | B | G / L |
| A noiva fala uma frase | X ou Y | E / O |
| Modo festa (globo de discoteca) | L1 ou R1 | P |
| Testar e calibrar controles (no título) | − (SELECT) | T |
| Trocar os lados (no título) | Y | Tab |

Os maridos ficam no labirinto do seu time (cada time tem os seus). Alguns deixam um obstáculo no
caminho, como uma louça suja ou uma toalha molhada, que só sai da frente com o marido responsável junto.

## Como personalizar

Cada marido escreve a sua jornada num arquivo só dele, em `maridos/`, de preferência com a skill
`/config-marido` do Claude Code, que entrevista e escreve o arquivo (veja `maridos/LEIAME.md`:
como escrever, como testar com `index.html?testar=Nome` e como trabalhar cada um na sua worktree).
O resto fica em `config.js`: os times, os magos e as perguntas, as frases da noiva, as regras e os
créditos.

```
node tools/checar.js      # confere as jornadas (erros de escrita, resposta certa, imagens)
node tools/duracao.js     # estima quanto dura uma partida
python3 tools/build.py    # gera os arquivos jogáveis em dist/
```

**Surpresas (não contem para as esposas):** o modo festa não aparece em lugar nenhum do jogo. Elas
descobrem apertando L1 ou R1 no controle (P no teclado, A e B juntos no celular). As músicas da
festa e dos créditos também são easter eggs: ficam em `festa.musica` e `creditos.musica` no
`config.js` (arquivos em `assets/`), e o título não mostra os nomes.

A página `roteiro/index.html` traz o roteiro para os noivos montarem a sua aventura com a ajuda de uma IA.

## Pastas

- `maridos/` — a jornada de cada marido, um arquivo por pessoa
- `src/` — o código do jogo (Phaser 3)
- `assets/` — imagens, músicas e sons já prontos para o jogo
- `tools/` — scripts que geram os desenhos e sons e montam os arquivos de `dist/`
- `fonte_assets/` — imagens e áudios originais usados como base (os áudios grandes ficam fora do git)
- `dist/` — os arquivos jogáveis, gerados por `tools/build.py` (fora do git)
- `roteiro/` — página com o roteiro para os noivos montarem a aventura
- `prints/` — telas do jogo

## Créditos e licenças

- Motor do jogo: [Phaser](https://phaser.io), licença MIT.
- Personagens base, músicas e efeitos sonoros: projeto *Monster Tamer*, da Dev Share Academy,
  licença MIT (veja `fonte_assets/LICENSE-monster-tamer.txt`).
- Fontes: Press Start 2P e VT323, licença SIL Open Font License.
- A batida da festa e a vinheta de encontro foram compostas para este jogo (`tools/festa.py`, `tools/vinheta.py`).
- Música da festa: "MC POZE NOS ANOS 80", do canal PMM. Música dos créditos: "Predador de Perereca (1982)",
  do canal BLOW RECORDS. Não são de licença livre: o uso é só para a festa, sem autorização para redistribuir.
