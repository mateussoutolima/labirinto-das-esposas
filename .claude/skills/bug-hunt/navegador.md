# Testes no navegador

Use o Chrome por automação (skill `claude-in-chrome`). Abra uma aba nova; não mexa nas abas do usuário.

## Preparar
1. Servidor na raiz, em segundo plano: `python3 tools/servidor.py 8123`.
2. Abra `http://localhost:8123/index.html` (TV) ou `index-solo.html` (celular).
3. Clique uma vez na página com o mouse da automação (`computer`, depois de um print): libera o som
   e o foco. Tecla sintética não libera; sem esse clique, os sons se acumulam e as contagens de som do
   macaco não valem (o campo `audio` da amostra diz se está bloqueado).
4. Carregue o macaco (cada comando da automação tem de terminar em menos de ~45 s):
   ```js
   await new Promise((ok) => { const s = document.createElement('script'); s.src = '/tools/macaco.js?' + Date.now(); s.onload = ok; document.head.append(s); });
   ```
5. Antes de cada teste, `const a = Macaco.amostra()`; depois, `Macaco.comparar(a, Macaco.amostra())`,
   sempre com as duas amostras na mesma tela (título com título, por exemplo).

## Apertar teclas
A entrada é lida a cada quadro: o aperto precisa ficar segurado uns 200 ms.
```js
const aperta = async (code, ms = 200) => { Macaco.tecla(code, 'keydown'); await new Promise((r) => setTimeout(r, ms)); Macaco.tecla(code, 'keyup'); };
```
Time A: W A S D, F = A, G = B, E = falar, 1 = Start. Time B: setas, K = A, L = B, O = falar, 2 = Start.
Enter também é A do Time B; Esc pausa. P é o agito (é surpresa: não descreva o que ele faz em
nada público).

## Atalhos para chegar rápido a um estado
- `index.html?testar=Nome`: começa ao lado daquele marido e depois leva ao obstáculo dele.
- `game.scene.getScene('ui0')` / `'world0'`: `ui.startBattle(...)`, `ui.win()`.
- Ajudas: recue `Match.startAt` (ex.: `Match.startAt -= 15 * 60000`) e ande um passo.
- Cena ativa: `game.scene.getScenes(true).map((s) => s.scene.key)`.
- Erros: leia o console com `read_console_messages` filtrando por `Error|error|Uncaught`.

## Roteiros (cada um vira um item do relatório)
1. **Duas vezes seguidas.** Em cada modo: jogar até o fim, voltar aos modos, jogar de novo sem
   recarregar. Comparar as amostras: texturas, sons, ouvintes e `ouvintesShutdown` não devem crescer
   a cada volta. O HUD da segunda partida começa zerado. (C1-C8)
2. **Segurar ao fechar.** Fechar a pausa, cada diálogo, o quiz, a luta e cada tela de fim segurando A
   300 ms: nada é escolhido sozinho na tela seguinte. Repetir com B e com Start. (E1)
3. **Martelar.** A a 10 apertos por segundo em diálogos, quiz, escolha de golpe e instruções. (E2)
4. **Por cima.** Abrir a pausa e o agito no meio de diálogo, luta, quiz, troca de cena e vitória. (E3)
5. **Pausa longa.** Pausar 60 s no meio de cada modo e voltar: relógio, ajudas, recargas e música
   não andaram. (T3, T4)
6. **Aba escondida.** Abrir outra aba por 20 s no meio da corrida, da luta e do labirinto; voltar e
   ver se nada atravessou parede nem pulou tempo. (T2)
7. **Vitória cruzada.** Um time vence enquanto o outro está em diálogo, luta, pausa ou menu: as duas
   metades terminam limpas, sem promessa acordando depois. (C5, F5)
8. **Empates.** Forçar K.O. duplo no Ringue e no Duelo, os dois pagando juntos no Mercado, torneio
   empatado. (F1, F6)
9. **Botão de pânico.** No torneio, segurar B, Esc e Start em cada tela: só o B do placar encerra. (F4)
10. **Time B.** Percorrer o caminho de vitória de cada modo com o Time B: o ponto vai para o time
    certo e a tela do vencedor é a dele.
11. **Câmeras.** Print das duas metades no Kite e no Mercado com marcas, setas e avisos: nada de um
    time na metade do outro. (V1)
12. **Macaco.** A automação desiste de um comando depois de ~45 s: dispare sem esperar e consulte
    depois.
    ```js
    window.__res = null; Macaco.rodar({ segundos: 120 }).then((r) => (window.__res = r)); 'ok'
    // ... depois de 120 s:
    const r = window.__res; r && JSON.stringify({ erros: r.erros, cenas: r.cenasVistas, parada: r.maiorParadaSemMudarCena_s, em: r.paradaEm, fps: r.fpsMin, cresceu: r.cresceu })
    ```
    Rode a partir da tela de modos e outra vez a partir de uma partida do Labirinto. Erros e
    `maiorParadaSemMudarCena_s` grande (mais de 40 s sem trocar de cena nem mexer no `Match`, fora de
    diálogo longo) são pistas de trava.
13. **Arquivo da festa.** `python3 tools/build.py` e abrir `dist/jogo-das-noivas.html` por
    `file://`: fotos recortadas aparecem, som toca, a escalação é lembrada. (P1-P3)
14. **Celular.** `index-solo.html` com a janela em 390 x 844: botões, toque duplo, rotação. (E10, P5)

15. **Passada visual.** Em cada modo, do título até a tela de fim, tire prints das duas metades: na
    escolha, no começo, no meio de cada animação (golpe, encontro, "!", contagem, tesourada, pagamento),
    numa pausa e no fim. Use `computer` com `zoom` nas bordas do HUD. Para cada print, pergunte: algo
    sobreposto ou cortado? o texto bate com o estado? a animação acabou onde devia? as duas metades
    respondem igual à mesma ação? Fotos no meio de um esmaecimento enganam: confirme no código antes de
    chamar de achado. (G1-G10, V1-V5)

Tire prints só do que mostrar um problema ou do que o usuário precisar ver. Não publique prints com
perguntas, respostas ou surpresas.
