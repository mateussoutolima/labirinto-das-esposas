# Pesquisa: bugs técnicos comuns em jogos Phaser 3 / HTML5

Foco: Phaser 3.90 (a versão em `src/phaser.min.js`), scripts clássicos, arquivo único offline (`file://`)
com assets em base64, tela dividida com duas cenas por time, Gamepad API + teclado, celular (iPhone
Safari), música por Phaser e por `<audio>`, vibração de controle, cenas reaproveitadas, regras
determinísticas simuladas no Node.

Formato de cada item: **Padrão** / **Causa** / **Como detectar** (grep ou teste em execução) / **Correção** / Fontes.
Sem fonte marcada = conhecimento de implementação do Phaser/navegador; vale conferir na versão em uso.

Config atual do jogo (de `src/main.js`): `pixelArt: true`, `scale: { mode: FIT, autoCenter: CENTER_BOTH }`,
sem `input.activePointers` e sem `fps`.

---

## A. Ciclo de vida das cenas

### 1. Estado em `this` sobra de uma partida para outra
- **Padrão:** na segunda partida, flags (`gameOver`, `venceu`, `pausado`), contadores, arrays e referências vêm com o valor da partida anterior.
- **Causa:** a cena é "booted" uma vez; o construtor roda uma só vez; `stop`/`start` não recria o objeto da cena. "Your own state variables haven't been reset."
- **Detectar:** grep por campos atribuídos no `constructor` ou só lazily (`this.x = this.x || ...`, `if (!this.algo)`); listar todo `this.<campo> =` usado em `update`/handlers e conferir se `create()` (ou `init()`) o zera. Teste: jogar uma partida até o fim, voltar ao título, jogar de novo e comparar com a primeira (relógio, placar, ajudas, flags de vitória).
- **Correção:** zerar tudo no topo de `create()`/`init()`; preferir um `this.reset()` explícito chamado no início do `create`.
- Fontes: https://github.com/samme/phaser3-faq/wiki/Scenes

### 2. Arrays com objetos destruídos da partida anterior
- **Padrão:** "Cannot read properties of null (reading 'x')" ou objetos fantasmas; `this.sprites` ainda contém sprites destruídos.
- **Causa:** o shutdown destrói os game objects da display list, mas as referências nos seus arrays/mapas continuam.
- **Detectar:** grep `this\.\w+\s*=\s*\[\]` fora do `create`; `push(` em arrays de `this` que nunca são reatribuídos no `create`. Em execução: após voltar ao título, inspecionar `scene.<array>.filter(o => !o.scene)` (objeto destruído tem `scene` undefined).
- **Correção:** reatribuir os arrays no `create`, ou limpá-los no evento `shutdown`.
- Fontes: https://github.com/samme/phaser3-faq/wiki/Scenes

### 3. Listeners duplicados em emissores que sobrevivem à cena
- **Padrão:** handler dispara 2x, 3x, Nx depois de N partidas (som repetido, vitória contada duas vezes, ponto em dobro no torneio).
- **Causa:** `this.events` da cena, `this.game.events`, `this.registry.events`, `this.scale`, `this.sound`, `outraCena.events`, `window`/`document` não são limpos no stop/restart. Só os emissores dos plugins da própria cena (ex.: `this.input`) são esvaziados no shutdown.
- **Detectar:** grep `\.on\(` e `addEventListener\(` dentro de `create()`; para cada um, procurar o `off`/`removeEventListener` correspondente. Atenção especial a `game.events.on`, `registry.events.on`, `scale.on('resize'`, `sound.on(`, `scene.get(...).events.on`, `window.addEventListener('keydown'|'resize'|'gamepadconnected'|'visibilitychange'|'blur')`. Em execução: `game.events.listenerCount('evento')` (EventEmitter3) e `getEventListeners(window)` no console do Chrome, antes e depois de 3 partidas.
- **Correção:** registrar uma vez no construtor/boot, ou `this.events.once('shutdown', () => emissor.off(ev, fn, this))`; nunca passar funções anônimas que depois não dá para remover.
- Fontes: https://phaser.discourse.group/t/phaser-scene-is-creating-duplicate-emit-events-on-each-restart/12054 , https://phaser.discourse.group/t/safely-restarting-a-scene/11557 , https://phaser.discourse.group/t/event-listeners-keep-executing-code-even-on-scene-change/10097 , https://phaser.discourse.group/t/understanding-the-registry/10290

### 4. O próprio handler de `shutdown` empilha
- **Padrão:** `this.events.on('shutdown', ...)` dentro do `create` acumula um handler por partida.
- **Causa:** `this.events` da cena não é limpo no shutdown.
- **Detectar:** grep `events\.on\(['"]shutdown` (deveria ser `once`).
- **Correção:** `this.events.once('shutdown', ...)`.
- Fontes: https://phaser.discourse.group/t/safely-restarting-a-scene/11557

### 5. `delayedCall`/`setTimeout`/tween que mexe numa cena já parada
- **Padrão:** erro ou efeito fantasma segundos depois de sair (ex.: `scene.start('creditos')` disparado pela partida antiga, música trocada depois de voltar ao título).
- **Causa:** o `this.time` e o `this.tweens` da cena são limpos no shutdown (Clock/TweenManager.shutdown), mas `setTimeout`, `setInterval`, `requestAnimationFrame`, Promises (`audio.play().then`), `this.game.time`/timers de outra cena e callbacks de `<audio>` (`onended`) não são. Um `delayedCall` agendado numa cena que fica ativa (ex.: `ui0`) e age sobre outra (`world0`) também sobrevive.
- **Detectar:** grep `setTimeout|setInterval|requestAnimationFrame|\.then\(|onended|addEventListener\('ended'`; em cada callback, ver se checa `this.sys.isActive()` / um token de partida. Grep `scene\.get\(.*\)\.time\.|\.scene\.(start|launch)\(` dentro de callbacks atrasados.
- **Correção:** preferir `this.time.delayedCall` da própria cena; guardar um `this.partidaId` e comparar no callback; limpar `setTimeout` no `shutdown`.
- Fontes: https://phaser.discourse.group/t/help-with-error-after-launch-ing-a-scene-that-has-been-stop-ped/473 , https://newdocs.phaser.io/docs/3.55.0/Phaser.Tweens.TweenManager , https://github.com/phaserjs/phaser/issues/6980

### 6. Destruição dupla no shutdown
- **Padrão:** "Cannot read property 'destroy' of undefined" ao parar a cena.
- **Causa:** um objeto destrói filhos no seu próprio `destroy`, e a display list tenta destruí-los de novo; ou o código destrói no handler de shutdown objetos que o Phaser já vai destruir.
- **Detectar:** grep `on\('destroy'` e `destroy\(\)` dentro de handlers de `shutdown`; testar stop no meio de um tween/luta.
- **Correção:** checar `obj.active`/`obj.scene` antes de destruir; deixar o Phaser destruir o que está na display list.
- Fontes: https://github.com/phaserjs/phaser/issues/5520

### 7. `start`/`launch`/`sleep`/`wake` são adiados para o próximo passo do Scene Manager
- **Padrão:** chamar `launch('ui0')` e logo em seguida `scene.get('ui0').algo` encontra a cena ainda sem `create`; a ordem de `create` entre `world0`/`ui0` varia; `sleep` + `launch` no mesmo tick deixa estado inesperado.
- **Causa:** essas operações entram numa fila processada no próximo update do Scene Manager.
- **Detectar:** grep `scene\.(launch|start|run)\([^)]*\);\s*\n?.*scene\.get\(`; código que lê dados da outra cena logo após lançá-la.
- **Correção:** passar dados por `launch(key, data)` (recebidos em `init(data)`), ou esperar o evento `create` da outra cena (`scene.get(k).events.once('create', ...)`).
- Fontes: https://newdocs.phaser.io/docs/3.70.0/Phaser.Scenes.ScenePlugin , https://newdocs.phaser.io/docs/3.80.0/focus/Phaser.Scenes.ScenePlugin-sleep

### 8. Semântica de start/launch/run/switch confundida
- **Padrão:** cena pausada é reiniciada em vez de retomada (perde-se o estado), ou cena dormindo não acorda.
- **Causa:** `start()` = `stop().launch(alvo)`; `launch()` nunca retoma nem acorda; `switch()` *reinicia* uma cena pausada; só `run()` retoma/acorda. `resume` só é emitido PAUSED→RUNNING e `wake` só SLEEPING→RUNNING; `isActive()` só é true em RUNNING.
- **Detectar:** grep `scene\.(launch|switch)\(` aplicados a cenas que podem estar pausadas (ex.: voltar da cena `pausa`); handlers de `resume`/`wake` que esperam disparar em outros caminhos.
- **Correção:** `resume(key)` explícito para a pausa; `run()` quando o estado for incerto.
- Fontes: https://github.com/samme/phaser3-faq/wiki/Scenes

### 9. Pausa da cena não pausa tudo
- **Padrão:** durante a pausa, música continua, `<audio>` continua, vibração continua, timers de `setTimeout` correm, relógio baseado em `Date.now()` anda.
- **Causa:** `scene.pause()` só para o `update`, o `Clock` e os tweens daquela cena (a renderização continua). O que está fora da cena segue.
- **Detectar:** listar tudo que usa `Date.now()`/`performance.now()`/`setTimeout`; abrir a pausa por 30 s e ver relógio, ajudas e música ao voltar.
- **Correção:** um relógio da partida que desconta o tempo pausado (o projeto já anda `Match.startAt`); conferir todo outro uso de tempo de parede.

### 10. `bringToTop`/visibilidade usados como troca de cena
- **Padrão:** cena "escondida" continua recebendo input e rodando `update`.
- **Causa:** `setVisible(false)`/`sendToBack` não mudam o status da cena.
- **Detectar:** grep `setVisible\(false\)` em `this.scene`/`sys`, `bringToTop|sendToBack`.
- **Correção:** `sleep`/`wake` ou `stop`/`start`.
- Fontes: https://github.com/samme/phaser3-faq/wiki/Scenes

---

## B. Memória e crescimento em sessão longa

### 11. Texturas geradas a cada partida
- **Padrão:** memória sobe a cada partida; console "Texture key already in use"; `generateTexture`/`textures.addCanvas`/`createCanvas` devolvem `null` na segunda vez e a textura antiga fica (ou a nova não aparece).
- **Causa:** o TextureManager é global ao jogo, não à cena. Criar textura com chave nova a cada partida acumula; com chave repetida, falha.
- **Detectar:** grep `generateTexture|textures\.(addCanvas|createCanvas|addBase64|addImage|addRenderTexture)|make\.renderTexture|addDynamicTexture`; em execução: `Object.keys(game.textures.list).length` antes e depois de 5 partidas.
- **Correção:** gerar uma vez no Boot com `if (!this.textures.exists(k))`; se precisar regerar, `this.textures.remove(k)` antes.
- Fontes: https://docs.phaser.io/api-documentation/3.88.2/class/textures-texturemanager , https://docs.phaser.io/phaser/concepts/textures , https://phaser.discourse.group/t/multi-scene-texture-key-already-in-use/14344 , https://phaser.discourse.group/t/how-do-i-update-an-existing-texture-with-new-bitmap-data-or-delete-an-existing-texture/2123

### 12. RenderTexture / DynamicTexture / canvas soltos
- **Padrão:** RenderTexture do labirinto ou da névoa criada a cada partida e nunca destruída; canvases criados com `document.createElement('canvas')` para recortar fotos (`semFundo`) ficam na memória.
- **Causa:** uma RenderTexture cria uma DynamicTexture no TextureManager; destruir o game object não remove necessariamente a textura dinâmica nomeada. Canvases sem referência nem sempre são coletados logo (no Safari isso estoura o limite de memória de canvas).
- **Detectar:** grep `renderTexture|RenderTexture|createElement\('canvas'\)`; em execução no Safari: aviso "Total canvas memory use exceeds the maximum limit".
- **Correção:** criar uma vez e reaproveitar (`rt.clear()`), ou destruir no shutdown; zerar `canvas.width = canvas.height = 0` ao descartar canvas temporários.
- Fontes: https://pqina.nl/blog/total-canvas-memory-use-exceeds-the-maximum-limit/ , https://bugs.webkit.org/show_bug.cgi?id=195325

### 13. Sons do Phaser acumulando no Sound Manager
- **Padrão:** música tocando por cima dela mesma depois de voltar ao título; memória sobe; "sound effects deteriorate".
- **Causa:** o Sound Manager é global; `this.sound.add()` no `create` cria uma instância nova a cada partida e o shutdown da cena não a remove.
- **Detectar:** grep `sound\.add\(` dentro de `create`; em execução: `game.sound.sounds.length` antes e depois de várias partidas.
- **Correção:** criar uma vez (cache por chave) ou `this.sound.play(key)` para efeitos curtos; `sound.removeByKey`/`destroy()` no shutdown.
- Fontes: https://github.com/samme/phaser3-faq/wiki/Sound , https://phaser.discourse.group/t/sound-duplicates-in-one-scene-when-using-scene-restart/8720 , https://phaser.discourse.group/t/audio-background-music-playing-over-itself/3386

### 14. Partículas, tweens infinitos e grupos que crescem
- **Padrão:** emissores de confete/faísca criados a cada vitória/golpe e nunca destruídos; tweens com `repeat: -1` sobre objetos já destruídos; grupos com `runChildUpdate` crescendo.
- **Detectar:** grep `add\.particles|repeat:\s*-1|loop:\s*true` e conferir o dono; em execução: `scene.children.length`, `scene.tweens.getTweens().length`, `scene.sys.updateList.length` ao longo de uma partida longa.
- **Correção:** `explode` ou `emitter.stop()` + `destroy` agendado; pools reaproveitados.
- Fontes: https://phaser.discourse.group/t/phaser3-memory-leak-issue/8423 , https://phaser.discourse.group/t/properly-cleaning-up-resources-when-required/6667

### 15. Teste de vazamento por repetição
- **Como detectar (genérico):** automatizar N ciclos título→partida→vitória→título e registrar a cada ciclo `performance.memory.usedJSHeapSize` (só Chrome), `Object.keys(game.textures.list).length`, `game.sound.sounds.length`, contagem de listeners de `game.events`, `document.querySelectorAll('canvas,audio').length`. Tirar heap snapshot no DevTools no ciclo 2 e no ciclo 10 e comparar "Detached" e "Retained". Crescimento linear = vazamento.

---

## C. Tempo e taxa de quadros

### 16. Movimento por quadro em telas de 120/144 Hz
- **Padrão:** o jogo fica rápido demais num monitor/TV de 120 Hz ou num iPhone ProMotion; lento num notebook a 30 fps.
- **Causa:** o laço do Phaser segue o `requestAnimationFrame`, que acompanha a frequência da tela. Código que soma constantes no `update` (`x += 2`, `contador++`, regras com "60 quadros por segundo" chamadas uma vez por `update`) depende da taxa.
- **Detectar:** grep em `update(` por `+=`/`-=`/`++` sem `delta`; regras com passo fixo (`passo(est, entradas)` a 60 Hz) chamadas uma vez por `update` em vez de um acumulador. Teste: Chrome DevTools > Rendering não força Hz, mas dá para simular com `game.loop` ou num monitor 120 Hz; checar `game.loop.actualFps`.
- **Correção:** acumulador de passo fixo (`acc += delta; while (acc >= 1000/60) { passo(); acc -= 1000/60 }`) ou escalar por `delta`; alternativamente `fps: { limit: 60 }` na config (não garante, mas evita passar de 60).
- Fontes: https://phaser.discourse.group/t/different-game-speed-depending-on-monitor-refresh-rate/7231 , https://phaser.discourse.group/t/smooth-setvelocity-with-multiple-refresh-rates/12410 , https://phaser.discourse.group/t/how-to-limit-fps-with-phaser-3/275 , https://newdocs.phaser.io/docs/3.85.2/Phaser.Core.TimeStep

### 17. iPhone em Modo de Pouca Energia roda a 30 fps
- **Padrão:** no celular, a luta/corrida corre a metade da velocidade (se for por quadro) ou fica travada.
- **Causa:** o Safari limita o rAF a 30 fps em Low Power Mode (e em iframes de outra origem).
- **Detectar:** mesmo grep do item 16; testar no iPhone com Pouca Energia ligada e ler `game.loop.actualFps`.
- **Correção:** passo fixo com acumulador (item 16).

### 18. Pico de delta ao voltar da aba / do sono
- **Padrão:** ao voltar para a aba, o personagem "teleporta", o relógio pula, timers vencem todos de uma vez.
- **Causa:** o rAF para em abas escondidas. O TimeStep do Phaser chama `pause()`/`resume()` no `visibilitychange` e, com `smoothStep` (padrão true), descarta deltas acima de ~200 ms e usa o delta alvo por `panicMax` quadros. Mas código próprio que usa `Date.now()`/`performance.now()` vê o salto inteiro.
- **Detectar:** grep `Date\.now\(\)|performance\.now\(\)` em lógica de jogo; teste: trocar de aba 20 s no meio da partida e voltar.
- **Correção:** usar o tempo da cena (`this.time.now`, `delta`) para lógica; limitar delta (`Math.min(delta, 50)`) em acumuladores.
- Fontes: https://newdocs.phaser.io/docs/3.60.0/Phaser.Core.TimeStep , https://newdocs.phaser.io/docs/3.80.0/focus/Phaser.Core.TimeStep-panicMax , https://github-wiki-see.page/m/samme/phaser3-faq/wiki/The-game-loop , https://phaser.discourse.group/t/disablevisibilitychange/7029

### 19. `Date.now()` x tempo da cena x tempo da partida
- **Padrão:** o relógio da partida continua andando com a cena pausada, ou para quando só uma das cenas do time é pausada; ajudas por tempo disparam logo após a pausa.
- **Causa:** `Date.now()` é de parede; `this.time.now` de cada cena é independente e congela com a cena; `game.loop.time` é global.
- **Detectar:** grep `Date\.now|time\.now|loop\.time` e conferir que um mesmo cálculo não mistura fontes; testar pausa longa.
- **Correção:** uma fonte única de tempo da partida que desconta pausas.

### 20. `setTimeout`/`setInterval` estrangulados em segundo plano
- **Padrão:** com a aba escondida (ou o notebook da TV com tela bloqueada) os timers rodam no máximo 1 vez por segundo, ou 1 por minuto depois de 5 min no Chrome (intensive throttling).
- **Detectar:** grep `setInterval`; não usar para lógica de jogo.
- **Correção:** timers do Phaser (param junto com o jogo).

---

## D. Entrada (teclado, controle, toque)

### 21. Controle só aparece depois de apertar um botão
- **Padrão:** "controle não detectado" na tela de título mesmo plugado; o time acha que está quebrado.
- **Causa:** por privacidade, Chrome, Firefox e Safari só expõem o gamepad depois de uma interação (botão; no Chrome também eixo) com a página visível. Até lá, `navigator.getGamepads()` devolve `null` nas posições.
- **Detectar:** abrir a página com controles plugados sem tocar neles e ver o que a tela mostra.
- **Correção:** texto "aperte um botão no controle"; pesquisar `getGamepads()` todo quadro em vez de depender só de `gamepadconnected`.
- Fontes: https://docs.phaser.io/api-documentation/3.90.0/class/input-gamepad-gamepadplugin , https://web.dev/articles/gamepad.md.txt , https://phaser.discourse.group/t/controller-scene-issue/10686 , https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API

### 22. Objeto Gamepad velho (snapshot)
- **Padrão:** botões "congelados" no Chrome.
- **Causa:** no Chrome os objetos `Gamepad` são retratos; é preciso chamar `navigator.getGamepads()` de novo a cada quadro. Guardar o objeto do evento `gamepadconnected` e ler dele depois não funciona.
- **Detectar:** grep `e\.gamepad` guardado em variável/`this` e lido no `update`.
- **Correção:** guardar só o `index` e reler `navigator.getGamepads()[index]` todo quadro.
- Fontes: https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API

### 23. Índice do controle muda ao reconectar (times trocam)
- **Padrão:** o controle do Time A acaba de desconectar (pilha, Bluetooth) e ao voltar vira o Time B, ou fica sem time.
- **Causa:** o navegador reaproveita a menor posição livre; dois controles iguais têm o mesmo `id`; a ordem inicial depende de quem apertou primeiro.
- **Detectar:** grep a associação time↔controle (`getGamepads()[0]`, `pad1`, `index === 0`); teste: desligar e religar o controle do time A no meio da partida.
- **Correção:** associar por "quem apertou" na tela de controles e guardar o índice; tratar `gamepaddisconnected` (pausar? avisar?) e reassociar.
- Fontes: https://bugzilla.mozilla.org/show_bug.cgi?id=1529850

### 24. Mapeamento diferente entre controles, navegadores e sistemas
- **Padrão:** A e B trocados (Nintendo), cruzetas que não respondem, gatilho "sempre apertado", Start em outro número.
- **Causa:** só com `mapping === 'standard'` os índices seguem o layout padrão (0=baixo, 1=direita, 12–15=cruzeta, 9=Start). Controles genéricos e o Switch Pro (sobretudo via Bluetooth ou no Firefox/macOS) vêm com `mapping: ''` e índices próprios: cruzeta como um eixo "hat" único (valores em degraus, repouso ~3.28), gatilhos como eixos que repousam em -1 (lido como apertado se o código testa `> 0.5` em módulo), PS3/PS4 com números diferentes por SO.
- **Detectar:** grep índices fixos de botão/eixo; conferir se o código lê `gamepad.mapping`. Teste: página de teste dos controles com cada controle da festa, em cada navegador.
- **Correção:** calibração por controle (o projeto tem `CONFIG.controle` e a cena `controles`); aceitar cruzeta por botões 12–15 **e** por eixos; tratar eixo de repouso -1.
- Fontes: https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API , https://caniuse.com/mdn-api_gamepad_mapping , https://bugzilla.mozilla.org/show_bug.cgi?id=1027207 , https://bugzilla.mozilla.org/show_bug.cgi?id=1704419 , https://bugzilla.mozilla.org/show_bug.cgi?id=2082306 , https://bugzilla.mozilla.org/show_bug.cgi?id=1707400 , https://w3c.github.io/gamepad/#remapping

### 25. Zona morta e drift do analógico
- **Padrão:** personagem anda sozinho; menu desce sozinho; "duplo toque" no menu porque o eixo oscila em volta do limiar.
- **Causa:** analógicos gastos repousam em 0.1–0.2.
- **Detectar:** grep `axes\[` e ver se há zona morta (~0.25) e histerese (aperta em 0.5, solta em 0.3).
- **Correção:** zona morta + histerese; borda (só dispara na transição) para navegação de menu.

### 26. Leitura de "acabou de apertar" perdida ou dobrada
- **Padrão:** aperto curto do botão não é registrado (some entre dois quadros) ou registra duas ações (o mesmo aperto confirma uma tela e já pula a próxima).
- **Causa:** gamepad é por polling: um aperto mais curto que um quadro pode ser perdido; e a transição de cena no mesmo quadro deixa a cena nova ver o botão ainda apertado e tratá-lo como novo.
- **Detectar:** em toda cena nova, conferir se a entrada ignora botões já apertados ao entrar (exigir soltar primeiro); testar Enter/A segurado ao trocar de tela. (O próprio CLAUDE.md já registra que a automação precisa segurar ~200 ms.)
- **Correção:** "armar" a entrada só depois de ver o botão solto; consumir o evento ao trocar de cena.
- Fontes: https://phaser.discourse.group/t/justdown-event-when-switching-scene/2952

### 27. Tecla presa ao perder o foco
- **Padrão:** a noiva continua andando sozinha depois de Alt-Tab, clique fora da janela, notificação do sistema, ou abrir o menu do navegador.
- **Causa:** o `keyup` acontece fora da página e nunca chega. O KeyboardPlugin do Phaser reseta as teclas no `blur` do jogo e na pausa/sono da cena, mas um mapa de teclas próprio (`window.addEventListener('keydown')` com `pressed[code] = true`) não.
- **Detectar:** grep `addEventListener\('key(down|up)'` com estado próprio; ver se há `window.addEventListener('blur', limpar)` e `visibilitychange`. Teste: segurar seta, Alt-Tab, soltar, voltar.
- **Correção:** zerar o estado no `blur`/`visibilitychange`/`pagehide`; usar `resetKeys()` nos eventos `pause`/`sleep` da cena.
- Fontes: https://phaser.discourse.group/t/inactive-controls-memory/11639 , https://app.unpkg.com/phaser@4.2.1/files/src/input/keyboard/KeyboardPlugin.js , https://forum.gdevelop.io/t/issue-with-character-movement-when-losing-window-focus-key-sticking/66941/2

### 28. macOS: teclas presas com Cmd
- **Padrão:** no Mac, com Cmd apertado, as outras teclas não mandam `keyup`; ficam "presas".
- **Detectar:** teste manual: segurar Cmd + seta, soltar a seta, soltar Cmd.
- **Correção:** ao ver `keyup` de Meta, zerar todas as teclas.

### 29. Repetição automática do teclado
- **Padrão:** segurar Enter/A avança vários diálogos ou escolhe várias opções; segurar seta pula itens do menu rápido demais.
- **Causa:** `keydown` repete enquanto a tecla está segurada (`event.repeat === true`).
- **Detectar:** grep `keydown` sem `e.repeat`; `keyboard.on('keydown-...')` usado como "apertou agora".
- **Correção:** ignorar `e.repeat`; usar `Phaser.Input.Keyboard.JustDown`.
- Fontes: https://www.html5gamedevs.com/topic/39389-key-press-event-non-repeat-keydown-event/

### 30. Dois times no mesmo teclado: rollover/ghosting
- **Padrão:** quando os dois times apertam ao mesmo tempo, algumas teclas não registram.
- **Causa:** limite de hardware da matriz de teclados baratos (2–3 teclas simultâneas em certas combinações); não tem correção em software.
- **Detectar:** teste com https://www.microsoft.com/applied-sciences/projects/anti-ghosting-demo-keyboard ou página de teste de teclas, apertando os controles dos dois times ao mesmo tempo.
- **Correção:** escolher teclas de grupos distantes (WASD + setas é o clássico), evitar depender de 3+ teclas simultâneas por time; preferir controles.

### 31. Captura global de teclas e `preventDefault`
- **Padrão:** campo de texto (editor, roteiro) não aceita espaço/setas; ou, ao contrário, espaço/setas rolam a página.
- **Causa:** capturas do Phaser são globais ao jogo inteiro e fazem `preventDefault` em todo keydown daquela tecla.
- **Detectar:** grep `addCapture|createCursorKeys|addKeys` em páginas que têm `<input>`; teste digitando.
- **Correção:** `this.input.keyboard.disableGlobalCapture()` enquanto um campo DOM tem foco.
- Fontes: https://newdocs.phaser.io/docs/3.85.2/Phaser.Input.Keyboard.KeyboardManager , https://phaser.discourse.group/t/ctrl-arrows-is-interpreted-by-the-browser/2408

### 32. Esc em tela cheia não chega ao jogo
- **Padrão:** Esc é a tecla de pausa, mas em tela cheia o navegador usa Esc para sair da tela cheia e a página pode não receber o `keydown` (ou recebe e também sai da tela cheia).
- **Detectar:** teste em tela cheia (F11 e `requestFullscreen`), apertar Esc.
- **Correção:** ter outra tecla de pausa (P, Start) e não depender de Esc com tela cheia; Keyboard Lock API (`navigator.keyboard.lock(['Escape'])`) só no Chrome e só em tela cheia via API.

### 33. Multi-toque no celular
- **Padrão:** segurar a cruzeta e apertar A ao mesmo tempo não funciona; o segundo dedo é ignorado.
- **Causa:** o Phaser só cria 1 ponteiro de toque por padrão (mais o mouse). Botões feitos como objetos do Phaser precisam de `input: { activePointers: 3 }` ou `this.input.addPointer(2)`. Botões em DOM precisam tratar cada `touch` por `identifier` / `pointerId`.
- **Detectar:** a config atual não define `activePointers`; ver como `src/touch.js` implementa os botões (DOM ou Phaser). Teste no iPhone: cruzeta + A + B juntos.
- **Correção:** `activePointers` na config ou Pointer Events por `pointerId`.

### 34. Botão de toque preso
- **Padrão:** dedo desliza para fora do botão e a direção fica apertada para sempre; ou uma chamada/notificação interrompe o toque.
- **Causa:** só se trata `touchend`/`pointerup` no próprio botão; `pointerup` fora, `pointercancel`/`touchcancel` e `lostpointercapture` não são tratados. No Phaser, `pointerup` sobre o objeto não dispara se o dedo saiu; é preciso `pointerupoutside`/`pointerout`.
- **Detectar:** grep em `src/touch.js` por `touchcancel|pointercancel|pointerupoutside|pointerout|lostpointercapture|setPointerCapture`; teste: segurar e arrastar para fora; segurar e mandar o app para segundo plano.
- **Correção:** tratar todos esses eventos; zerar todos os botões no `visibilitychange`/`blur`.

### 35. Zoom de duplo toque, seleção e menu de toque longo no iOS
- **Padrão:** tocar duas vezes rápido no A dá zoom na página; toque longo abre a lupa/seleção/"Copiar"; a página rola ou faz "puxar para atualizar".
- **Causa:** comportamento padrão do Safari; desde o iOS 10 o `user-scalable=no` é ignorado.
- **Detectar:** grep no HTML do celular por `touch-action`, `user-select`, `-webkit-touch-callout`, `overscroll-behavior`; teste: duplo toque rápido em cada botão.
- **Correção:** `touch-action: none` (ou `manipulation`) no canvas, nos botões e nos ancestrais; `-webkit-user-select: none; -webkit-touch-callout: none;`; `overscroll-behavior: none`; `preventDefault` no `touchstart` dos botões (listener com `passive: false`). Atenção: há relato de `touch-action: none` não bastar em elementos `position: absolute`.
- Fontes: https://webkit.org/blog/5610/more-responsive-tapping-on-iOS/ , https://bugs.webkit.org/show_bug.cgi?id=218015 , https://webkit.org/?p=7367 , https://bugnet.io/blog/fix-html5-game-iframe-double-tap-zoom-on-ios , https://abratabia.com/mobile-web-games/ios-safari-gotchas.php

---

## E. Áudio

### 36. Política de autoplay
- **Padrão:** sem som na primeira tela; console "The AudioContext was not allowed to start" ou `NotAllowedError` de `audio.play()`.
- **Causa:** o navegador só libera áudio depois de um gesto (clique, toque, tecla). **Botão de gamepad não conta como gesto de ativação** na maioria dos navegadores; quem só usa controle pode ficar sem som.
- **Detectar:** grep `\.play\(\)` sem `.catch`; abrir a página e usar só o controle; ver `game.sound.locked` e `game.sound.context.state`.
- **Correção:** destravar no primeiro `pointerdown`/`keydown`/`touchend`; tela inicial pedindo um toque/tecla; tratar a Promise de `play()`.
- Fontes: https://developer.chrome.com/blog/autoplay , https://developer.mozilla.org/en-US/docs/Web/Media/Autoplay_guide

### 37. iOS: a chave de silêncio cala Web Audio, mas não `<audio>`
- **Padrão:** no iPhone, a música por `<audio>` toca e os efeitos do Phaser (Web Audio) não, ou vice-versa, conforme a chave lateral.
- **Causa:** o iOS trata Web Audio como som "ambiente" (obedece à chave) e `<audio>`/`<video>` como reprodução (ignora a chave).
- **Detectar:** teste no iPhone com a chave em silêncio.
- **Correção:** `if (navigator.audioSession) navigator.audioSession.type = 'playback'` (iOS 17+) após o gesto; ou o truque de tocar um `<audio>` silencioso em laço junto com o Web Audio (bibliotecas `unmute`). Não usar `'transient'`.
- Fontes: https://bugs.webkit.org/show_bug.cgi?id=237322 , https://bugs.webkit.org/show_bug.cgi?id=261554 , https://github.com/swevans/unmute , https://www.github.com/feross/unmute-ios-audio , https://bugs.webkit.org/show_bug.cgi?id=252746

### 38. AudioContext suspenso/interrompido depois de segundo plano ou bloqueio
- **Padrão:** depois de bloquear a tela, atender ligação ou trocar de app no iPhone, o jogo volta mudo. Às vezes `state` diz `"running"` e mesmo assim não sai som; às vezes `resume()` nunca resolve.
- **Causa:** bugs do WebKit; existe também o estado `"interrupted"`.
- **Detectar:** teste no iPhone: começar partida, bloquear 10 s, voltar. Logar `game.sound.context.state` no `visibilitychange`.
- **Correção:** no `visibilitychange` (visível) e no próximo gesto, chamar `context.resume()`; se continuar mudo, recriar/retocar as faixas no próximo toque. Não dá para garantir; documentar "se ficar mudo, toque na tela".
- Fontes: https://bugs.webkit.org/show_bug.cgi?id=263627 , https://bugs.webkit.org/show_bug.cgi?id=281566 , https://bugs.webkit.org/show_bug.cgi?id=283419 , https://www2.webkit.org/show_bug.cgi?id=217606 , https://bugs.webkit.org/show_bug.cgi?id=291892 , https://forum.playcanvas.com/t/ios-audio-context-suspended-on-visibility-change/20524 , https://phaser.discourse.group/t/phaser-3-how-am-i-doing-audiocontext-stuff-wrong/778

### 39. Phaser pausa o som no blur; `<audio>` não
- **Padrão:** clicar fora da janela (ou abrir o controle de volume da TV no notebook) pausa a música do labirinto, mas a música da festa/créditos por `<audio>` continua; as duas ficam fora de sincronia ou tocam juntas ao voltar.
- **Causa:** `game.sound.pauseOnBlur` é `true` por padrão; `<audio>` não tem essa regra.
- **Detectar:** grep `pauseOnBlur`; teste: tocar a música da festa e clicar fora.
- **Correção:** decidir uma política e aplicá-la às duas (ex.: `pauseOnBlur = false` na TV, ou pausar o `<audio>` no `blur` também).

### 40. Duas fontes de música tocando ao mesmo tempo
- **Padrão:** trocar de tela rápido deixa a faixa do labirinto e a de créditos juntas; a mesma faixa começa duas vezes.
- **Causa:** troca de faixa disparada por dois caminhos (ex.: placar e créditos) sem checar a faixa atual; `play()` assíncrono do `<audio>` resolvendo depois de um `pause()`.
- **Detectar:** grep todos os `play(`/`stop(`/`pause(` de música; procurar uma variável "faixa atual" única. Teste: pular telas o mais rápido possível com os dois times.
- **Correção:** um dono único da música com estado (o projeto tem `Music` e `Songs`; conferir que um para o outro).

### 41. Formato de áudio
- **Padrão:** som não toca no Safari mais antigo.
- **Causa:** OGG Vorbis só chegou ao Safari recentemente; MP3/M4A são os seguros.
- **Detectar:** `ls assets/*.ogg`; ver se o load do Phaser oferece mais de um formato.
- **Correção:** MP3 (ou M4A) como base; ou array de URLs no `load.audio`.

---

## F. Renderização

### 42. Pixel art borrado ou com pixels de tamanhos diferentes
- **Padrão:** sprites borrados, linhas finas somem, pixels ora com 2, ora com 3 de largura.
- **Causa:** `Scale.FIT` escala o canvas para caber na tela com fator não inteiro; o CSS faz a escala final. `pixelArt: true` cuida do filtro das texturas e liga `roundPixels`, mas não do fator. Com `devicePixelRatio` não inteiro (notebooks com 125%/150%, TVs) os pixels CSS não batem com os físicos.
- **Detectar:** conferir `image-rendering: pixelated` no canvas; medir `canvas.getBoundingClientRect().width / game.config.width * devicePixelRatio` (não inteiro = pixels irregulares). Testar na TV real e em zoom 125% do navegador.
- **Correção:** `image-rendering: pixelated` (e `crisp-edges` como reserva); escala inteira quando possível (modo NONE + `setZoom` inteiro calculado no resize), aceitando bordas.
- Fontes: https://developer.mozilla.org/en-US/docs/Games/Techniques/Crisp_pixel_art_look , https://newdocs.phaser.io/docs/3.80.0/focus/Phaser.Cameras.Scene2D.Camera-roundPixels , https://phaser.discourse.group/t/mobile-responsive/12284 , https://github.com/samme/phaser3-faq/wiki/Cameras

### 43. Linhas entre tiles e tremedeira com zoom/câmera fracionária
- **Padrão:** linhas pretas ou da cor de fundo entre tiles do labirinto; sprites tremendo quando a câmera segue com `lerp`.
- **Causa:** posições e zoom não inteiros; amostragem na borda da textura (texture bleeding). Corrigido em parte no 3.86.
- **Detectar:** grep `setZoom\(` com valor não inteiro (o Mercado usa zoom 3, ok), `startFollow(..., lerp<1)`; observar parede/tiles com a câmera em movimento.
- **Correção:** zoom inteiro, `roundPixels` na câmera, extrude de 1 px nos tilesets, `startFollow(obj, true)` com arredondamento.
- Fontes: https://unpkg.com/phaser@4.2.1/changelog/v3/3.86/CHANGELOG-v3.86.md , https://phaser.discourse.group/t/tilesprites-still-smooth-with-pixelart-true/4212

### 44. Texto borrado e fonte errada
- **Padrão:** `this.add.text` borrado na TV; texto aparece primeiro com fonte padrão e as medidas da caixa de diálogo ficam erradas; quebra de linha estoura a caixa.
- **Causa:** Text é um canvas próprio rasterizado no tamanho lógico e depois escalado; a webfont pode não ter carregado quando o texto é criado (medidas calculadas com a fonte reserva).
- **Detectar:** grep `add\.text\(` e `fontFamily`; ver se há `document.fonts.load(...)` antes do jogo; testar abrindo a página pela primeira vez sem cache.
- **Correção:** BitmapText para pixel art; ou `resolution` no estilo do texto; esperar `document.fonts.ready`/`load` antes de criar cenas com texto.

### 45. Tela dividida: objeto novo aparece nas duas câmeras
- **Padrão:** um aviso/efeito do Time A aparece também na metade do Time B (o "o que é só de um time fica escondido com `camera.ignore`" falha para objetos criados depois).
- **Causa:** câmeras renderizam tudo que veem; `ignore()` vale para os objetos passados naquele momento. Objetos criados depois (partículas, textos de dano, tweens que criam objetos) precisam de `ignore` também. Câmeras acima da 31ª têm ID 0 e não servem para exclusão.
- **Detectar:** grep `this\.add\.` em código que roda durante a corrida/loja (não só no `create`) e conferir o `camera.ignore` correspondente; teste visual: provocar cada efeito de um time e olhar a metade do outro.
- **Correção:** um helper `soDoTime(obj, t)` que faz o `ignore` na outra câmera, usado em todo objeto de um time; ou um Layer/Container por time ignorado de uma vez.
- Fontes: https://docs.phaser.io/api-documentation/class/cameras-scene2d-cameramanager , https://docs.phaser.io/phaser/concepts/cameras , https://phaser.io/examples-show/753

### 46. Perda de contexto WebGL
- **Padrão:** tela preta ou texturas em branco depois de suspender o notebook, trocar de app no iPad/iPhone, ou com muitas abas WebGL; o jogo não volta.
- **Causa:** a GPU descarta o contexto. Desde o 3.80 o Phaser recria recursos, mas RenderTextures/DynamicTextures desenhadas uma vez ficam vazias; texturas criadas a partir de canvas próprios também.
- **Detectar:** no console: `game.renderer.gl.getExtension('WEBGL_lose_context').loseContext()` e depois `.restoreContext()`; ver o que some.
- **Correção:** ouvir `Phaser.Renderer.Events.RESTORE_WEBGL` e redesenhar o que é desenhado uma vez; ou `type: Phaser.CANVAS` se o desempenho permitir.
- Fontes: https://unpkg.com/phaser@4.2.1/changelog/v3/3.80/WebGLContextRestore.md , https://newdocs.phaser.io/docs/3.85.2/Phaser.Renderer.Events.RESTORE_WEBGL , https://developer.apple.com/forums/thread/737042 , https://phaser.discourse.group/t/phaser-and-webgl-context-restoration-handling/11028

### 47. Tamanho máximo de textura / canvas no celular
- **Padrão:** textura grande (atlas, RenderTexture do labirinto inteiro, fundo) aparece preta ou não aparece no iPhone/aparelhos fracos.
- **Causa:** `MAX_TEXTURE_SIZE` pode ser 4096; canvas no iOS limitado a ~16,7 milhões de pixels e a um total de memória de canvas (224–384 MB conforme a versão).
- **Detectar:** `game.renderer.getMaxTextureSize()` no celular; listar as maiores imagens em `assets/` e as RenderTextures pelo tamanho do labirinto máximo.
- **Correção:** manter texturas até 2048–4096; dividir RenderTextures grandes.
- Fontes: https://pqina.nl/blog/canvas-area-exceeds-the-maximum-limit/ , https://pqina.nl/blog/total-canvas-memory-use-exceeds-the-maximum-limit/ , https://developer.apple.com/forums/thread/112218

---

## G. Celular e layout

### 48. `100vh` no iOS e barra de endereço
- **Padrão:** o canvas ou os botões de baixo ficam escondidos sob a barra do Safari; a página rola um pouco.
- **Causa:** no iOS, `100vh` corresponde à altura com a barra recolhida.
- **Detectar:** grep `100vh|height:\s*100%` no HTML do celular.
- **Correção:** `height: 100dvh` com `100vh` antes como reserva; ou `window.innerHeight` no resize; `this.scale.refresh()` após mudanças.
- Fontes: https://blog.openreplay.com/5-mobile-web-papercuts-fixes/

### 49. Entalhe e área segura
- **Padrão:** botões sob o entalhe, a ilha ou a barra de gestos (no deitado, a cruzeta some atrás do entalhe).
- **Detectar:** grep `viewport-fit=cover` e `env\(safe-area-inset`.
- **Correção:** `viewport-fit=cover` na meta viewport + `padding: env(safe-area-inset-*)` nos botões. Há relatos de valores inconsistentes em apps de tela inicial (standalone) em betas recentes.
- Fontes: https://blog.openreplay.com/5-mobile-web-papercuts-fixes/ , https://bugs.webkit.org/show_bug.cgi?id=313800

### 50. Rotação e redimensionamento
- **Padrão:** ao girar o celular, o jogo não se ajusta, fica cortado ou com a escala errada; botões desalinhados até recarregar.
- **Causa:** o iPhone não deixa travar a orientação na web (Screen Orientation `lock()` não existe no Safari do iPhone) e não tem Fullscreen API para elementos no iPhone (só no iPad); medidas lidas no `orientationchange` vêm antes do novo layout.
- **Detectar:** grep `orientation|resize`; teste: girar no meio da partida e no meio de um diálogo.
- **Correção:** tratar `resize` (com atraso de um quadro), mostrar aviso "gire o celular" no modo errado; não depender de `requestFullscreen` no iPhone.

### 51. `navigator.vibrate` não existe no iPhone
- **Padrão:** a vibração no celular não funciona no iPhone (funciona no Android).
- **Detectar:** grep `navigator\.vibrate`; deve estar protegido por `if ('vibrate' in navigator)`.
- **Correção:** só como enfeite; nunca condição para o jogo.

### 52. Página muito grande com tudo em base64
- **Padrão:** o arquivo da festa demora para abrir, o Safari do iPhone recarrega a página ("Uma página da web foi recarregada porque ocorreu um problema") ou trava ao carregar.
- **Causa:** a string base64 (~1,33x o arquivo) vive no JS, mais o blob decodificado, mais a imagem decodificada na GPU/memória, mais o áudio decodificado em PCM (um minuto de música estéreo 44,1 kHz ≈ 10 MB em Float32). Decodificar muitas imagens em paralelo no iOS já foi causa de queda.
- **Detectar:** `ls -l dist/`; somar o tamanho de `assets/`; abrir o arquivo no iPhone real e observar; Web Inspector > Timelines > Memory.
- **Correção:** comprimir imagens e áudio (MP3 mono para efeitos), não embutir o que o celular não usa, liberar referências às strings base64 depois do load (`delete window.ASSET_DATA[k]` se ninguém mais precisar), carregar áudio grande por `<audio>` em vez de decodificar.
- Fontes: https://bugs.webkit.org/show_bug.cgi?id=195325 , https://bugs.webkit.org/show_bug.cgi?id=172533 , https://forum.playcanvas.com/t/when-will-browsers-kill-the-page-of-playcanvas-application/4477

### 53. Tela da TV/notebook apaga durante a partida
- **Padrão:** a tela escurece ou o notebook entra em repouso em fases sem toque no teclado (só controle), ou no celular parado lendo diálogo.
- **Causa:** entrada de gamepad nem sempre conta como atividade para o sistema.
- **Detectar:** grep `wakeLock`.
- **Correção:** `navigator.wakeLock.request('screen')` após gesto (requer contexto seguro; readquirir no `visibilitychange`); ou ajustar a energia do notebook da festa.
- Fontes: https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API

---

## H. Vibração do controle

### 54. `vibrationActuator` só no Chromium (e varia)
- **Padrão:** vibração funciona no Chrome/Edge e não no Firefox nem no Safari do iPhone; em alguns casos `playEffect` lança erro ou a Promise rejeita.
- **Causa:** API fora do Baseline; Firefox sem suporte; Safari iOS sem suporte; Safari desktop com suporte parcial. Um efeito novo interrompe o anterior (Promise resolve com `"preempted"`); o Chrome limita a duração (~5 s).
- **Detectar:** grep `vibrationActuator|hapticActuators|playEffect` e conferir guarda `if (pad.vibrationActuator)` e `.catch()`; padrões longos em sequência (radar do coração) que se interrompem.
- **Correção:** guarda + `catch`; um efeito por vez por controle; padrões curtos.
- Fontes: https://developer.mozilla.org/docs/Web/API/Gamepad/vibrationActuator , https://developer.mozilla.org/en-US/docs/Web/API/GamepadHapticActuator/playEffect , https://caniuse.com/mdn-api_gamepad_vibrationactuator

---

## I. `file://` e arquivo único offline

### 55. XHR/fetch bloqueados em `file://`
- **Padrão:** funciona servido por `http://`, quebra aberto com dois cliques: assets não carregam, "Cross origin requests are only supported for protocol schemes: http, data, ...".
- **Causa:** Chrome bloqueia `fetch`/XHR para `file://`; Firefox trata cada arquivo como origem própria. O loader do Phaser usa XHR para áudio, JSON, atlas e texto; imagens por `<img>` funcionam, mas tingem o canvas (item 56). `data:` URIs passam (o loader do Phaser tem caminho próprio para base64).
- **Detectar:** grep `fetch\(|XMLHttpRequest|load\.(json|audio|atlas|text|xml)\(` com caminho `assets/` em vez de `window.ASSET(...)`; grep strings `'assets/` e `"fotos/` fora do build. Teste: `python3 tools/build.py` e abrir `dist/*.html` por `file://` com o DevTools aberto (aba Network e Console).
- **Correção:** tudo por `window.ASSET`/`window.PHOTO` (já é a regra do projeto); conferir que nada escapa.
- Fontes: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS/Errors/CORSRequestNotHttp

### 56. Canvas "tingido" por imagem de `file://`
- **Padrão:** `getImageData`/`toDataURL` lança `SecurityError` (ex.: recorte do fundo da foto do marido), ou a textura WebGL não sobe.
- **Causa:** imagens carregadas de `file://` são de outra origem no Chrome; `data:` não tinge.
- **Detectar:** grep `getImageData|toDataURL|readPixels` e conferir que a fonte é sempre `data:`; teste no arquivo da festa por `file://`.
- **Correção:** só usar `data:` URIs para imagens processadas no canvas.

### 57. `localStorage` em `file://`
- **Padrão:** escalação/placar salvo não volta ao reabrir; ou vem dados de outro HTML aberto da mesma pasta; ou exceção no Safari privado.
- **Causa:** a especificação não define o comportamento em `file:`. Chrome compartilha entre arquivos locais; Firefox 92+ separa por arquivo; Safari pode negar ou lançar exceção; navegação privada lança `QuotaExceededError` ou apaga ao fechar.
- **Detectar:** grep `localStorage|sessionStorage|indexedDB`; conferir `try/catch` e chaves com prefixo do jogo.
- **Correção:** envolver em `try/catch`, prefixar chaves, nunca depender do que foi salvo (ter padrão).
- Fontes: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage , https://bugzilla.mozilla.org/show_bug.cgi?id=1730419 , https://html.spec.whatwg.org/dev/webstorage.html , https://groups.google.com/a/chromium.org/g/blink-dev/c/--KjSROtcMQ

### 58. Recursos que exigem contexto seguro ou servidor
- **Padrão:** algo funciona no GitHub Pages (HTTPS) e não em `file://`, ou o contrário.
- **Causa:** Service Worker, ES modules, Web Workers por arquivo, AudioWorklet por arquivo não funcionam em `file://`. Gamepad API, Wake Lock e outras exigem contexto seguro: `https://` e `http://localhost` são seguros; `file://` é tratado como "potencialmente confiável" no Chrome, mas convém testar cada um. `http://192.168.x.x` (servir pela rede local para o celular) **não** é seguro: gamepad e wake lock podem sumir.
- **Detectar:** `window.isSecureContext` em cada modo de abrir (arquivo, localhost, IP da rede, Pages).
- **Correção:** testar os quatro modos; para o celular, usar o Pages ou o arquivo.
- Fontes: https://docs.phaser.io/api-documentation/3.90.0/class/input-gamepad-gamepadplugin , https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts

### 59. Ordem de scripts e globais sem módulos
- **Padrão:** "X is not defined" só no `dist/` ou só no `index-solo.html`; um arquivo novo funciona num HTML e não no outro.
- **Causa:** scripts clássicos dependem da ordem do bloco `BUILD:SCRIPTS`; o build embute na ordem do HTML; um global usado no topo do arquivo (não dentro de função) exige que o outro já tenha carregado.
- **Detectar:** comparar os blocos `BUILD:SCRIPTS` dos dois HTML (`diff`); grep usos de `window.X`/`X.` no nível do topo das IIFEs; abrir os dois `dist/` com o console aberto.
- **Correção:** mesma lista nos dois HTML; acessos a outros módulos só dentro de funções chamadas depois do load.

---

## Roteiro rápido de verificação (para a skill)

1. `grep -nE "\.on\(|addEventListener\(" src/*.js` e casar cada um com `off`/`removeEventListener`/`once('shutdown')` (itens 3, 4).
2. `grep -nE "setTimeout|setInterval|Date\.now|performance\.now" src/*.js` (itens 5, 9, 18–20).
3. `grep -nE "generateTexture|addCanvas|createCanvas|renderTexture|sound\.add\(|add\.particles" src/*.js` (itens 11–14).
4. `grep -nE "\+=|\+\+" ` dentro de `update(` sem `delta`, e regras de 60 Hz chamadas por quadro (itens 16, 17).
5. `grep -nE "getGamepads|axes\[|buttons\[|vibrationActuator|playEffect" src/input.js` (itens 21–25, 54).
6. `grep -nE "keydown|keyup|repeat|blur|visibilitychange" src/*.js` (itens 27–29).
7. `grep -nE "touch|pointer(up|cancel|out)|touch-action|safe-area|100vh|dvh" src/touch.js index-solo.html` (itens 33–35, 48, 49).
8. `grep -nE "\.play\(|pauseOnBlur|audioSession|resume\(" src/*.js` (itens 36–40).
9. `grep -nE "'assets/|\"assets/|fetch\(|XMLHttpRequest|getImageData|localStorage" src/*.js` (itens 55–57).
10. Teste de repetição: 5 ciclos título→partida→vitória→título, registrando texturas, sons, listeners e heap (item 15).
11. Testes manuais curtos: Alt-Tab segurando seta; trocar de aba 20 s; desligar/religar controle; pausa longa; tela cheia + Esc; abrir `dist/` por `file://`; iPhone com chave de silêncio, bloqueio de tela e Pouca Energia; duplo toque nos botões; girar o celular.
