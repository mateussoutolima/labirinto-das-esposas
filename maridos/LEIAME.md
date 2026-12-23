# Jornadas dos maridos

Cada marido tem **um arquivo só dele** nesta pasta (`01-nego.js`, `02-bruno.js`...). Ali fica tudo
da sua parte do jogo: falas, perguntas, luta, prêmio e o seu obstáculo. Como cada um mexe só no
próprio arquivo, as jornadas se juntam sem conflito.

As vagas `05` a `08` estão vazias (`ativo: false`). Quem pegar uma vaga troca para `ativo: true`,
coloca o próprio nome e escreve a jornada.

## Como escrever

O jeito mais fácil: na sua worktree, abra o Claude Code e peça "quero montar a minha jornada" (ou
digite `/config-marido`). Ele entrevista você, escreve o seu arquivo, confere e abre o teste.
Quem preferir escrever à mão segue o modelo abaixo.

```js
marido({
  nome: 'Bruno',
  esposa: 'Nick',       // aparece no título, para o grupo dela escolher o lado
  time: 2,              // 1 = time da esquerda, 2 = time da direita; sem "time" = nos dois; 0 = fora
  visual: { ... },      // o boneco, por peças: monte na página editor/ (veja "Desenhos novos")
  foto: '',             // opcional: 'fotos/bruno.jpg' aparece no lugar do retrato
  premio: 'tocha',      // 'tocha', 'picareta', 'bussola' ou um texto ("Um shot de tequila!")
  premioReal: '',       // opcional: um prêmio extra, da vida real
  desculpas: ['Esqueci!'], // opcional: as "desculpas" que ele usa como ataque na luta
  frasesDaEsposa: ['Amor, abre um vinho!'], // opcional: frases que a esposa vive falando (botão de falar)
  aventura: [
    'texto',                                        // o marido fala
    { narrador: 'texto' },                          // narração
    { pergunta: '...?', certa: 1 },                 // SIM (1) ou NÃO (2)
    { pergunta: '...?', opcoes: ['A', 'B', 'C', 'D'], certa: 3 }, // alternativas (2 a 4)
    //   em qualquer pergunta, opcional: acertou: 'texto', errou: 'texto'
    { luta: true },                                 // mini-batalha que termina com a aliança
  ],
  obstaculo: {          // opcional: fica no caminho e só sai com este marido junto
    imagem: 'louca',    // 'louca' ou 'toalha' (ou um desenho novo, veja abaixo)
    bloqueado: ['O que aparece quando o time chega sem ele.'],
    resolve: ['O que ele fala quando resolve.', { narrador: 'O que acontece.' }],
    // opcional: coisas (ou bichos) a achar pelo labirinto antes de o caminho abrir
    buscar: [{ imagem: 'gato_preto', nome: 'Maria Pretinha' }],
    falta: 'O que ele fala enquanto ainda falta algum.',
  },
});
```

O `time` é só o ponto de partida: na TV, antes de cada partida, os times são sorteados,
escolhidos um marido por vez ou arrumados à mão na tela de escalação (Time A, Time B, os dois ou fora). Com `time: 0`, o marido começa
fora e só entra se alguém o escalar; no celular ele fica fora.

Cada marido rende **1 a 2 minutos** de jogo: umas 3 a 6 perguntas, falas curtas e, se quiser, uma
luta. A partida inteira foi pensada para uns 15 minutos; hoje são 3 maridos por time.

## Testar só a sua jornada

Na pasta do jogo (a sua worktree):

```
node tools/checar.js Bruno                 # confere erros de escrita, resposta certa, imagens
python3 -m http.server 8002                # use uma porta diferente de cada um (8001, 8002...)
```

Abra `http://localhost:8002/index.html?testar=Bruno`. A partida começa sozinha, com a esposa do
lado do seu marido. Depois da aventura, ela é levada até o seu obstáculo. Teclado: o time da
esquerda usa W A S D + F, e o da direita usa as setas + K.

## Trabalhar em paralelo (uma worktree por marido)

Quem coordena, na pasta principal do jogo, cria uma worktree para cada um:

```
git worktree add ../labirinto-bruno -b jornada/bruno
git worktree add ../labirinto-nego  -b jornada/nego
```

Cada marido abre a sua pasta (`../labirinto-bruno`), edita **só** `maridos/NN-seu-nome.js`, testa e
faz commit na sua branch. Arquivos novos (fotos, desenhos) levam o seu nome: `fotos/bruno.jpg`,
`tools/obstaculo_bruno.py`.

Não mexa em `config.js`, `src/` nem nos `index*.html`: são de todos. Se precisar mudar algo ali,
peça para quem coordena fazer isso no `main`.

Para juntar, na pasta principal, no `main`:

```
git merge jornada/bruno
git merge jornada/nego
node tools/checar.js         # todas as jornadas juntas
node tools/duracao.js        # quanto a partida deve durar
python3 tools/build.py       # gera os arquivos jogáveis em dist/
git worktree remove ../labirinto-bruno   # quando terminar
```

A pasta `dist/` fica fora do git: ela é gerada pelo `build.py` depois de juntar tudo. Por isso
ninguém tem conflito nela.

Se cada um estiver no próprio computador, em vez da worktree use um clone e a branch:
`git switch -c jornada/bruno`, depois `git push -u origin jornada/bruno`, e quem coordena junta.

## Desenhos novos

- **Boneco:** rode `python3 tools/servidor.py` e abra `http://localhost:8000/editor/`. Escolha o marido,
  monte cabelo, barba, óculos, chapéu, roupa e cores, e clique em "Salvar no jogo": a linha `visual`
  do seu arquivo é reescrita. Quem não tem `visual` usa `boneco: 1` a `6` (bonecos prontos).
- **Obstáculo novo:** desenhe uma imagem de 16x16 em `assets/nome.png` (veja `tools/obstaculos.py`)
  e use `imagem: 'nome'`.
