// MODO FESTA (surpresa: nada na tela conta que existe). Liga com L1 ou R1 no controle, P no teclado,
// ou A e B juntos no celular. Os dois times param, um globo de discoteca desce, as luzes de boate
// acendem e todo mundo dança. Aperte de novo para voltar ao jogo. A música vem de CONFIG.festa.musica.
(function () {
  const { W, H, txt } = G;
  const COLORS = [0xff6f9c, 0xa98bff, 0x5ee6ff, 0xfff27a, 0x7dff9a, 0xff9a5e];

  // músicas da festa e dos créditos (CONFIG.festa.musica e CONFIG.creditos.musica, em assets/).
  // Tocam por <audio>, sem pesar a memória. São easter eggs: o título não mostra os nomes.
  const Songs = {
    audio: {}, muted: false,
    longe: false, // janela sem foco ou aba escondida (ver ausente/presente)
    pausadas: new Set(), // as que tocavam quando a janela saiu e voltam junto com ela
    builtin(k) { const c = CONFIG[k]; return c && c.musica ? c : null; },
    has(k) { return !!this.builtin(k); },
    play(k, scene, fromStart) {
      const b = this.builtin(k);
      if (!b) return false;
      let a = this.audio[k];
      if (!a) { a = this.audio[k] = new Audio(window.ASSET(b.musica)); a.loop = true; }
      if (fromStart) a.currentTime = 0;
      a.muted = this.muted || (scene && scene.sound.mute);
      a.volume = 0.9;
      if (this.longe) { this.pausadas.add(k); return true; } // começa quando a janela voltar
      a.play().catch(() => {});
      return true;
    },
    stop(k) { const a = this.audio[k]; this.pausadas.delete(k); if (a) a.pause(); },
    // Os sons do Phaser param quando a janela perde o foco ou a aba some; as músicas por <audio> não
    // paravam e seguiam tocando sobre o jogo congelado. O main.js chama estes dois nos eventos do Phaser.
    ausente() {
      if (this.longe) return;
      this.longe = true;
      for (const k in this.audio) { const a = this.audio[k]; if (a && !a.paused) { a.pause(); this.pausadas.add(k); } }
    },
    presente() {
      if (!this.longe) return;
      this.longe = false;
      for (const k of this.pausadas) { const a = this.audio[k]; if (a) a.play().catch(() => {}); }
      this.pausadas.clear();
    },
    stopAll() { for (const k in this.audio) this.stop(k); },
    setMuted(m) { this.muted = m; for (const k in this.audio) if (this.audio[k]) this.audio[k].muted = m; },
  };

  const Disco = {
    on: false, sound: null, beatMs: 500,
    toggle(scene) { if (this.on) this.stop(scene); else this.start(scene); },
    start(scene) {
      if (this.on) return;
      this.on = true;
      this.match = window.Match || null; // a partida cujo relógio a festa congela (ver DiscoScene.update)
      Input.blocked = true; // ninguém anda nem responde nada durante a festa
      Music.stopJingle();
      if (Music.current && Music.current.isPlaying) Music.current.pause();
      this.beatMs = 60000 / ((CONFIG.festa && CONFIG.festa.bpm) || 120);
      if (Songs.play('festa', scene)) { /* música do config.js */ } else if (scene.cache.audio.exists('musica_festa')) {
        if (!this.sound) this.sound = scene.sound.add('musica_festa', { loop: true, volume: 0.75 });
        this.sound.play();
      }
      if (scene.scene.isActive('disco')) scene.scene.stop('disco');
      scene.scene.launch('disco');
      scene.scene.bringToTop('disco');
      scene.game.events.emit('disco', true);
    },
    stop(scene) {
      if (!this.on) return;
      this.on = false;
      this.match = null;
      Input.blocked = false;
      Songs.stop('festa');
      if (this.sound) this.sound.stop();
      const d = scene.scene.get('disco');
      if (d && scene.scene.isActive('disco')) d.leave();
      scene.game.events.emit('disco', false);
      if (Music.current && Music.current.isPaused) Music.current.resume();
      else Music.refresh(scene);
    },
  };

  // ---------- a cena da festa (fica por cima das duas telas)
  class DiscoScene extends Phaser.Scene {
    constructor() { super('disco'); }

    makeTextures() {
      if (this.textures.exists('globo0')) return;
      // feixe de luz: triângulo que some para baixo
      const fx = this.textures.createCanvas('feixe', 140, 600), c = fx.getContext();
      const lg = c.createLinearGradient(0, 0, 0, 600);
      lg.addColorStop(0, 'rgba(255,255,255,0.9)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = lg; c.beginPath(); c.moveTo(64, 0); c.lineTo(76, 0); c.lineTo(140, 600); c.lineTo(0, 600); c.closePath(); c.fill();
      fx.refresh();
      // bolinha de luz
      const sp = this.textures.createCanvas('spot', 96, 96), s = sp.getContext();
      const rg = s.createRadialGradient(48, 48, 0, 48, 48, 48);
      rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.5, 'rgba(255,255,255,0.45)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      s.fillStyle = rg; s.fillRect(0, 0, 96, 96);
      sp.refresh();
      // globo: 3 quadros com os espelhinhos "girando"
      for (let k = 0; k < 3; k++) {
        const t = this.textures.createCanvas('globo' + k, 76, 76), g = t.getContext();
        g.save(); g.beginPath(); g.arc(38, 38, 34, 0, Math.PI * 2); g.clip();
        for (let y = 0; y < 76; y += 7) {
          for (let x = 0; x < 76; x += 7) {
            const v = 120 + ((x / 7 * 37 + y / 7 * 53 + k * 29) % 7) * 18;
            const lit = ((x / 7 + y / 7 + k * 2) % 9) === 0;
            g.fillStyle = lit ? '#ffffff' : `rgb(${v},${v},${v + 20})`;
            g.fillRect(x + 1, y + 1, 6, 6);
          }
        }
        const sh = g.createRadialGradient(26, 24, 4, 38, 38, 38);
        sh.addColorStop(0, 'rgba(255,255,255,0.25)'); sh.addColorStop(1, 'rgba(20,10,40,0.55)');
        g.fillStyle = sh; g.fillRect(0, 0, 76, 76);
        g.restore();
        g.strokeStyle = '#3a3050'; g.lineWidth = 2; g.beginPath(); g.arc(38, 38, 35, 0, Math.PI * 2); g.stroke();
        t.refresh();
      }
    }

    create() {
      this.makeTextures();
      const cx = W / 2, ADD = Phaser.BlendModes.ADD;
      this.leaving = false;
      this.ultimo = null;
      this.dim = this.add.rectangle(0, 0, W, H, 0x12001c).setOrigin(0).setAlpha(0);
      this.tweens.add({ targets: this.dim, alpha: 0.3, duration: 500 });
      // feixes saindo do teto
      this.beams = COLORS.map((col, i) => {
        const b = this.add.image(W * (i + 0.5) / COLORS.length, -10, 'feixe').setOrigin(0.5, 0).setTint(col).setBlendMode(ADD).setAlpha(0);
        const side = i % 2 ? 1 : -1;
        b.setAngle(side * 24);
        this.tweens.add({ targets: b, angle: -side * 24, duration: 1700 + i * 230, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        this.tweens.add({ targets: b, alpha: 0.3, duration: 600, delay: 900 });
        return b;
      });
      // bolinhas de luz passeando pela tela
      this.spots = Array.from({ length: 16 }, (_, i) => {
        const s = this.add.image(Phaser.Math.Between(20, W - 20), Phaser.Math.Between(70, H - 20), 'spot')
          .setTint(COLORS[i % COLORS.length]).setBlendMode(ADD).setAlpha(0).setScale(Phaser.Math.FloatBetween(0.5, 1.1));
        this.tweens.add({ targets: s, alpha: 0.5, duration: 300, delay: 900 + i * 40 });
        this.wander(s);
        return s;
      });
      // fio + globo descendo
      this.fio = this.add.rectangle(cx, 0, 2, 1, 0xd8d8e8).setOrigin(0.5, 0);
      this.ball = this.add.image(cx, -60, 'globo0');
      this.tweens.add({ targets: this.ball, y: G.SOLO ? 110 : 118, duration: 1300, ease: 'Bounce.Out' });
      this.sparks = Array.from({ length: 8 }, () => this.add.star(cx, 118, 4, 1.5, 6, 0xffffff).setAlpha(0).setBlendMode(ADD));
      this.title = txt(this, cx, H - 78, 'HORA DA FESTA!', G.SOLO ? 18 : 24, '#fff27a', { pixel: true, stroke: '#702040', strokeThickness: 7 }).setOrigin(0.5).setAlpha(0);
      this.tweens.add({ targets: this.title, alpha: 1, duration: 300, delay: 1100 });
      this.hint = txt(this, cx, H - 34, G.SOLO ? 'Aperte A e B juntos para voltar' : 'Aperte L1 ou R1 (ou P) para voltar ao jogo', 22, '#ffffff', { stroke: '#000', strokeThickness: 5 }).setOrigin(0.5).setAlpha(0);
      this.tweens.add({ targets: this.hint, alpha: 1, duration: 300, delay: 1400 });
      this.beatN = 0;
      this.beatEv = this.time.addEvent({ delay: Disco.beatMs, loop: true, callback: () => this.beat() });
    }

    wander(s) {
      if (this.leaving) return;
      this.tweens.add({ targets: s, x: Phaser.Math.Between(20, W - 20), y: Phaser.Math.Between(70, H - 20), duration: Phaser.Math.Between(1400, 2600), ease: 'Sine.InOut', onComplete: () => this.wander(s) });
    }

    beat() {
      this.beatN++;
      this.game.events.emit('disco-beat', this.beatN);
      // os controles vibram no tempo da música (mais forte no primeiro tempo do compasso)
      for (const t of G.SOLO ? [0] : [0, 1]) Input.pattern(t, [[50, this.beatN % 4 === 1 ? 0.45 : 0.2]]);
      this.dim.setAlpha(0.18);
      this.tweens.add({ targets: this.dim, alpha: 0.32, duration: Disco.beatMs * 0.8 });
      this.title.setScale(1.12);
      this.tweens.add({ targets: this.title, scale: 1, duration: Disco.beatMs * 0.6 });
      for (const [i, s] of this.spots.entries()) if ((i + this.beatN) % 3 === 0) s.setTint(COLORS[(i + this.beatN) % COLORS.length]);
      // brilhinhos saindo do globo
      for (const sp of this.sparks) {
        if (Math.random() < 0.5) continue;
        const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 30;
        sp.setPosition(this.ball.x + Math.cos(a) * d, this.ball.y + Math.sin(a) * d).setAlpha(1).setScale(0.6);
        this.tweens.add({ targets: sp, alpha: 0, scale: 1.4, duration: Disco.beatMs * 0.9 });
      }
    }

    update(time) {
      // a festa não conta no relógio nem nas ajudas do Labirinto: como a pausa, ela empurra Match.startAt,
      // aqui quadro a quadro (o relógio do HUD fica parado em vez de pular para trás no fim). Usa a
      // diferença do instante do quadro, que inclui uma aba escondida no meio da festa (por isso o
      // VISIBLE do main.js não desconta nada com a festa ligada)
      const m = window.Match;
      if (Disco.on && m && m === Disco.match && m.startAt != null && m.winner == null && this.ultimo != null) m.startAt += time - this.ultimo;
      this.ultimo = time;
      this.fio.height = Math.max(1, this.ball.y - 34);
      this.ball.setTexture('globo' + (Math.floor(time / 160) % 3));
    }

    leave() {
      if (this.leaving) return;
      this.leaving = true;
      this.beatEv.remove();
      this.tweens.killAll();
      this.tweens.add({ targets: [...this.beams, ...this.spots, this.dim, this.title, this.hint, ...this.sparks], alpha: 0, duration: 350 });
      this.tweens.add({ targets: this.ball, y: -60, duration: 600, ease: 'Back.In', onComplete: () => this.scene.stop() });
    }
  }

  window.Songs = Songs;
  window.Disco = Disco;
  window.DiscoScene = DiscoScene;
})();
