// Teste-macaco do Caça ao Marido, para rodar DENTRO do navegador com o jogo aberto (usado pela skill
// bug-hunt). Não é um script do node: injete o arquivo inteiro na página (por automação, com
// javascript_tool, ou colando no console) e depois chame:
//
//   await Macaco.rodar({ segundos: 90 })          aperta teclas ao acaso pelos dois times
//     (por automação, que desiste de um comando em ~45 s: Macaco.rodar(...).then((r) => (window.__res = r))
//      e leia window.__res depois)
//   await Macaco.rodar({ segundos: 60, times: [0], sair: false })   só o Time A, sem Esc/B
//   Macaco.amostra()                              fotografia do que pode vazar (texturas, sons...)
//   Macaco.comparar(a, b)                         o que cresceu entre duas amostras
//
// As teclas são as do src/input.js (W A S D + F/G/E e setas + K/L/O; 1 e 2 são Start). Cada aperto
// fica segurado de 60 a 400 ms, porque a entrada é lida a cada quadro. O relatório traz: erros de
// JavaScript e promessas rejeitadas, as cenas por onde passou, o maior tempo sem trocar de cena nem
// mexer no Match (possível trava), o fps mais baixo e o que cresceu entre o começo e o fim.
// Antes de rodar, dê um clique DE VERDADE na página: tecla sintética não libera o som, e com o áudio
// bloqueado os sons ficam "tocando" para sempre e se acumulam (o relatório mostra `audio`).
// Compare amostras tiradas na mesma tela (título com título): cenas diferentes têm objetos diferentes.
(function () {
  const TECLAS = [
    { mover: ['KeyW', 'KeyA', 'KeyS', 'KeyD'], a: ['KeyF'], b: ['KeyG'], extra: ['KeyE'], start: ['Digit1'] },
    { mover: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], a: ['KeyK'], b: ['KeyL'], extra: ['KeyO'], start: ['Digit2'] },
  ];
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const tecla = (code, tipo) => window.dispatchEvent(new KeyboardEvent(tipo, { code, key: code, bubbles: true }));

  function amostra() {
    const g = window.game;
    if (!g) return null;
    const cenas = g.scene.getScenes(true);
    const ev = g.events;
    return {
      t: Math.round(performance.now()),
      cenas: cenas.map((s) => s.scene.key),
      objetos: Object.fromEntries(cenas.map((s) => [s.scene.key, s.children ? s.children.length : 0])),
      tweens: cenas.reduce((a, s) => a + (s.tweens ? s.tweens.getTweens().length : 0), 0),
      timers: cenas.reduce((a, s) => a + (s.time && s.time._active ? s.time._active.length : 0), 0),
      texturas: Object.keys(g.textures.list).length,
      sons: g.sound.sounds ? g.sound.sounds.length : 0,
      sonsTocando: g.sound.sounds ? g.sound.sounds.filter((s) => s.isPlaying).length : 0,
      ouvintesDoJogo: ev.eventNames().reduce((a, n) => a + ev.listenerCount(n), 0),
      ouvintesShutdown: cenas.reduce((a, s) => a + s.events.listenerCount('shutdown'), 0),
      audio: g.sound.context ? g.sound.context.state + (g.sound.locked ? ' (bloqueado)' : '') : 'sem WebAudio',
      fps: Math.round(g.loop.actualFps),
      heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
      match: window.Match ? JSON.stringify({ w: Match.winner, c: Match.teams.map((t) => t.captured.length), b: Match.teams.map((t) => t.inBattle) }) : null,
    };
  }

  function comparar(a, b) {
    const out = {};
    for (const k of ['texturas', 'sons', 'sonsTocando', 'ouvintesDoJogo', 'ouvintesShutdown', 'tweens', 'timers', 'heapMB']) {
      if (a[k] != null && b[k] != null && b[k] !== a[k]) out[k] = `${a[k]} -> ${b[k]}`;
    }
    return out;
  }

  async function rodar(opts) {
    opts = Object.assign({ segundos: 90, times: [0, 1], sair: true, start: true }, opts || {});
    const erros = [];
    const onErr = (e) => erros.push({ t: Math.round(performance.now()), msg: String(e.message || e.reason || e), onde: e.filename ? `${e.filename}:${e.lineno}` : '' });
    const onRej = (e) => erros.push({ t: Math.round(performance.now()), msg: 'promessa rejeitada: ' + String(e.reason && (e.reason.stack || e.reason)) });
    window.addEventListener('error', onErr);
    window.addEventListener('unhandledrejection', onRej);
    const ce = console.error;
    console.error = (...a) => { erros.push({ t: Math.round(performance.now()), msg: 'console.error: ' + a.map(String).join(' ').slice(0, 300) }); ce.apply(console, a); };

    const inicio = amostra();
    const vistas = new Set(inicio ? inicio.cenas : []);
    let ultimaMudanca = performance.now(), maiorParada = 0, paradaEm = null, fpsMin = Infinity;
    let antes = inicio ? inicio.cenas.join() + inicio.match : '';
    const fim = performance.now() + opts.segundos * 1000;
    const obs = setInterval(() => {
      const s = amostra();
      if (!s) return;
      s.cenas.forEach((c) => vistas.add(c));
      fpsMin = Math.min(fpsMin, s.fps || Infinity);
      const agora = s.cenas.join() + s.match;
      if (agora !== antes) { antes = agora; ultimaMudanca = performance.now(); }
      const parada = performance.now() - ultimaMudanca;
      if (parada > maiorParada) { maiorParada = parada; paradaEm = s.cenas.join(', '); }
    }, 500);

    // um "dedo" por time, apertando ao mesmo tempo (como na festa)
    const dedo = async (t) => {
      const k = TECLAS[t];
      while (performance.now() < fim) {
        const r = Math.random();
        let code;
        if (r < 0.55) code = k.mover[Math.floor(Math.random() * 4)];
        else if (r < 0.85) code = k.a[0];
        else if (r < 0.93) code = opts.sair ? k.b[0] : k.a[0];
        else if (r < 0.97) code = k.extra[0];
        else code = opts.start ? k.start[0] : k.a[0];
        tecla(code, 'keydown');
        await espera(60 + Math.random() * 340);
        tecla(code, 'keyup');
        await espera(Math.random() < 0.2 ? 400 + Math.random() * 1200 : 30 + Math.random() * 150);
      }
    };
    await Promise.all(opts.times.map(dedo));
    clearInterval(obs);
    window.removeEventListener('error', onErr);
    window.removeEventListener('unhandledrejection', onRej);
    console.error = ce;
    const final = amostra();
    return {
      segundos: opts.segundos,
      erros,
      cenasVistas: [...vistas],
      maiorParadaSemMudarCena_s: Math.round(maiorParada / 100) / 10,
      paradaEm,
      fpsMin: fpsMin === Infinity ? null : fpsMin,
      cresceu: inicio && final ? comparar(inicio, final) : {},
      inicio, final,
    };
  }

  window.Macaco = { rodar, amostra, comparar, tecla };
})();
