// Liga tudo: carrega as fontes e inicia o Phaser.
(function () {
  // O relógio de uma cena só anda no update dela: no create(), this.time.now ainda é o da última vez em que ela
  // rodou, e toda trava "this.since = this.time.now + 300" nascia vencida (o aperto que trouxe até a tela, ou o
  // seguinte, já escolhia). Aqui ele é acertado antes do create, com o mesmo instante que o update recebe.
  const comecar = Phaser.Time.Clock.prototype.start;
  Phaser.Time.Clock.prototype.start = function () { this.now = this.systems.game.loop.now; comecar.call(this); };
  const fonts = [
    new FontFace('Press Start 2P', `url(${ASSET('press-start-2p-latin-400-normal.woff2')})`),
    new FontFace('VT323', `url(${ASSET('vt323-latin-400-normal.woff2')})`),
  ];
  if (G.SOLO) CONFIG.times[0] = { nome: CONFIG.nomeDaNoiva || 'Noiva', cor: '#ff6f9c' };
  Promise.all(fonts.map((f) => f.load().then((ff) => document.fonts.add(ff)).catch((e) => console.warn('fonte', e))))
    .then(() => {
      const game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: 'jogo',
        width: G.W,
        height: G.H,
        backgroundColor: '#000000',
        pixelArt: true,
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
        input: { gamepad: false },
        scene: G.SOLO ? [Scenes.Boot, Scenes.Title, WorldScenes[0], UIScenes[0], Scenes.End, ControlesScene, DiscoScene, Scenes.Pause]
          : [Scenes.Boot, Scenes.Modes, InstrucoesScene, Scenes.Title, TimesScene, EscalacaoScene, ...WorldScenes, ...UIScenes, Scenes.End, ControlesScene, DiscoScene, Scenes.Pause, ...(window.DueloScenes || []), ...(window.KiteScenes || []), ...(window.MercadoScenes || []), ...(window.LutaScenes || []), ...(window.TorneioScenes || [])],
      });
      game.events.on('prestep', () => Input.update());
      // aba escondida (ou tela que dormiu): o relógio das cenas pula esse tempo todo de uma vez. No
      // Labirinto, o relógio da partida e as ajudas por tempo não devem contá-lo (como na pausa, que já
      // desconta o próprio tempo; com a pausa aberta, quem desconta é ela)
      let escondidaEm = null;
      game.events.on(Phaser.Core.Events.HIDDEN, () => { escondidaEm = performance.now(); });
      game.events.on(Phaser.Core.Events.VISIBLE, () => {
        if (escondidaEm == null) return;
        const longe = performance.now() - escondidaEm;
        escondidaEm = null;
        // com a festa ligada, quem desconta é a DiscoScene (pelo instante do quadro, que já inclui este salto)
        if (window.Match && Match.winner == null && Match.startAt && !game.scene.isActive('pausa') && !(window.Disco && Disco.on)) Match.startAt += longe;
      });
      // as músicas por <audio> (Songs) param e voltam junto com os sons do Phaser: janela sem foco ou aba
      // escondida. Só voltam com a aba à vista e a janela com foco. O <audio> mudo do iPhone (abaixo) não
      // entra aqui: ele precisa seguir tocando para o som ignorar a chave de silencioso.
      const longeDaJanela = () => document.hidden || (document.hasFocus && !document.hasFocus());
      game.events.on(Phaser.Core.Events.BLUR, () => window.Songs && Songs.ausente());
      game.events.on(Phaser.Core.Events.HIDDEN, () => window.Songs && Songs.ausente());
      game.events.on(Phaser.Core.Events.FOCUS, () => { if (window.Songs && !longeDaJanela()) Songs.presente(); });
      game.events.on(Phaser.Core.Events.VISIBLE, () => { if (window.Songs && !longeDaJanela()) Songs.presente(); });
      window.game = game;
      if (window.onGameReady) window.onGameReady(game);
    });
})();

// ---------------------------------------------------------------- som
// Os navegadores só liberam o som depois de um clique, toque ou tecla (botão de controle não conta).
// Aqui: (1) qualquer clique/toque/tecla libera o som; (2) um aviso aparece enquanto o som estiver
// bloqueado; (3) no iPhone, o som toca mesmo com a chave de silencioso ligada.
(function () {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* navegador antigo */ }
  let silent = null;
  function unlock() {
    const g = window.game;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ok */ }
    // iPhones mais antigos: tocar um <audio> mudo em loop faz o som ignorar a chave de silencioso
    if (!silent && window.ASSET) {
      silent = new Audio(ASSET('silencio.mp3'));
      silent.loop = true;
      silent.setAttribute('playsinline', '');
      silent.play().catch(() => { silent = null; });
    }
    const c = g && g.sound && g.sound.context;
    if (c && c.state !== 'running') c.resume().catch(() => {});
    if (g && g.sound && g.sound.locked && g.sound.unlock) g.sound.unlock();
  }
  for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(ev, unlock, { capture: true });

  const aviso = document.createElement('button');
  aviso.type = 'button';
  aviso.textContent = window.SOLO ? '🔇 Toque aqui para ligar o som' : '🔇 Clique para ligar o som';
  // na TV, uma linha curta em cima da divisória, logo abaixo da faixa dos HUDs: em cima ele cobria o HUD
  // do Time A, embaixo as barras de recarga e no meio os menus de pausa. Qualquer tecla também libera.
  // No celular fica em cima.
  aviso.style.cssText = 'position:fixed;' + (window.SOLO ? 'top:10px;max-width:90vw;' : 'top:18%;white-space:nowrap;') +
    'left:50%;transform:translateX(-50%);z-index:99;display:none;padding:8px 14px;border:0;border-radius:18px;' +
    'background:#ffd6e6;color:#1a1426;font:700 16px/1.2 system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.4);cursor:pointer';
  aviso.addEventListener('click', unlock);
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(aviso));
  if (document.body) document.body.appendChild(aviso);
  setInterval(() => {
    const g = window.game;
    const c = g && g.sound && g.sound.context;
    const off = !!(c && (c.state !== 'running' || g.sound.locked));
    aviso.style.display = off ? 'block' : 'none';
    // nos menus (título grande no meio de cima), o aviso vai para o canto de cima à esquerda, que eles
    // deixam livre; nas partidas, fica em cima da divisória, abaixo dos HUDs
    if (off && !window.SOLO && g && g.scene) {
      const jogando = ['world0', 'kite-corrida', 'mercado-loja', 'luta-ringue', 'duelo-luta'].some((k) => g.scene.isActive(k));
      aviso.style.top = jogando ? '18%' : '10px';
      aviso.style.left = jogando ? '50%' : '10px';
      aviso.style.transform = jogando ? 'translateX(-50%)' : 'none';
    }
  }, 400);
})();
