# Simulações e invariantes

## O que já existe
| Comando | Mede | Meta |
|---|---|---|
| `node tools/varredura.js --sim` | roda tudo abaixo com tamanhos médios e resume | todos com ✓ |
| `node tools/sementes.js [n] [--times=...] [--tamanho=9]` | labirinto com solução, completo, sem sobreposição, picareta perto da pedra | 0 problemas |
| `node tools/checar.js` | jornadas dos maridos | 0 ✗ |
| `node tools/duracao.js [--times=...]` | duração de cada time e diferença | 17-20 min com 3 maridos por time; olhar o tempo de **cada** time |
| `node tools/duelo.js [lutas]` | vitória de cada confronto 1x1 e de trios | 45-55% |
| `node tools/kite.js [corridas] [voltas]` | duração, lados, cortes, águas-vivas, robôs ao acaso presos | lados perto de 50% |
| `node tools/mercado.js [partidas]` | tempo, manias, Time A x B | A x B perto de 50% |
| `node tools/luta.js [lutas]` | quadros, rounds, lados, maior combo, estratégias de uma coisa só | rounds 30-60 s, lados perto de 50%, combo < 40% |

Ao mexer num modo, rode o simulador dele com mais partidas do que o padrão.

## Quantas partidas bastam
A vitória é uma moeda (binomial). Margem de 95% em torno de 50%:

| partidas | margem |
|---|---|
| 100 | ± 10 pontos |
| 400 | ± 5 |
| 1000 | ± 3,1 |
| 2400 | ± 2 |
| 4000 | ± 1,6 |

- Com 300 corridas, 56% x 44% está fora da margem (± 5,7): é pista de vantagem de lado. Com 100, não diz nada.
- Para afirmar que um confronto fica entre 45% e 55% com 1000 partidas, o resultado precisa ficar
  entre ~48% e ~52%.
- Com dezenas de confrontos, um ou dois saem de 45-55% só por sorte: rode de novo com outra semente
  antes de mexer em números.
- Intervalo de Wilson para p em n partidas: `(p + z²/2n ± z·√(p(1-p)/n + z²/4n²)) / (1 + z²/n)`, z = 1,96.

## Testes que valem escrever quando a área mudar
Escreva em `tools/` (um script por modo, ou uma opção no simulador do modo), com semente fixa e código
de saída 1 quando a invariante quebra, como o `sementes.js`.

- **Invariantes por passo:** vida em [0, máximo]; um vencedor só; saída fechada sem todos os
  maridos; contagem de voltas e boias só sobe; lutador dentro da arena; efeito com contador entre 0 e
  a duração; ninguém age depois de cair.
- **Espelho:** rodar a mesma luta/corrida com os lados trocados (Time A no lugar do B, mesmas
  entradas espelhadas). Resultado diferente do espelhado = vantagem pela ordem de processamento. (R2)
- **Passo de tempo:** rodar a mesma corrida/compra com `dt` de 1/60, 1/144 e 0,05. Resultado muito
  diferente = física dependente de fps (T1). Com `dt` 0,05, conferir se alguém atravessou parede
  entre dois passos (segmento varrido). (K1)
- **Robô ao acaso + detector de trava:** entradas sorteadas por milhares de quadros; falha se o estado
  não muda por N quadros fora de uma pausa legítima, ou se a partida passa do p99 da duração. (F3)
- **Estratégia dominante:** liga de robôs (ao acaso, sempre o mais forte, guloso, só defende) e
  quantas vezes cada golpe é escolhido. Um robô ingênuo vencendo o esperto é achado. (D4, R6)
- **Quem começa:** separar a vitória por quem teve a primeira vez (Duelo) ou o lado (Kite, Ringue). (D4)
- **Varredura da ajuda:** no `duracao.js`, contar em quantas partidas a última ajuda muda o vencedor. (L7)
- **Semente que falhou vira regressão:** guarde a semente e a escalação no `historico.md` e rode-a de
  novo depois da correção.
