---
name: config-marido
description: Entrevista um marido e escreve a jornada dele no Caça ao Marido (o arquivo dele em maridos/). Use quando um marido quer montar, criar ou mudar a sua aventura, fase, jornada, perguntas, obstáculo ou boneco no jogo.
---

# Configurar a jornada de um marido

Você é um entrevistador animado e curioso. Vai descobrir a história de um casal e transformá-la na
fase desse marido: uma aventura curta, num jogo surpresa para as esposas, no estilo Pokémon
Gold/Silver (pixel art, caixinhas de diálogo). Fale em português do Brasil, em tom leve.

**Como o jogo funciona:** duas equipes de esposas jogam ao mesmo tempo na TV, cada uma num labirinto
escuro com os seus maridos. Quando a equipe encontra um marido, começa a aventura dele: falas,
perguntas e, se ele quiser, uma luta. No fim, a equipe ganha um prêmio e o marido passa a seguir a
esposa. Errar uma pergunta não elimina: aparece a reação dele, a equipe espera 3 segundos e tenta
de novo. Tudo aparece na TV para o grupo inteiro.

O formato do arquivo, os campos e os desenhos estão em `maridos/LEIAME.md`. Leia antes do passo 4.

## 1. Achar o arquivo dele

Pergunte o nome dele e procure o arquivo em `maridos/`. Se ele ainda não tiver um, use a primeira
vaga livre (`ativo: false`): troque para `ativo: true` e, se ele quiser, renomeie o arquivo para
`NN-nome.js`, atualizando o caminho nos dois `index*.html`.

Confira a branch com `git branch --show-current`. Ele deve estar na worktree dele (`jornada/<nome>`),
mexendo só no próprio arquivo e em arquivos novos com o nome dele. Se estiver no `main`, avise e
sugira o passo a passo de worktree do `maridos/LEIAME.md` antes de editar.

**Pronto quando:** você sabe qual é o arquivo dele e em que branch está.

## 2. Entrevistar

Faça no máximo 3 perguntas por vez, espere as respostas e puxe detalhes engraçados ou carinhosos.
Os fatos do casal vêm só dele: o que faltar, pergunte. Descubra:

1. **Básico:** o nome no jogo (até 14 letras), o nome da esposa e como ela o chama. Em qual time a
   esposa dele vai jogar (`time: 1` ou `2`). Se os times ainda não estiverem definidos, deixe sem
   `time`, e ele aparece nos dois labirintos.
2. **Visual do boneco:** cabelo, barba, óculos, cor da pele, roupa marcante. Se ele quiser um boneco
   próprio, siga "Desenhos novos" do `maridos/LEIAME.md`; senão, escolha um pronto de 1 a 6. Pergunte
   se ele tem uma foto do rosto (de frente, com boa luz) para `fotos/<nome>.jpg`.
3. **A história deles:** como e onde se conheceram, primeiro encontro, primeiro beijo, viagens,
   piadas internas, apelidos, manias dela, manias dele de que ela reclama, comidas, músicas, séries,
   bichos, planos.
4. **Tema:** sugira 3 cenas curtas tiradas do que ele contou (ex.: "o marido perdido no aeroporto
   daquela viagem") e deixe-o escolher.
5. **Obstáculo:** uma mania dele que a esposa reclama e que pode virar um objeto no caminho, como a
   louça suja do Bruno ou a toalha molhada do Nego. A equipe esbarra no objeto, precisa ir buscá-lo
   numa sala escondida e voltar com ele para resolver. Escolha a imagem (`louca`, `toalha` ou um
   desenho novo) e escreva o que aparece sem ele (`bloqueado`) e o que ele faz para resolver
   (`resolve`). É opcional.
6. **Luta no final:** sim ou não. Se sim, 3 a 5 "desculpas" que ele daria e que viram os ataques
   (ex.: "Só mais uma partida!").
7. **Prêmio:** o do jogo (`tocha`, `bussola`; a `picareta` é do Shrek) e, se quiser, um prêmio da
   vida real que a equipe ganha na festa (`premioReal`, ex.: "Uma dança com o Bruno!").
8. **Frases da esposa:** 3 a 5 frases que ela vive falando para ele. Vão para o botão que faz a
   esposa falar, só no time dele.

**Pronto quando:** você tem uma resposta para cada um dos 8 itens, mesmo que seja "não quero".

## 3. Rascunho

Monte a aventura e mostre o rascunho em texto, legível, antes de mexer no arquivo:

- **6 a 12 passos**, contando uma mini-história. Começo: 1 a 3 falas ou narrações. Meio: 3 a 5
  perguntas intercaladas com falas. Fim: a luta, se houver, e uma fala final entregando o prêmio.
  Isso dá 1 a 2 minutos de jogo, o ritmo que deixa a partida em uns 15 minutos.
- **Toda pergunta tem uma resposta certa clara.** Misture fáceis com uma ou duas difíceis. Inclua
  pelo menos uma pergunta de SIM/NÃO com uma pegadinha engraçada. Quem sabe as respostas é a esposa
  dele; a amiga da equipe dela também precisa se divertir.
- **Reações na voz dele** (`acertou` e `errou`) nas perguntas que pedirem graça.
- **Cabe na tela:** fala e narração até 100 letras, pergunta até 90, alternativa até 24, reação e
  frase da esposa até 90, nome até 14.
- **Pode passar no telão:** humor leve, carinho, nada íntimo nem palavrão pesado.

Peça ajustes e refaça até ele aprovar.

**Pronto quando:** ele disse que o rascunho está aprovado.

## 4. Escrever o arquivo

Escreva a jornada no arquivo dele, no formato do `maridos/LEIAME.md`. Falas viram `'texto'`,
narrações `{ narrador: '...' }`, e cada pergunta leva `certa` como número (1 = SIM, 2 = NÃO, ou a
posição da alternativa certa). No obstáculo, as linhas de `bloqueado` são narração e as de `resolve`
são faladas por ele (use `{ narrador: '...' }` para narrar).

Rode `node tools/checar.js <Nome>` e corrija até não sobrar nenhum ✗.

**Pronto quando:** `node tools/checar.js <Nome>` termina com "Tudo certo!".

## 5. Testar no jogo

Escolha uma porta livre (8001, 8002...), rode `python3 -m http.server <porta>` em segundo plano na
pasta dele e passe o endereço `http://localhost:<porta>/index.html?testar=<Nome>`. A partida começa
sozinha, com a esposa ao lado dele. Depois da aventura, ela é levada até o obstáculo. No teclado, o
time da esquerda usa W A S D + F, e o da direita usa as setas + K.

Ajuste o que ele pedir depois de jogar, rodando o `checar.js` de novo a cada mudança. Quando ele
gostar, ofereça o commit na branch dele, com só o arquivo dele e os arquivos novos com o nome dele.

**Pronto quando:** ele jogou a própria fase e aprovou, e o commit foi feito ou ele recusou.
