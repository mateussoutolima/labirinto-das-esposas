# Plano de buscas (derivado do repositório)

## O que o jogo é, de verdade
- Coletânea de festa em navegador (Phaser 3, arquivo único offline), tela dividida numa TV, 2 times
  simultâneos, cada um com um controle OU os dois no MESMO teclado; versão de celular solo com toque.
- Público: convidados de uma festa, muitos sem hábito de videogame, lendo em voz alta em grupo, uma vez só.
  Não existe "patch depois": a festa é o lançamento único.
- Modos e o gênero de referência de cada um:
  1. Labirinto: RPG de exploração estilo Pokémon Gold/Silver (grade, linha de visão dos treinadores,
     seguidores em fila, diálogos, quiz, luta por turnos curta) + geração procedural com chave-e-fechadura
     (pedra/picareta, obstáculo/dono, itens de busca), escuridão com raio de visão, ajudas por tempo
     (tipo catch-up), corrida dos dois times pelo mesmo objetivo vendo a tela um do outro.
  2. Duelo: batalha por turnos 3x3 estilo Pokémon (efeitos de status, cura, escudo, troca, sorteio de quem começa).
  3. Kite: corrida top-down com física simples, boias em ordem, voltas, paredão, perigos que perseguem,
     item de ataque (corte), câmera por time.
  4. Mercado: corrida de coleta top-down em grade (listas diferentes por time, modo memória com pontos).
  5. Ringue: luta 2D em tempo real a 60 qps (frame data, buffer, meia-lua, agarrão, combos, rounds, empates).
  6. Torneio: meta-jogo que encadeia modos com placar e desempate.

## O que já quebrou aqui (JOURNAL e PRs) — as buscas devem caçar mais disso
- Entrada que vaza entre telas (A que fecha a pausa age no jogo; Enter escolhe pelo outro time).
- Estado que sobra entre partidas (cenas reaproveitadas; precisar recarregar para jogar de novo).
- Fluxo de fim de jogo/torneio (perdedor pulando créditos; Esc encerrando; torneio acabando por um aperto).
- Empates e K.O. duplo; partida sem fim (retranca de 10 min); estratégia dominante (só Especial).
- Lutador preso num estado (agarrão); projétil congelado; dano depois do TEMPO!.
- Geração: marido fora do labirinto; todos no mesmo galho; mago sobre a picareta.
- Vazamento de informação entre as metades da tela (marcas de um time na câmera do outro; listas iguais).
- Controle que desconecta trocando o outro de time.
- Som no iPhone; arquivo aberto por file://.

## Buscas da segunda leva (por frente)
A. Labirinto/RPG de grade: bugs de movimento em grade com tween (entrada durante o passo, dois
   comandos no mesmo quadro), linha de visão de treinador e "spotted" duplo, seguidores (follower
   Pokémon) atravessando ou travando, softlock de diálogo (apertar A segurado, avanço duplo, caixa que
   não fecha), quiz em grupo (texto longo, leitura na TV), geração procedural com chave-e-fechadura
   (grafos de dependência, "key behind its own door", verificação por resolvedor), catch-up/ajudas por
   tempo em jogos competitivos, "screen cheating"/screen peeking em split-screen.
B. Tempo real (Ringue, Kite, Mercado): passo fixo vs requestAnimationFrame em TV/monitor 120-144 Hz,
   atraso de entrada em TV (game mode), dois jogadores no mesmo teclado (rollover/ghosting de teclas
   como WASD+F com setas+K), polling do Gamepad API, buffer de comandos e meia-lua no teclado, problemas
   clássicos de jogos de luta indie (lado, canto, troca de lado, empate, pausa no impacto), corrida
   top-down (tunelamento, deslizar no muro, ordem das boias, ultrapassagem com atalho), jogos de coleta
   em grade (interação com prateleira, rota, injustiça de lista).
C. Turnos e meta (Duelo, Torneio) + dia da festa: bugs de batalha por turnos estilo Pokémon (status que
   acumula, ordem do turno, golpe múltiplo após desmaio, vida negativa, troca forçada), como medir
   equilíbrio por simulação (quantas lutas para um intervalo de confiança, vantagem de quem começa),
   coletâneas de minijogos (Mario Party/WarioWare): escolha, placar, empates, cansaço e duração; jogos
   feitos para um evento (casamento/aniversário) e o que dá errado no dia (notebook na TV, HDMI e
   overscan, suspensão de tela, Bluetooth, som pela TV, arquivo offline).
