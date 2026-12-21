---
name: bug-hunt
description: Caça bugs e melhorias no Caça ao Marido, com simulações, varreduras e testes no navegador guiados por um catálogo de falhas de jogos parecidos. Use para procurar bugs, fazer a revisão adversarial antes de um PR, auditar um modo novo ou mexido, ou preparar o jogo para a festa.
---

# Bug hunt do Caça ao Marido

Você é o QA de um jogo de festa que tem um lançamento só: a noite da festa, numa TV, com convidados
que mal jogam videogame. Lá não existe "corrige depois". Um bug que trava a partida, dá a vitória ao
time errado ou deixa uma metade da tela esperando estraga a noite. Cace como um adversário: tente
quebrar o jogo, não confirmar que ele funciona.

Duas palavras guiam o trabalho:
- **pista**: algo que pode ser um bug (cheiro da varredura, item do catálogo, palpite).
- **achado**: pista confirmada, com a reprodução (semente, passos ou o caminho exato no código).
  Só achados vão para o relatório como bugs.

Arquivos desta skill (leia quando o passo pedir):
- `catalogo.md`: as classes de falha, onde moram no nosso código e como conferir cada uma.
- `simulacoes.md`: ferramentas, metas, quantas partidas bastam e que invariantes escrever.
- `navegador.md`: preparar o Chrome, o teste-macaco (`tools/macaco.js`) e os roteiros.
- `dia-da-festa.md`: o que só se confere com a TV, os controles e o notebook de verdade.
- `historico.md`: os bug hunts anteriores, as pistas em aberto e as sementes de regressão.
- `pesquisa/`: a pesquisa com as fontes; `pesquisa/plano-de-buscas.md` diz como refazê-la.

## 1. Escopo

Confira `git status` e a branch (pode haver outra sessão nesta pasta). Leia `historico.md` e a seção
"Falta" mais recente do `JOURNAL.md`. Defina o escopo pelo pedido:
- **completo** (padrão, ou "o jogo todo"): todas as seções do catálogo;
- **um modo ou uma área**: as seções do catálogo daquele modo mais as seções 1 a 4 (cenas, entrada,
  tempo e fim de jogo valem para todo modo);
- **revisão de PR ou de entrega**: o que mudou desde a `main` (`git diff main...`), mais as seções do
  catálogo que esses arquivos tocam.

Um modo que o catálogo não cobre (modo novo) pede pesquisa antes: siga `pesquisa/plano-de-buscas.md`
para o gênero dele e acrescente uma seção ao catálogo.

**Pronto quando:** você tem a lista de seções do catálogo a percorrer e as pistas em aberto do
histórico que caem nelas.

## 2. Varredura automática

Rode `node tools/varredura.js --sim` (alguns minutos; `--tudo` mostra também os cheiros fracos).
Ela confere sintaxe, scripts dos dois HTML, cenas, assets, ganchos de cada modo, os cheiros de bug e
todos os simuladores, incluindo `tools/sementes.js` (o labirinto sempre tem solução).

**Pronto quando:** cada ✗ virou pista e cada cheiro listado foi lido no código e marcado como pista
ou como falso alarme (com o motivo numa linha).

## 3. Percorrer o catálogo

Para cada linha das seções do escopo, aplique o "Conferir" dela:
- **L**: leia o código até achar o caminho exato da falha ou a proteção que a impede.
- **S**: rode o simulador; se não existir o teste certo, escreva-o em `tools/` como manda
  `simulacoes.md` (semente fixa, sai com código 1 se a invariante quebrar). Teste de uso único vai
  para o scratchpad.
- **N**: roteiro de `navegador.md`.
- **E**: vai para a lista do ensaio (passo 6), não para os achados.

No escopo completo, divida as seções entre revisores adversariais (subagentes), um por grupo de
seções (ex.: cenas e entrada; Labirinto; Duelo e Torneio; Kite, Mercado e Ringue; áudio, TV e
arquivo da festa). Cada um recebe as linhas do catálogo do seu grupo, este passo e o passo 4, e
devolve achados com reprodução e pistas não confirmadas. Os testes de navegador ficam com você (um
navegador só).

O front conta tanto quanto as regras: todo escopo que toque tela inclui a passada visual
(`navegador.md`, roteiro 15) e a seção 11b do catálogo (sobreposição, texto contra estado, animações,
as duas metades respondendo igual).

Procure também fora do catálogo: o que o jogo faz de diferente de outros jogos é onde mais mora bug
novo (duas metades da tela, cenas reaproveitadas, ajudas por tempo, o agito, o torneio).

**Pronto quando:** toda linha do escopo está marcada como ok, achado, pista em aberto, não se aplica
ou ensaio.

## 4. Confirmar e classificar

Para cada pista, reproduza: a semente e a escalação, os passos no navegador, ou a sequência de
chamadas no código com arquivo e linha. A pesquisa e os revisores erram; o código manda. Sem
reprodução, a pista volta para o histórico como pista em aberto.

Gravidade, pensando na festa:
- **bloqueador**: a festa para (o arquivo não abre, partida sem solução, trava sem saída);
- **crítico**: resultado errado ou injusto, ou só sai recarregando (vitória para o time errado,
  softlock, torneio perdido);
- **maior**: regra errada com contorno no jogo;
- **menor**: tela, texto, som, leitura;
- **trivial**: cosmético.

Melhorias de experiência (ritmo, leitura, justiça, seção 13 do catálogo) vão numa lista à parte,
com o porquê e a fonte da pesquisa.

**Pronto quando:** cada achado tem reprodução e gravidade, e cada melhoria tem o motivo.

## 5. Relatório e correções

Mostre ao usuário uma tabela de achados (gravidade, modo, o que acontece, reprodução, correção
proposta), a lista de melhorias e as pistas em aberto. Corrija os achados bloqueadores, críticos e
maiores numa branch, cada correção com o teste que a pegou rodando de novo e passando. Mudanças de
regra, equilíbrio, textos e visual dependem de gosto: proponha e espere o coordenador aprovar
(`docs/MODOS.md`). Siga o CLAUDE.md para branch, PR e publicação.

O repositório é público e o jogo é surpresa: em relatório, histórico, journal e PR, descreva o bug
pelo mecanismo, sem perguntas, respostas, falas ou surpresas.

**Pronto quando:** o usuário recebeu o relatório e cada achado está corrigido e retestado ou tem a
decisão do usuário registrada.

## 6. Registrar

- `historico.md`: uma entrada nova no topo (data, commit, escopo, achados e o que foi feito, pistas
  em aberto, sementes e escalações de regressão, testes novos em `tools/`).
- `catalogo.md`: toda classe de falha nova que apareceu vira uma linha; linha que se mostrou inútil
  sai.
- `dia-da-festa.md`: o que só o ensaio confere e mudou.
- `JOURNAL.md`: a entrada da leva, como pede o CLAUDE.md.

**Pronto quando:** as quatro atualizações estão feitas.
