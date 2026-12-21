// Controles: teclado + controles (gamepads) para dois times.
// Time 0 (esquerda): W A S D, F = confirmar, G = voltar
// Time 1 (direita): setas, K = confirmar, L = voltar
// Controles: o primeiro conectado é do time 0 e o segundo do time 1 (o botão Y troca os lados no título).
// Cada controle pode ser "calibrado" na tela Testar controles; o mapa fica salvo no navegador.
(function () {
  const KEYS = [
    { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], a: ['KeyF', 'Space'], b: ['KeyG'], start: ['Digit1'], y: [], select: [], falar: ['KeyE'], festa: ['KeyP'] },
    { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], a: ['KeyK', 'Enter'], b: ['KeyL'], start: ['Digit2'], y: [], select: [], falar: ['KeyO'], festa: ['KeyP'] },
  ];
  if (window.SOLO) { // no modo solo, todas as teclas controlam a mesma noiva
    for (const b of Object.keys(KEYS[0])) KEYS[0][b] = KEYS[0][b].concat(KEYS[1][b]);
  }
  const BUTTONS = ['up', 'down', 'left', 'right', 'a', 'b', 'start', 'y', 'select', 'falar', 'festa'];
  const CALIBRATE = ['up', 'down', 'left', 'right', 'a', 'b', 'start', 'falar', 'festa'];
  // botões da tela (celular): o que está apertado agora e o que foi tocado desde o último quadro
  const vHeld = new Set(), vTapped = new Set();
  const held = new Set();
  const tapped = new Set(); // teclas apertadas desde o último quadro (toques muito rápidos)
  let frameTaps = new Set(); // as teclas apertadas que valem para este quadro (lidas pelas cenas)
  window.addEventListener('keydown', (e) => {
    held.add(e.code);
    if (!e.repeat) tapped.add(e.code); // a repetição automática de tecla segurada não é toque novo
    if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Tab') e.preventDefault();
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());

  // ---------- mapas salvos (por nome do controle)
  const STORE = 'noivas-mapas-controle';
  let MAPS = {};
  try { MAPS = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { MAPS = {}; }
  function saveMaps() { try { localStorage.setItem(STORE, JSON.stringify(MAPS)); } catch (e) { /* sem armazenamento: vale só nesta sessão */ } }

  const btn = (pad, i) => !!(pad.buttons[i] && pad.buttons[i].pressed);
  const ax = (pad, i) => pad.axes[i] || 0;
  // b = botão; a = eixo para um lado (analógico/direcional em eixo); h = eixo "hat" com valor exato
  const hit = (pad, m) => (m.t === 'b' ? btn(pad, m.i) : m.t === 'h' ? Math.abs(ax(pad, m.i) - m.v) < 0.08 : ax(pad, m.i) * m.s > 0.5);

  function padState(pad) {
    const s = {};
    if (!pad) return s;
    const custom = MAPS[pad.id];
    if (custom) {
      for (const k of CALIBRATE) s[k] = !!custom[k] && hit(pad, custom[k]);
      // o analógico esquerdo também anda, se existir
      if (pad.axes.length >= 2 && !Object.values(custom).some((m) => m.t === 'a' && m.i <= 1)) {
        s.up = s.up || ax(pad, 1) < -0.6; s.down = s.down || ax(pad, 1) > 0.6;
        s.left = s.left || ax(pad, 0) < -0.6; s.right = s.right || ax(pad, 0) > 0.6;
      }
      s.y = pad.mapping === 'standard' && btn(pad, 3);
      s.select = pad.mapping === 'standard' && btn(pad, 8);
      if (!custom.falar && pad.mapping === 'standard') s.falar = (window.CONFIG.controle.falar || []).some((i) => btn(pad, i));
      if (!custom.festa && pad.mapping === 'standard') s.festa = (window.CONFIG.controle.festa || []).some((i) => btn(pad, i));
      return s;
    }
    const cfg = window.CONFIG.controle;
    s.a = cfg.confirmar.some((i) => btn(pad, i));
    s.b = cfg.voltar.some((i) => btn(pad, i));
    s.start = cfg.start.some((i) => btn(pad, i));
    s.y = btn(pad, 3);
    s.select = btn(pad, 8);
    // falar só nos controles reconhecidos (nos outros, os números dos botões mudam: calibre)
    s.falar = pad.mapping === 'standard' && (cfg.falar || []).some((i) => btn(pad, i));
    s.festa = pad.mapping === 'standard' && (cfg.festa || []).some((i) => btn(pad, i)); // L1 / R1
    // direcional: botões padrão 12-15 e analógico esquerdo (eixos 0/1)
    s.up = btn(pad, 12) || ax(pad, 1) < -0.6;
    s.down = btn(pad, 13) || ax(pad, 1) > 0.6;
    s.left = btn(pad, 14) || ax(pad, 0) < -0.6;
    s.right = btn(pad, 15) || ax(pad, 0) > 0.6;
    if (pad.mapping !== 'standard') {
      // controles genéricos: direcional em eixos 6/7 ou num eixo "hat" (9)
      s.up = s.up || ax(pad, 7) < -0.5; s.down = s.down || ax(pad, 7) > 0.5;
      s.left = s.left || ax(pad, 6) < -0.5; s.right = s.right || ax(pad, 6) > 0.5;
      if (pad.axes.length > 9 && Math.abs(ax(pad, 9)) <= 1.01) {
        const h = Math.round((ax(pad, 9) + 1) * 3.5); // 0 = cima, 2 = direita, 4 = baixo, 6 = esquerda
        s.up = s.up || h === 0 || h === 1 || h === 7;
        s.right = s.right || h === 1 || h === 2 || h === 3;
        s.down = s.down || h === 3 || h === 4 || h === 5;
        s.left = s.left || h === 5 || h === 6 || h === 7;
      }
    }
    return s;
  }

  class TeamInput {
    constructor(team) {
      this.team = team;
      this.now = {};
      this.prev = {};
      this.repeatAt = {};
    }
    update(pad) {
      this.prev = this.now;
      const k = KEYS[this.team];
      const p = padState(pad);
      const n = {};
      for (const b of BUTTONS) n[b] = k[b].some((c) => held.has(c) || tapped.has(c)) || !!p[b] || (this.team === 0 && (vHeld.has(b) || vTapped.has(b)));
      if (Input.blocked) for (const b of BUTTONS) if (b !== 'festa') n[b] = false; // durante a festa só o botão da festa vale
      // fim da festa: o que ainda está apertado (ex.: o A + B que a desligou no celular) não é aperto novo
      if (this.bloqueado && !Input.blocked) this.prev = { ...n };
      this.bloqueado = Input.blocked;
      // botão solto: a repetição de menu esquece o aperto antigo (senão um direcional segurado fora de
      // menu, andando, rolava sozinho o cursor do próximo menu, como o da pausa)
      for (const b of BUTTONS) if (!n[b]) delete this.repeatAt[b];
      // a direção apertada por último vale (segurar cima e apertar direita vira a esquina)
      for (const d of ['up', 'down', 'left', 'right']) if (n[d] && !this.prev[d]) this.ultimaDir = d;
      this.now = n;
    }
    isDown(b) { return !!this.now[b]; }
    justDown(b) { return !!this.now[b] && !this.prev[b]; }
    // o que foi apertado neste quadro não conta mais (ex.: o A que fechou a pausa)
    engolir() { this.prev = { ...this.now }; }
    // para menus: dispara ao apertar e repete devagar se segurar
    menu(b, time) {
      if (this.justDown(b)) { this.repeatAt[b] = time + 350; return true; }
      if (this.now[b] && time >= (this.repeatAt[b] || Infinity)) { this.repeatAt[b] = time + 120; return true; }
      return false;
    }
    dir() {
      if (this.ultimaDir && this.now[this.ultimaDir]) return this.ultimaDir;
      if (this.now.up) return 'up';
      if (this.now.down) return 'down';
      if (this.now.left) return 'left';
      if (this.now.right) return 'right';
      return null;
    }
  }

  const Input = {
    teams: [new TeamInput(0), new TeamInput(1)],
    pads: [],
    swapped: false,
    frozen: false, // durante a calibração os controles não mexem no jogo
    blocked: false, // durante a festa
    padFor(team) { return this.pads[window.SOLO ? 0 : (team ^ (this.swapped ? 1 : 0))]; },
    // cada vaga guarda o número do seu controle: se um desconectar, o outro não muda de time
    slots: [null, null],
    assign(all) {
      if (window.SOLO) return all;
      const on = (i) => all.some((p) => p.index === i);
      for (const pad of all) {
        if (this.slots.includes(pad.index)) continue;
        let s = this.slots.indexOf(null);
        if (s < 0) s = this.slots.findIndex((i) => !on(i)); // controle novo assume a vaga de quem sumiu
        if (s >= 0) this.slots[s] = pad.index;
      }
      return this.slots.map((i) => all.find((p) => p.index === i));
    },
    update() {
      const all = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
      this.pads = this.assign(all);
      this.teams[0].update(this.frozen ? null : this.padFor(0));
      this.teams[1].update(this.frozen ? null : this.padFor(1));
      frameTaps = new Set(tapped);
      tapped.clear();
      vTapped.clear();
    },
    // troca os lados: os estados acompanham o controle, para o mesmo aperto não contar de novo do outro lado
    // No torneio os lados ficam fixos: os pontos são do lado (o nome do time), então um Y sem querer no
    // meio dele fazia cada grupo jogar com o nome do outro e somar ponto para o outro lado
    swap() {
      if (window.Torneio && window.Torneio.ativo) return false;
      this.swapped = !this.swapped;
      const [a, b] = this.teams;
      [a.now, b.now] = [b.now, a.now];
      return true;
    },
    press(b) { vHeld.add(b); vTapped.add(b); },
    release(b) { vHeld.delete(b); },
    releaseAll() { vHeld.clear(); },
    anyJustDown(b) { return this.teams.some((t) => t.justDown(b)); },
    hasKey(code) { return held.has(code) || frameTaps.has(code); },
    keyTapped(code) { return frameTaps.has(code); },
    // vibração (controles que suportam; nos outros não faz nada)
    rumble(team, ms, strength) {
      if (CONFIG.controle && CONFIG.controle.vibrar === false) return;
      const pad = this.padFor(team);
      const act = pad && pad.vibrationActuator;
      if (!act || !act.playEffect) return;
      const s = strength == null ? 0.6 : strength;
      act.playEffect('dual-rumble', { duration: ms || 150, strongMagnitude: s, weakMagnitude: Math.min(1, s + 0.2) }).catch(() => {});
    },
    // sequência de vibrações: [[duração ms, força 0-1, pausa depois ms], ...]
    pattern(team, steps) {
      if (CONFIG.controle && CONFIG.controle.vibrar === false) return;
      let t = 0;
      for (const [ms, s, gap] of steps) { setTimeout(() => this.rumble(team, ms, s), t); t += ms + (gap || 0); }
    },
    // padrões usados no jogo (um lugar só, para ficarem coerentes)
    buzz(team, kind) {
      const P = {
        tique: [[70, 0.3]],
        ja: [[350, 1]],
        parede: [[40, 0.15]],
        coracao: [[60, 0.6, 110], [60, 0.4]],
        acerto: [[60, 0.4, 70], [90, 0.6]],
        bloqueado: [[120, 0.6, 90], [120, 0.6]],
        resolvido: [[80, 0.4, 60], [80, 0.6, 60], [250, 1]],
        golpe: [[180, 0.9]],
        acertou_golpe: [[90, 0.45]],
        balanco: [[60, 0.3]],
        captura: [[100, 0.6, 70], [100, 0.8, 70], [400, 1]],
        escapou: [[250, 0.7]],
        ajuda: [[150, 0.5, 100], [150, 0.5]],
        saida: [[150, 0.6, 80], [150, 0.6, 80], [150, 0.6, 80], [500, 1]],
        rival: [[50, 0.25, 90], [50, 0.25]],
        perdeu: [[500, 0.3]],
        batida: [[50, 0.2]],
      };
      if (P[kind]) this.pattern(team, P[kind]);
    },
    // ---------- para a tela de teste/calibração
    padStateOf(pad) { return padState(pad); },
    hasCustomMap(pad) { return !!(pad && MAPS[pad.id]); },
    setMap(pad, map) { MAPS[pad.id] = map; saveMaps(); },
    clearMap(pad) { delete MAPS[pad.id]; saveMaps(); },
    // o que está "ativo" agora no controle bruto (botões e eixos), para detectar o próximo aperto
    // base = valores dos eixos em repouso (para comparar); sem base, usa 0
    rawActive(pad, base) {
      const out = [];
      pad.buttons.forEach((b, i) => { if (b.pressed) out.push({ t: 'b', i }); });
      pad.axes.forEach((v, i) => {
        const b0 = base ? base[i] : 0;
        if (Math.abs(v - b0) < 0.25) return;
        if (Math.abs(b0) > 1.01) out.push({ t: 'h', i, v: Math.round(v * 1000) / 1000 }); // "hat": repouso fora da faixa
        else if (Math.abs(v) > 0.6) out.push({ t: 'a', i, s: Math.sign(v) });
      });
      return out;
    },
    CALIBRATE,
  };
  window.Input = Input;
})();
