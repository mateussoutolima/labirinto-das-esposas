// Tela "Testar controles": mostra cada controle ao vivo e permite calibrar (gravar quais botões são quais).
(function () {
  const { W, H, txt } = G;
  const NAMES = { up: 'CIMA', down: 'BAIXO', left: 'ESQUERDA', right: 'DIREITA', a: 'A', b: 'B', start: 'START (+)', falar: 'X (falar)', festa: 'L1 ou R1' };
  const LIGHTS = [['up', '↑'], ['down', '↓'], ['left', '←'], ['right', '→'], ['a', 'A'], ['b', 'B'], ['start', '+'], ['falar', 'X'], ['festa', 'L1']];

  class Controles extends Phaser.Scene {
    constructor() { super('controles'); }

    create(data) {
      this.volta = (data && data.volta) || 'title'; // volta para a tela de onde veio
      this.cameras.main.setBackgroundColor('#1a1426');
      txt(this, W / 2, 34, 'TESTAR CONTROLES', 20, '#ffd6e6', { pixel: true, stroke: '#702040', strokeThickness: 6 }).setOrigin(0.5);
      txt(this, W / 2, 72, 'Aperte os botões: eles acendem aqui. Se algo acender errado, calibre o controle.', 24, '#d0c8e8', { align: 'center', wordWrap: { width: W - 40 } }).setOrigin(0.5);
      const teams = G.SOLO ? [0] : [0, 1];
      const colW = W / teams.length;
      this.panels = teams.map((t) => {
        const x0 = t * colW + 16, w = colW - 32;
        const g = this.add.graphics();
        g.fillStyle(0x2a1f3a, 1).fillRoundedRect(x0, 104, w, 330, 10);
        g.lineStyle(3, G.hexToInt(CONFIG.times[t].cor), 1).strokeRoundedRect(x0, 104, w, 330, 10);
        const cx = x0 + w / 2;
        const p = {
          team: t,
          name: txt(this, cx, 122, CONFIG.times[t].nome, 14, CONFIG.times[t].cor, { pixel: true }).setOrigin(0.5, 0),
          id: txt(this, cx, 150, '', 22, '#ffffff', { align: 'center', wordWrap: { width: w - 20 } }).setOrigin(0.5, 0),
          kind: txt(this, cx, 198, '', 22, '#9ee6a0', { align: 'center', wordWrap: { width: w - 20 } }).setOrigin(0.5, 0),
          lights: LIGHTS.map(([k, s], i) => {
            const bx = cx - (LIGHTS.length - 1) * 23 + i * 46;
            const bg = this.add.circle(bx, 262, 20, 0x3a2f4a);
            const label = txt(this, bx, 262, s, 22, '#8a80a8', { fontStyle: 'bold' }).setOrigin(0.5);
            return { k, bg, label };
          }),
          raw: txt(this, cx, 296, '', 20, '#8a80a8', { align: 'center', wordWrap: { width: w - 20 } }).setOrigin(0.5, 0),
          prompt: txt(this, cx, 336, '', 28, '#fff27a', { align: 'center', wordWrap: { width: w - 20 } }).setOrigin(0.5, 0),
        };
        p.calBtn = this.button(cx - 80, 404, 'Calibrar', () => this.startCal(p));
        p.clrBtn = this.button(cx + 80, 404, 'Apagar ajuste', () => { const pad = Input.padFor(t); if (pad) { Input.clearMap(pad); p.prompt.setText('Ajuste apagado.'); } });
        return p;
      });
      const back = this.button(W / 2, 470, 'Voltar ao título', () => this.leave());
      back.setFontSize(24);
      txt(this, W / 2, 510, G.SOLO ? 'Voltar: Esc ou − (SELECT)' : (window.Torneio && Torneio.ativo ? 'Lados fixos no torneio' : 'Y ou Tab: trocar os lados') + '   •   Voltar: Esc ou − (SELECT)   •   START: calibrar', 20, '#8a80a8', { align: 'center' }).setOrigin(0.5);
      this.cal = null;
      this.since = this.time.now + 300;
    }

    button(x, y, label, fn) {
      const t = txt(this, x, y, label, 22, '#1a1426', { backgroundColor: '#ffd6e6', padding: { x: 12, y: 6 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      t.on('pointerdown', fn);
      return t;
    }

    leave() {
      Input.frozen = false;
      this.scene.start(this.volta);
    }

    startCal(p) {
      const pad = Input.padFor(p.team);
      if (!pad) { p.prompt.setText('Nenhum controle deste lado.'); return; }
      Input.frozen = true;
      this.cal = { p, padIndex: pad.index, step: 0, map: {}, phase: 'rest', baseline: null, until: this.time.now + 600 };
      p.prompt.setText('Solte todos os botões...');
    }

    updateCal(time) {
      const c = this.cal;
      const pad = (navigator.getGamepads ? Array.from(navigator.getGamepads()) : [])[c.padIndex];
      if (!pad) { c.p.prompt.setText('O controle desconectou.'); this.cal = null; Input.frozen = false; return; }
      if (c.phase === 'rest') {
        if (time < c.until) return;
        c.base = pad.axes.slice(); // posição de repouso de cada eixo
        c.stuck = new Set(Input.rawActive(pad).filter((m) => m.t === 'b').map((m) => m.i)); // botões presos
        c.phase = 'release';
      }
      const fresh = Input.rawActive(pad, c.base).filter((m) => !(m.t === 'b' && c.stuck.has(m.i)));
      const k = Input.CALIBRATE[c.step];
      if (c.phase === 'release') {
        c.p.prompt.setText(`Aperte ${NAMES[k]}`);
        if (!fresh.length) c.phase = 'press';
        return;
      }
      if (fresh.length) {
        c.map[k] = fresh[0];
        Input.rumble(c.p.team, 80, 0.4);
        c.step++;
        c.phase = 'release';
        if (c.step >= Input.CALIBRATE.length) {
          Input.setMap(pad, c.map);
          c.p.prompt.setText('Calibrado! Teste os botões.');
          this.cal = null;
          this.time.delayedCall(400, () => { Input.frozen = false; });
        }
      }
    }

    update(time) {
      if (Input.keyTapped('Escape')) { if (this.cal) { this.cal = null; Input.frozen = false; } else { this.leave(); return; } }
      if (this.cal) this.updateCal(time);
      else if (time > this.since) {
        if (Input.anyJustDown('select')) { this.leave(); return; }
        if (!G.SOLO && (Input.anyJustDown('y') || Input.keyTapped('Tab'))) Input.swap();
        for (const p of this.panels) if (Input.teams[p.team].justDown('start')) this.startCal(p);
      }
      for (const p of this.panels) {
        const pad = Input.padFor(p.team);
        if (!pad) {
          p.id.setText('Nenhum controle conectado');
          p.kind.setText(p.team === 0 ? 'Teclado: W A S D + F' : 'Teclado: setas + K').setColor('#d0c8e8');
          p.raw.setText('');
        } else {
          p.id.setText(pad.id.replace(/\s*\(.*?\)\s*/g, ' ').trim().slice(0, 48) || 'Controle');
          if (Input.hasCustomMap(pad)) p.kind.setText('Calibrado ✔').setColor('#9ee6a0');
          else if (pad.mapping === 'standard') p.kind.setText('Reconhecido (padrão Xbox) ✔').setColor('#9ee6a0');
          else p.kind.setText('Não reconhecido: calibre para garantir').setColor('#ffb070');
          if (!p.rest || p.rest.id !== pad.id) p.rest = { id: pad.id, axes: pad.axes.map((v) => (Math.abs(v) > 1.01 ? v : 0)) };
          const raw = Input.rawActive(pad, p.rest.axes).map((m) => (m.t === 'b' ? 'botão ' + m.i : 'eixo ' + m.i + (m.t === 'h' ? ' (' + m.v + ')' : m.s > 0 ? '+' : '-')));
          p.raw.setText(raw.length ? 'apertado: ' + raw.join(', ') : 'nada apertado');
        }
        const st = this.cal && this.cal.p === p ? {} : (pad ? Input.padStateOf(pad) : Input.teams[p.team].now);
        for (const l of p.lights) {
          const on = !!st[l.k];
          l.bg.setFillStyle(on ? 0xffd23f : 0x3a2f4a);
          l.label.setColor(on ? '#1a1426' : '#8a80a8');
        }
      }
    }
  }

  window.ControlesScene = Controles;
})();
