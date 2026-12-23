# Checklist do ensaio e do dia da festa

O que só se confere com o equipamento de verdade. Vem da pesquisa (`pesquisa/duelo-torneio-dia.md`,
parte 3, e `pesquisa/festa-tela-dividida.md`). Num bug hunt, entregue esta lista ao usuário com o que
mudou desde o último ensaio; não marque como feito o que você não viu.

## Na véspera
1. Atualizar macOS e Chrome. Depois, `python3 tools/build.py` e copiar `dist/` para o notebook **e**
   para um pendrive. Abrir os dois HTML por `file://` e jogar 1 minuto de cada modo.
2. `node tools/varredura.js --sim` e `node tools/duracao.js --times=...` com a escalação da festa;
   anotar a duração esperada (+30%).
3. Controles carregados, pilhas de reserva, cabos USB e um adaptador HDMI de reserva.
4. Uma folha de papel para o placar do torneio (se a página recarregar, o torneio se perde).

## Na chegada, antes dos convidados
5. Notebook na tomada, tampa aberta, `caffeinate -d -i` no Terminal, foco "Não perturbe". Fechar
   apps que mostram notificações (uma notificação na TV pode revelar uma surpresa). Recusar atualizações.
6. HDMI: 1920 x 1080 a 60 Hz. A 120 Hz os modos de passo variável mudam de ritmo (catálogo T1).
7. TV no modo Jogo/PC (menos atraso) e em "Ajuste à tela"/"Just Scan" (sem overscan): os 4 cantos
   do jogo aparecem.
8. Saída de som na TV; volume acertado com o barulho da sala.
9. Parear os controles na sala e abrir a cena `controles`: cada controle no time certo. Desligar e
   religar um: o outro não troca de time.
10. **Teclado compartilhado**, se for usar: na cena `controles`, os dois times seguram todas as teclas
    ao mesmo tempo (W A S D + F G E e setas + K L O). Tecla que some = ghosting do teclado; troque de
    teclado ou use controles. (catálogo E6)
11. Abrir o jogo, clicar uma vez na página (som e foco), tela cheia pelo sistema (Ctrl+Cmd+F).
    Apertar Esc e a pausa: a tela cheia continua.
12. Do ponto mais longe do sofá, ler uma fala de diálogo, o HUD de meia tela e o placar.
13. Fechar as outras abas.

- Com o notebook da festa: segurar uma tecla de direção e abrir a pausa; segurar Esc; fechar a pausa
  do Ringue com A segurado. Nada deve andar sozinho (testado em node; conferir no teclado real).
- Ouvir: as músicas param quando a janela perde o foco? (pista A3)
- Com os dois controles: trocar os lados com Y, montar um torneio, dar F5 no meio. Cada grupo continua
  com o seu nome e os seus pontos?
- Ringue, com os controles da festa: cada um faz o golpe do seu marido 5 vezes de cada lado (o comando está
  embaixo do nome). Se o de carga, a meia-volta ou o de botão repetido não sair, anotar qual.
- Escolher os times um por vez e desligar o controle de quem está na vez: ele volta para o mesmo time?
- Clicar fora da janela do jogo com a partida rodando: os controles continuam respondendo? (o relógio
  não para nesse caso)

## Durante
14. Alguém lê as instruções em voz alta e diz o objetivo numa frase.
15. Placar do torneio também no papel.
16. Som caiu: trocar a saída para o alto-falante interno e de volta para a TV. Controle caiu: cabo.
    Página travou: recarregar e seguir pelo papel.
17. Respeitar o tempo combinado; se estourar, ir direto à final.
