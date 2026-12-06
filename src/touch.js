// Controle na tela para celular: direcional (dá para deslizar o dedo) + botões A e B.
(function () {
  const $ = (s) => document.querySelector(s);
  const stop = (e) => { if (e.cancelable) e.preventDefault(); };

  // impede zoom, rolagem e o "menu de copiar" do iPhone em qualquer lugar do controle
  for (const ev of ['touchstart', 'touchmove', 'gesturestart', 'dblclick', 'contextmenu']) {
    document.addEventListener(ev, (e) => { if (!e.target.closest || !e.target.closest('#jogo, .menu')) stop(e); }, { passive: false });
  }

  // ---------- direcional
  const pad = $('#dpad');
  let padPointer = null, padDir = null;
  function setDir(d) {
    if (d === padDir) return;
    if (padDir) { Input.release(padDir); pad.classList.remove('on-' + padDir); }
    padDir = d;
    if (d) { Input.press(d); pad.classList.add('on-' + d); }
  }
  function dirFrom(e) {
    const r = pad.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < r.width * 0.1) return padDir; // zona morta no meio: mantém a direção
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  }
  pad.addEventListener('pointerdown', (e) => {
    stop(e); padPointer = e.pointerId; pad.setPointerCapture(e.pointerId); setDir(dirFrom(e));
  });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === padPointer) setDir(dirFrom(e)); });
  const padUp = (e) => { if (e.pointerId === padPointer) { padPointer = null; setDir(null); } };
  pad.addEventListener('pointerup', padUp);
  pad.addEventListener('pointercancel', padUp);

  // ---------- A, B e falar
  // MODO FESTA escondido: A e B apertados juntos liga (e desliga) a festa. Nada na tela avisa.
  const held = new Set();
  const festa = () => { Input.press('festa'); setTimeout(() => Input.release('festa'), 60); };
  for (const [id, b] of [['#btnA', 'a'], ['#btnB', 'b'], ['#btnFalar', 'falar']]) {
    const el = $(id);
    el.addEventListener('pointerdown', (e) => {
      stop(e); el.setPointerCapture(e.pointerId); el.classList.add('on'); Input.press(b);
      held.add(b);
      if (held.has('a') && held.has('b')) festa();
    });
    const up = () => { el.classList.remove('on'); Input.release(b); held.delete(b); };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  // se o app perder o foco (notificação, troca de app), solta tudo
  const releaseAll = () => { setDir(null); Input.releaseAll(); document.querySelectorAll('.on').forEach((x) => x.classList.remove('on')); };
  window.addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', releaseAll);

  // ---------- som e início
  window.onGameReady = (game) => {
    // quando o celular gira ou a tela muda de tamanho, reencaixa o jogo
    const refit = () => requestAnimationFrame(() => game.scale.refresh());
    new ResizeObserver(refit).observe(document.getElementById('jogo'));
    window.addEventListener('orientationchange', () => setTimeout(refit, 300));

    const som = $('#btnSom');
    let muted = false;
    try { muted = localStorage.getItem('noivas-mudo') === '1'; } catch (e) { /* sem armazenamento */ }
    const paint = () => { game.sound.mute = muted; if (window.Songs) Songs.setMuted(muted); som.textContent = muted ? 'Som: desligado' : 'Som: ligado'; som.setAttribute('aria-pressed', String(!muted)); };
    paint();
    som.addEventListener('click', () => {
      muted = !muted; paint();
      try { localStorage.setItem('noivas-mudo', muted ? '1' : '0'); } catch (e) { /* ok */ }
    });


    // Início abre a pausa, que deixa continuar ou voltar ao início
    $('#btnInicio').addEventListener('click', () => {
      const scenes = game.scene.getScenes(true);
      if (!scenes.length) return;
      releaseAll();
      Scenes.pause(scenes[0]);
    });
  };
})();
