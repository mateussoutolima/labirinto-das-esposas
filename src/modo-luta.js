// Ringue dos Maridos: luta de videogame um contra um. As regras (golpes, quadros, defesa, rounds)
// ficam em src/luta-regras.js; os lutadores desenhados de lado em src/lutadores.js. Aqui é a tela:
//  - 'luta': cada time escolhe o seu marido; juntos, escolhem o cenário;
//  - 'luta-ringue': a luta (cenário, lutadores, efeitos, barras de vida, relógio, pausa e fim).
(function () {
  const { W, H, txt } = G;
  const R = window.LutaRegras;
  const COR = (t) => CONFIG.times[t].cor;
  const NOME = (t) => CONFIG.times[t].nome;
  const corInt = (t) => G.hexToInt(COR(t));
  const ESCALA = 3; // o cenário (320 x 180) e os efeitos aparecem 3x maiores
  const ESC_LUT = 2; // os lutadores (104 x 130) aparecem 2x maiores
  const PASSO_MS = 1000 / R.FPS;
  const sfx = (scene, keys, volume) => {
    if (!G.somLivre(scene)) return;
    for (const k of [].concat(keys)) if (scene.cache.audio.exists(k)) { scene.sound.play(k, { volume: volume || 0.6 }); return; }
  };

  const CENARIOS = [
    { id: 'festa', nome: 'Festa', torcida: true },
    { id: 'praia', nome: 'Praia do Kite', torcida: true },
    { id: 'mercado', nome: 'Mercado', torcida: false },
    { id: 'churrasco', nome: 'Churrasco', torcida: true },
    { id: 'cozinha', nome: 'Cozinha de Casa', torcida: false },
    { id: 'areia', nome: 'Praia, de sunga', torcida: false, sunga: true }, // todos lutam de sunga
  ];

  // lutadores: os maridos (os do time primeiro)
  function opcoes(t) {
    const meus = [], outros = [], pode = window.Torneio && Torneio.maridos(t); // no torneio, só os do time (e o coringa)
    CONFIG.noivos.forEach((n, idx) => (pode && !pode.includes(idx) ? [] : n.time === t + 1 ? meus : outros).push({ idx, nome: n.nome }));
    return meus.concat(outros);
  }
  // textura do lutador (desenhada uma vez por marido; a segunda cor é para quando os dois escolhem o mesmo)
  function texLutador(scene, idx, outraCor, sunga) {
    const chave = `lutador_${idx}${outraCor ? '_b' : ''}${sunga ? '_s' : ''}`;
    if (!scene.textures.exists(chave) && window.Lutadores) {
      const v = CONFIG.noivos[idx].visual;
      if (sunga) Lutadores.registrar(scene, chave, v, { sunga: Lutadores.sungaDe(v, idx, outraCor) });
      else Lutadores.registrar(scene, chave, outraCor ? Lutadores.trocarCor(v) : v);
    }
    return scene.textures.exists(chave) ? chave : null;
  }
  const quadro = (nome, i) => {
    const p = window.Lutadores ? Lutadores.POSES[nome] : 0;
    if (Array.isArray(p)) return p[(i || 0) % p.length];
    return p == null ? 0 : p;
  };
  // folhas de efeitos: carregadas como imagem no Boot; aqui viram quadros (n quadros lado a lado)
  function folha(scene, chave, n) {
    if (scene.textures.exists(chave)) return true;
    if (!scene.textures.exists(chave + '_img')) return false;
    const img = scene.textures.get(chave + '_img').getSourceImage();
    scene.textures.addSpriteSheet(chave, img, { frameWidth: Math.floor(img.width / n), frameHeight: img.height });
    return true;
  }
  // nomes e desenhos dos especiais, do Duelo (cada marido tem os seus)
  function especiaisDe(nome) {
    const gs = window.DueloRegras ? DueloRegras.golpesDe(nome) : [];
    const por = (tipo) => gs.find((g) => g.tipo === tipo) || {};
    const cert = por('certeiro'), forte = por('forte'), efeito = por('efeito'), esp = por('especial');
    const item = cert.item || forte.item || (forte.itens && forte.itens[0]) || 'coracao';
    const proprio = R.assinaturaDe(nome); // o golpe que só ele tem
    const des = (g) => ({ itens: g.itens || (g.item ? [g.item] : []), sinal: g.sinal || '★' });
    return {
      projetil: cert.nome || 'ARREMESSO!', item,
      desenhos: { investida: des(forte), subida: des(efeito), super: des(esp), [proprio.golpe]: { itens: proprio.itens, sinal: '★' } },
      proprio, [proprio.golpe]: proprio.nome, trofeu: window.DueloRegras && DueloRegras.TROFEUS[nome],
      investida: forte.nome || 'INVESTIDA!', subida: efeito.nome || 'GOLPE PRA CIMA!', super: esp.nome || 'SUPER!',
    };
  }
  // o comando como aparece para quem olha para a esquerda (as setas trocam de lado)
  const VIRA = { '←': '→', '→': '←', '↙': '↘', '↘': '↙' };
  const paraLado = (s, lado) => (lado > 0 ? s : s.replace(/[←→↙↘]/g, (c) => VIRA[c]));
  // a lista de golpes de um lutador: [nome, comando]
  const listaDe = (e) => [
    [e.proprio.nome, e.proprio.comando, true], [e.projetil, '↓ ↘ → + A'], [e.subida, '→ ↓ ↘ + A'], [e.investida, '↓ ↙ ← + B'],
    [e.super, '↓ ↘ → ↓ ↘ → + A (SUPER cheio)'], ['AGARRÃO', 'A + B, colado no rival'],
  ];
  // letreiro grande com degradê (ROUND 1, LUTEM!, K.O.!)
  function letreiro(scene, s, tam, cores) {
    const t = txt(scene, W / 2, H / 2 - 70, s, tam || 40, '#ffffff', { pixel: true, stroke: '#1a1020', strokeThickness: 10, align: 'center' }).setOrigin(0.5).setDepth(80);
    const ctx = t.context;
    const grad = ctx.createLinearGradient(0, 0, 0, t.height);
    const [a, b] = cores || ['#fff27a', '#ff6a2a'];
    grad.addColorStop(0.2, a); grad.addColorStop(0.85, b);
    t.setFill(grad);
    return t;
  }

  // ================================================================ escolha
  class Escolha extends Phaser.Scene {
    constructor() { super('luta'); }
    create() {
      this.cameras.main.setBackgroundColor('#1a1020');
      this.ops = [opcoes(0), opcoes(1)];
      if (!Escolha.ultimo) Escolha.ultimo = { idx: [0, Math.min(1, this.ops[1].length - 1)], cenario: 0 };
      this.idx = Escolha.ultimo.idx.map((i, t) => Math.min(i, this.ops[t].length - 1));
      this.cenario = Escolha.ultimo.cenario; // -1 = sorteado
      this.pronto = [false, false];
      this.leaving = false;
      for (const k of ['luta_cenarios_mini']) folha(this, k, CENARIOS.length);

      txt(this, W / 2, 30, 'RINGUE DOS MARIDOS', 22, '#ffd6a0', { pixel: true, stroke: '#702010', strokeThickness: 8 }).setOrigin(0.5);
      txt(this, W / 2, 66, 'Cada time escolhe o seu lutador', 26, '#ffffff').setOrigin(0.5);
      this.cols = [0, 1].map((t) => {
        const x = t === 0 ? W * 0.25 : W * 0.75;
        txt(this, x, 98, NOME(t).toUpperCase(), 14, COR(t), { pixel: true }).setOrigin(0.5);
        const chao = this.add.ellipse(x, 330, 150, 26, 0x000000, 0.35);
        const spr = this.add.sprite(x, 336, '__DEFAULT').setOrigin(0.5, 1).setScale(ESC_LUT).setFlipX(t === 1);
        const nome = txt(this, x, 344, '', 28, '#ffffff').setOrigin(0.5, 0);
        const status = txt(this, x, 374, '', 24, '#9ee6a0').setOrigin(0.5, 0);
        const golpe = txt(this, x, 420, '', 12, COR(t), { pixel: true }).setOrigin(0.5);
        const comando = txt(this, x, 446, '', 26, '#fff27a').setOrigin(0.5);
        return { x, spr, nome, status, chao, golpe, comando };
      });
      txt(this, W / 2, 230, 'VS', 30, '#ff6a2a', { pixel: true, stroke: '#1a1020', strokeThickness: 8 }).setOrigin(0.5);
      // cenário
      this.mini = this.textures.exists('luta_cenarios_mini') ? this.add.image(W / 2, 440, 'luta_cenarios_mini', 0).setScale(1.6) : null;
      if (this.mini) this.moldura = this.add.rectangle(W / 2, 440, 80 * 1.6 + 6, 45 * 1.6 + 6).setStrokeStyle(3, 0xffd6a0);
      this.cenTxt = txt(this, W / 2, 490, '', 24, '#fff27a').setOrigin(0.5);
      this.msg = txt(this, W / 2, 404, '', 22, '#ffb0c8', { stroke: '#1a1020', strokeThickness: 8 }).setOrigin(0.5).setDepth(20);
      txt(this, W / 2, 522, 'Cima/baixo: lutador  •  Esq./dir.: cenário  •  A: pronto  •  B: voltar', 20, '#a89ac0').setOrigin(0.5);
      this.since = this.time.now + 300;
      this.atualizar();
      Music.play(this, 'musica_titulo');
    }
    atualizar() {
      const mesmo = this.ops[0][this.idx[0]].idx === this.ops[1][this.idx[1]].idx;
      for (const t of [0, 1]) {
        const c = this.cols[t], op = this.ops[t][this.idx[t]];
        const tex = texLutador(this, op.idx, t === 1 && mesmo, !!(CENARIOS[this.cenario] || {}).sunga); // já aparece vestido para o cenário
        if (tex) c.spr.setTexture(tex, quadro('parado', 0));
        c.nome.setText(op.nome);
        const proprio = R.assinaturaDe(op.nome);
        c.golpe.setText(proprio.nome);
        c.comando.setText(paraLado(proprio.comando, t === 0 ? 1 : -1));
        c.status.setText(this.pronto[t] ? '✔ Pronto!' : '▲ ▼  e  A quando estiver pronto').setColor(this.pronto[t] ? '#9ee6a0' : '#a89ac0');
      }
      const cen = CENARIOS[this.cenario];
      this.cenTxt.setText(`CENÁRIO:  ◀ ${cen ? cen.nome : 'Sorteado'} ▶`);
      if (this.mini) { this.mini.setVisible(!!cen); if (cen) this.mini.setFrame(this.cenario); }
    }
    largar() {
      this.leaving = true;
      Escolha.ultimo = { idx: this.idx.slice(), cenario: this.cenario };
      const cen = this.cenario >= 0 ? this.cenario : Math.floor(Math.random() * CENARIOS.length);
      this.scene.start('luta-ringue', { quem: [0, 1].map((t) => this.ops[t][this.idx[t]]), cenario: cen });
    }
    update(time) {
      if (this.leaving || time < this.since) return;
      // pose de guarda respirando
      const q = Math.floor(time / 160) % 4;
      for (const c of this.cols) if (c.spr.texture.key !== '__DEFAULT') c.spr.setFrame(quadro('parado', q));
      if (Input.keyTapped('Escape')) { this.leaving = true; this.scene.start(Torneio.volta()); return; }
      if (Input.anyJustDown('start') || Input.keyTapped('Digit1') || Input.keyTapped('Digit2')) {
        if (this.pronto[0] && this.pronto[1]) { this.largar(); return; }
        this.msg.setText('Cada time aperta A quando estiver pronto');
      }
      let mudou = false;
      const nc = CENARIOS.length + 1; // + sorteado
      for (const t of [0, 1]) {
        const inp = Input.teams[t];
        const n = this.ops[t].length;
        if (!this.pronto[t]) {
          if (inp.menu('up', time)) { this.idx[t] = (this.idx[t] + n - 1) % n; mudou = true; }
          else if (inp.menu('down', time)) { this.idx[t] = (this.idx[t] + 1) % n; mudou = true; }
        }
        if (inp.menu('left', time)) { this.cenario = ((this.cenario + 1 + nc - 1) % nc) - 1; mudou = true; }
        else if (inp.menu('right', time)) { this.cenario = ((this.cenario + 1 + 1) % nc) - 1; mudou = true; }
        if (inp.justDown('a') && !this.pronto[t]) {
          this.pronto[t] = true; mudou = true;
          Input.rumble(t, 150, 0.5);
          sfx(this, ['sfx_soco', 'sfx_golpe'], 0.5);
          this.tweens.add({ targets: this.cols[t].spr, y: 320, duration: 120, yoyo: true });
        } else if (inp.justDown('b')) {
          if (this.pronto[t]) { this.pronto[t] = false; mudou = true; }
          else if (!this.pronto[1 - t]) { this.leaving = true; this.scene.start(Torneio.volta()); return; }
        }
      }
      if (mudou) { this.msg.setText(''); this.atualizar(); }
      if (this.pronto[0] && this.pronto[1]) this.largar();
    }
  }

  // ================================================================ ringue
  class Ringue extends Phaser.Scene {
    constructor() { super('luta-ringue'); }
    create(data) {
      this.dados = data;
      this.est = R.nova({ assinaturas: data.quem.map((x) => R.assinaturaDe(x.nome).golpe) });
      this.acc = 0;
      this.menu = null;
      this.pausado = false;
      this.acabou = false;
      this.lento = 0;
      this.avisos = [];
      this.perfeito = false;
      this.agito = 0;
      this.time.paused = false;
      this.tweens.resumeAll();
      this.cameras.main.setBackgroundColor('#000000');
      const cen = CENARIOS[data.cenario] || CENARIOS[0];
      this.cen = cen;
      for (const [k, n] of [['luta_faisca', 4], ['luta_defesa', 4], ['luta_poeira', 4], ['luta_aura', 4], ['luta_energia', 4], ['luta_onda', 4], ['luta_espuma', 4], ['luta_torcida', 2]]) folha(this, k, n);
      for (const k of ['luta_faisca', 'luta_defesa', 'luta_poeira', 'luta_aura', 'luta_energia', 'luta_onda']) {
        const laco = ['luta_aura', 'luta_energia', 'luta_onda'].includes(k);
        if (this.textures.exists(k) && !this.anims.exists(k)) this.anims.create({ key: k, frames: this.anims.generateFrameNumbers(k, { start: 0, end: 3 }), frameRate: laco ? 14 : 22, repeat: laco ? -1 : 0 });
      }
      // cenário e torcida
      const fundo = 'luta_cenario_' + cen.id;
      if (this.textures.exists(fundo)) {
        this.add.image(W / 2, H / 2, fundo).setScale(ESCALA * 1.06); // atrás e maior: a borda não fica preta quando a câmera treme
        this.add.image(0, 0, fundo).setOrigin(0).setScale(ESCALA);
      }
      else this.add.rectangle(W / 2, H / 2, W, H, 0x2a2040);
      this.torcida = cen.torcida && this.textures.exists('luta_torcida') ? this.add.image(0, 150 * ESCALA, 'luta_torcida', 0).setOrigin(0, 1).setScale(ESCALA) : null;
      this.escuro = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0).setDepth(5);

      // lutadores
      const mesmo = this.mesmo = data.quem[0].idx === data.quem[1].idx;
      this.esp = [0, 1].map((t) => especiaisDe(data.quem[t].nome));
      this.spr = [0, 1].map((t) => {
        const tex = texLutador(this, data.quem[t].idx, t === 1 && mesmo, !!cen.sunga);
        const sombra = this.add.ellipse(0, R.CHAO, 130, 22, 0x000000, 0.35).setDepth(6);
        const aura = this.textures.exists('luta_aura') ? this.add.sprite(0, R.CHAO, 'luta_aura').setOrigin(0.5, 1).setScale(ESCALA * 1.1).setDepth(7).setVisible(false).setAlpha(0.8) : null;
        const s = tex ? this.add.sprite(0, R.CHAO, tex, 0).setOrigin(0.5, 1).setScale(ESC_LUT).setDepth(8)
          : this.add.rectangle(0, R.CHAO, 70, 220, corInt(t)).setOrigin(0.5, 1).setDepth(8);
        const marca = this.add.triangle(0, 0, 0, 0, 26, 0, 13, 17, corInt(t)).setStrokeStyle(4, 0x1a1020).setDepth(9);
        return { s, sombra, aura, marca, tex };
      });
      this.projSpr = new Map();
      this.adereco = [null, null]; // o desenho do especial em andamento (ou o troféu de quem venceu) de cada um

      this.hud();
      this.since = this.time.now + 200;
      Music.silence && Music.silence();
      Music.play(this, 'musica_batalha');
      this.desenhar();
    }

    // ---------------------------------------------------------------- painel (vida, relógio, super)
    hud() {
      this.barras = this.add.graphics().setDepth(60);
      this.nomes = [0, 1].map((t) => txt(this, t === 0 ? 52 : W - 52, 44, this.dados.quem[t].nome.toUpperCase(), 13, '#ffffff', { pixel: true, stroke: '#1a1020', strokeThickness: 5 }).setOrigin(t === 0 ? 0 : 1, 0).setDepth(61));
      this.rounds = [0, 1].map((t) => txt(this, t === 0 ? 432 : W - 432, 44, '', 16, '#fff27a', { pixel: true, stroke: '#1a1020', strokeThickness: 5 }).setOrigin(t === 0 ? 1 : 0, 0).setDepth(61));
      this.times = [0, 1].map((t) => txt(this, t === 0 ? 14 : W - 14, 14, t === 0 ? 'A' : 'B', 16, COR(t), { pixel: true, stroke: '#1a1020', strokeThickness: 6 }).setOrigin(t === 0 ? 0 : 1, 0).setDepth(61));
      this.dicas = [0, 1].map((t) => txt(this, t === 0 ? 52 : W - 52, 64, '', 20, '#ffffff', { stroke: '#1a1020', strokeThickness: 5 }).setOrigin(t === 0 ? 0 : 1, 0).setDepth(61).setAlpha(0.9)); // o comando do golpe próprio
      this.ko = txt(this, W / 2, 24, 'KO', 15, '#d02a2a', { pixel: true, backgroundColor: '#fff6e0', padding: { x: 5, y: 4 } }).setOrigin(0.5).setDepth(62);
      this.relogio = txt(this, W / 2, 46, '99', 26, '#ffb060', { pixel: true, stroke: '#1a1020', strokeThickness: 7 }).setOrigin(0.5, 0).setDepth(61);
      this.superTxt = [0, 1].map((t) => txt(this, t === 0 ? 24 : W - 24, H - 30, 'SUPER', 11, '#ffffff', { pixel: true, stroke: '#1a1020', strokeThickness: 4 }).setOrigin(t === 0 ? 0 : 1, 0.5).setDepth(61));
      this.combo = [0, 1].map((t) => txt(this, t === 0 ? 30 : W - 30, 150, '', 18, '#fff27a', { pixel: true, stroke: '#1a1020', strokeThickness: 6, align: t === 0 ? 'left' : 'right' }).setOrigin(t === 0 ? 0 : 1, 0).setDepth(61).setAlpha(0));
    }
    desenharHud() {
      const g = this.barras.clear(), est = this.est;
      const bw = 380, bh = 22, y = 14;
      est.lutadores.forEach((f, t) => {
        const x0 = t === 0 ? 50 : W - 50 - bw;
        g.fillStyle(0x1a1020, 1).fillRect(x0 - 3, y - 3, bw + 6, bh + 6);
        g.fillStyle(0xb02020, 1).fillRect(x0, y, bw, bh);
        const vv = bw * f.vidaVermelha / R.VIDA, v = bw * f.vida / R.VIDA;
        // a vida acaba do lado do meio (perto do KO)
        g.fillStyle(0xff8a30, 1).fillRect(t === 0 ? x0 : x0 + bw - vv, y, vv, bh);
        const perigo = f.vida < R.VIDA * 0.25 && Math.floor(this.time.now / 200) % 2;
        g.fillStyle(perigo ? 0xfff6c0 : 0xffe040, 1).fillRect(t === 0 ? x0 : x0 + bw - v, y, v, bh);
        g.fillStyle(0xffffff, 0.35).fillRect(t === 0 ? x0 : x0 + bw - v, y + 2, v, 4);
        g.lineStyle(2, corInt(t), 1).strokeRect(x0 - 3, y - 3, bw + 6, bh + 6);
        // super
        const sw = 200, sx = t === 0 ? 96 : W - 96 - sw, sy = H - 38;
        const cheio = f.super >= R.SUPER;
        g.fillStyle(0x1a1020, 0.9).fillRect(sx - 2, sy - 2, sw + 4, 16);
        g.fillStyle(cheio ? (Math.floor(this.time.now / 120) % 2 ? 0x7af0ff : 0xffffff) : 0x3a8ad0, 1).fillRect(t === 0 ? sx : sx + sw - sw * f.super / R.SUPER, sy, sw * f.super / R.SUPER, 12);
        this.superTxt[t].setColor(cheio ? '#7af0ff' : '#ffffff').setText(cheio ? 'SUPER!' : 'SUPER');
        this.rounds[t].setText('★'.repeat(f.rounds));
        if (this.dicas[t].lado !== f.lado) { this.dicas[t].lado = f.lado; this.dicas[t].setText(paraLado(this.esp[t].proprio.comando, f.lado)); } // vira com o lutador
      });
      this.relogio.setText(String(Math.ceil(est.relogio / R.FPS)).padStart(2, '0'));
    }

    // ---------------------------------------------------------------- avisos grandes
    anunciar(s, ms, cores, tam) {
      for (const a of this.avisos) a.destroy();
      const t = letreiro(this, s, tam, cores).setScale(1.6).setAlpha(0);
      this.avisos = [t];
      this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 220, ease: 'Back.easeOut' });
      this.tweens.add({ targets: t, alpha: 0, delay: ms || 1200, duration: 250, onComplete: () => t.destroy() });
      return t;
    }
    nomeGolpe(t, s) {
      const f = this.est.lutadores[t];
      const n = txt(this, f.x, R.CHAO - 270, s, 14, COR(t), { pixel: true, stroke: '#1a1020', strokeThickness: 6, align: 'center' }).setOrigin(0.5).setDepth(70);
      n.x = Math.max(n.width / 2 + 8, Math.min(W - n.width / 2 - 8, n.x));
      this.tweens.add({ targets: n, y: n.y - 30, alpha: 0, delay: 700, duration: 500, onComplete: () => n.destroy() });
    }
    efeito(chave, x, y, escala, flip) {
      if (!this.textures.exists(chave)) return;
      const e = this.add.sprite(x, y, chave).setScale(escala || ESCALA).setDepth(20).setFlipX(!!flip);
      e.play(chave);
      e.once('animationcomplete', () => e.destroy());
    }

    // ---------------------------------------------------------------- eventos das regras
    tratar(ev) {
      for (const e of ev) {
        switch (e.tipo) {
          case 'round':
            sfx(this, ['sfx_round', 'jingle_encontro'], 0.7);
            this.anunciar(`ROUND ${e.round}`, 1300, null, 44);
            break;
          case 'lutem': this.anunciar('LUTEM!', 700, ['#ffffff', '#ff4a4a'], 48); break;
          case 'whoosh': sfx(this, 'sfx_whoosh', 0.35); break;
          case 'pulo': break;
          case 'poeira': this.efeito('luta_poeira', e.x, e.y - 20, ESCALA); break;
          case 'queda':
            this.efeito('luta_poeira', e.x, e.y - 20, ESCALA * 1.4);
            this.cameras.main.shake(140, 0.006);
            break;
          case 'especial':
            this.nomeGolpe(e.t, this.esp[e.t][e.golpe] || '');
            this.porAdereco(e.t, e.golpe);
            sfx(this, ['sfx_especial', 'sfx_magia'], 0.5);
            break;
          case 'super':
            this.escuro.setFillStyle(0x000000, 0.6);
            this.tweens.add({ targets: this.escuro, fillAlpha: 0, delay: 650, duration: 200 });
            this.cameras.main.flash(120, 255, 255, 255);
            sfx(this, ['sfx_especial', 'sfx_magia'], 0.8);
            Input.rumble(e.t, 400, 0.6);
            break;
          case 'projetil': sfx(this, ['sfx_especial', 'sfx_magia'], 0.4); break;
          case 'acerto': {
            this.efeito('luta_faisca', e.x, e.y, ESCALA * (e.forte ? 1.4 : 1), e.t === 1);
            sfx(this, e.forte ? ['sfx_chute', 'sfx_golpe'] : ['sfx_soco', 'sfx_golpe'], e.forte ? 0.8 : 0.6);
            if (e.forte) this.cameras.main.shake(120, 0.008);
            Input.rumble(e.alvo, e.forte ? 220 : 110, e.forte ? 0.9 : 0.5);
            if (e.combo > 1) this.mostrarCombo(e.t, e.combo);
            if (e.contra) this.nomeGolpe(e.t, 'CONTRA-ATAQUE!');
            if (this.torcida) this.agito = this.time.now + 900;
            break;
          }
          case 'defesa':
            this.efeito('luta_defesa', e.x, e.y, ESCALA, e.t === 1);
            sfx(this, ['sfx_defesa', 'sfx_passo'], 0.6);
            Input.rumble(e.alvo, 60, 0.3);
            break;
          case 'choque': this.efeito('luta_faisca', e.x, e.y, ESCALA * 1.2); sfx(this, ['sfx_chute', 'sfx_golpe'], 0.6); break;
          case 'reaparece':
            this.efeito('luta_poeira', e.x, e.y - 100, ESCALA * 1.6);
            sfx(this, ['sfx_whoosh', 'sfx_passo'], 0.7);
            break;
          case 'agarrou': {
            sfx(this, ['sfx_whoosh', 'sfx_passo'], 0.6);
            if (e.semEscape) { Input.rumble(1 - e.t, 350, 0.9); break; }
            // quem foi agarrado tem uma fração de segundo para escapar: a tela avisa
            const v = this.est.lutadores[1 - e.t];
            const aviso = txt(this, v.x, R.CHAO - 290, 'A + B!', 22, '#ffffff', { pixel: true, stroke: COR(1 - e.t), strokeThickness: 8 }).setOrigin(0.5).setDepth(85);
            this.tweens.add({ targets: aviso, scale: 1.25, duration: 90, yoyo: true, repeat: 1 });
            this.time.delayedCall(Math.round(R.ESCAPE * PASSO_MS), () => aviso.destroy());
            Input.rumble(1 - e.t, 200, 0.7);
            break;
          }
          case 'escapou':
            this.efeito('luta_defesa', e.x, e.y, ESCALA);
            sfx(this, ['sfx_defesa', 'sfx_passo'], 0.7);
            this.nomeGolpe(e.t, 'ESCAPOU!');
            break;
          case 'ko':
            sfx(this, ['sfx_ko', 'sfx_golpe'], 0.9);
            this.cameras.main.shake(400, 0.012);
            this.cameras.main.flash(200, 255, 255, 255);
            this.lento = 90; // câmera lenta no K.O.
            this.anunciar('K.O.', 1800, ['#ffffff', '#ff3030'], 60);
            this.time.delayedCall(1900, () => this.resultadoRound());
            break;
          case 'tempo':
            this.anunciar('TEMPO!', 1500, null, 50);
            this.time.delayedCall(1600, () => this.resultadoRound());
            break;
          case 'perfeito': this.perfeito = true; break; // aparece depois de quem venceu o round
          case 'fim': this.fim(e.vencedor); break;
        }
      }
    }
    resultadoRound() {
      if (this.acabou) return;
      const v = this.est.vencedorRound;
      if (v == null) return;
      if (v === -1) this.anunciar('EMPATE!', 1300, ['#ffffff', '#c0c0c0'], 40);
      else this.anunciar(`${this.dados.quem[v].nome.toUpperCase()}\nVENCE O ROUND`, 1300, [COR(v), '#ffffff'], 30);
      if (this.perfeito) { this.perfeito = false; this.time.delayedCall(1500, () => { if (!this.acabou) this.anunciar('PERFEITO!', 1000, ['#ffffff', '#40c0ff'], 44); }); }
    }
    mostrarCombo(t, n) {
      const c = this.combo[t];
      c.setText(`${n} GOLPES!`).setAlpha(1).setScale(1.3);
      this.tweens.killTweensOf(c);
      this.tweens.add({ targets: c, scale: 1, duration: 150 });
      this.tweens.add({ targets: c, alpha: 0, delay: 1100, duration: 300 });
    }

    // ---------------------------------------------------------------- o desenho de cada especial
    // investida: o golpe forte vai junto (os gatos correm, a gravata gira); subida: o golpe de efeito
    // sobe com o punho; super: o especial gira em volta; vitoria: o troféu na mão levantada
    porAdereco(t, golpe) {
      this.tirarAdereco(t);
      const E = this.esp[t], d = E.desenhos[golpe];
      const nomes = golpe === 'vitoria' ? (E.trofeu ? [E.trofeu] : []) : d ? d.itens : [];
      if (golpe !== 'vitoria' && !d) return; // o projétil já tem o desenho dele
      if (d && golpe === this.esp[t].proprio.golpe) { this.adereco[t] = { golpe, os: this.porProprio(golpe, nomes.filter((k) => this.textures.exists(k)), t), proprio: true }; return; }
      const img = (k) => this.add.image(-99, -99, k).setScale(golpe === 'investida' && nomes.length > 1 ? 3 : 4).setDepth(12);
      let os = nomes.filter((k) => this.textures.exists(k)).map(img);
      if (golpe === 'super' && os.length) os = os.concat([img(nomes[0]), img(nomes[0])]);
      if (!os.length && d) for (let i = 0; i < (golpe === 'super' ? 3 : 1); i++) os.push(txt(this, -99, -99, d.sinal, 24, COR(t), { pixel: true, stroke: '#1a1020', strokeThickness: 8 }).setOrigin(0.5).setDepth(12));
      if (os.length) this.adereco[t] = { golpe, os };
    }
    tirarAdereco(t) {
      if (this.adereco[t]) this.adereco[t].os.forEach((o) => o.destroy());
      this.adereco[t] = null;
    }
    moverAdereco(f, t, i) {
      let a = this.adereco[t];
      if (f.estado === 'vitoria' && !a && this.esp[t].trofeu) { this.porAdereco(t, 'vitoria'); a = this.adereco[t]; }
      if (!a) return;
      const g = f.estado === 'agarrando' ? f.preso : f.estado === 'golpe' ? f.golpe : null;
      if (a.golpe === 'vitoria' ? f.estado !== 'vitoria' : !(g && g.nome === a.golpe)) { this.tirarAdereco(t); return; }
      if (a.proprio) { this.moverProprio(f, t, a, g); return; }
      const L = f.lado, q = this.est.q, n = a.os.length;
      a.os.forEach((o, k) => {
        if (o.type === 'Image') o.setFlipX(L < 0); // o Text também tem setFlipX, e "HÃ?" saía espelhado
        if (a.golpe === 'investida' && n > 1) o.setPosition(f.x + L * (96 - k * 62), R.CHAO - 24 - Math.abs(Math.sin(q / 4 + k)) * 22);
        else if (a.golpe === 'investida') o.setPosition(f.x + L * 86, f.y - 150).setAngle(L * q * 18);
        else if (a.golpe === 'subida') o.setPosition(f.x + L * 48, f.y - 268).setAngle(Math.sin(q / 3) * 14);
        else if (a.golpe === 'vitoria') o.setPosition(f.x - L * (i ? 24 : 27), f.y - (i ? 236 : 258)).setAngle(-L * (i ? 14 : 4));
        else { const g = q / 7 + (k * Math.PI * 2) / n; o.setPosition(f.x + Math.cos(g) * 92, f.y - 130 + Math.sin(g) * 26).setDepth(Math.sin(g) > 0 ? 12 : 7); }
      });
    }

    // ---------------------------------------------------------------- golpes próprios
    porProprio(golpe, itens, t) {
      const img = (k, esc, prof) => this.add.image(-199, -199, k).setScale(esc).setDepth(prof);
      const tem = (k) => this.textures.exists(k);
      if (golpe === 'surfe') return [tem('luta_onda') ? this.add.sprite(-199, -199, 'luta_onda').setScale(ESCALA + 0.6).setDepth(7).play('luta_onda') : null, ...itens.map((k) => img(k, 6, 8))].filter(Boolean);
      if (golpe === 'espuma') return [...itens.map((k) => img(k, 4, 12)), ...(tem('luta_espuma') ? Array.from({ length: 16 }, () => img('luta_espuma', 3, 11).setVisible(false)) : [])];
      if (golpe === 'martelo') return itens.length ? [0, 1, 2].map(() => img(itens[0], 4, 12)) : [];
      if (golpe === 'mortal') return [this.add.graphics().setDepth(7)];
      if (golpe === 'ciclo') return itens.length ? [0, 1, 2].map(() => img(itens[0], 3, 12)) : [];
      if (golpe === 'cortada') return itens.slice(0, 1).map((k) => img(k, 4, 12));
      return itens.map((k) => img(k, 3, 12)); // as cartas do truque
    }
    // cada um com o seu movimento; q: quadros do golpe
    moverProprio(f, t, a, g) {
      const L = f.lado, q = f.gq, os = a.os, ativo = q > g.ini && q <= g.ini + g.ativo;
      switch (a.golpe) {
        case 'surfe': {
          const k = Math.min(1, q / g.ini), solta = q > g.ini + g.ativo;
          os.forEach((o) => {
            if (o.type === 'Sprite') o.setFlipX(L < 0).setPosition(f.x - L * 34, R.CHAO + 10 - 62 * k).setAlpha(solta ? Math.max(0, 1 - (q - g.ini - g.ativo) / 14) : k);
            else o.setAngle(L * 78).setPosition(f.x + L * 8, R.CHAO - 10 - (solta ? 0 : 26 * k)).setVisible(!solta);
          });
          break;
        }
        case 'espuma': {
          const n = os.length - 16;
          if (n > 0) os[0].setPosition(f.x + L * 62, f.y - 150).setAngle(L * (q <= g.ini ? 20 + Math.sin(q * 1.4) * 24 : 92));
          os.slice(Math.max(0, n)).forEach((o, k) => {
            const p = ((q * 0.055 + k / 16) % 1), alc = Math.min(1, (q - g.ini) / 6); // sai do gargalo e se espalha
            o.setVisible(ativo).setPosition(f.x + L * (88 + 150 * p * alc), f.y - 152 + Math.sin(k * 2.4 + q / 5) * 44 * p + 26 * p * p).setFrame(p > 0.92 ? 3 : p > 0.45 ? 2 : p > 0.15 ? 1 : 0).setScale(2 + p * 2.2);
          });
          break;
        }
        case 'martelo':
          os.forEach((o, k) => {
            const b = ((q + k * 3) % 9) / 9; // desce batendo, um depois do outro
            o.setVisible(q <= g.ini + g.ativo).setFlipX(L < 0).setPosition(f.x + L * (62 + k * 22), f.y - 214 + k * 24 + b * 64).setAngle(L * (-60 + b * 150)).setAlpha(0.65 + 0.35 * b);
          });
          break;
        case 'mortal': {
          const gd = os[0].clear();
          if (!ativo) break;
          const ang = this.giro(f), cy = f.y - 112;
          for (let k = 0; k < 9; k++) { // o rastro neon do pé
            const an = Math.PI / 2 * L * 0.1 + (ang * Math.PI) / 180 + L * k * 0.17 + (L > 0 ? 0 : Math.PI);
            gd.fillStyle(k % 2 ? 0xb8ff3a : 0xfff27a, 0.9 - k * 0.09).fillCircle(f.x + Math.cos(an) * 106, cy + Math.sin(an) * 106, 15 - k * 1.3);
          }
          break;
        }
        case 'cortada': // joga a bola para cima e bate; daí em diante ela é o projétil
          os.forEach((o) => o.setVisible(q <= g.ini).setPosition(f.x + L * 62, f.y - 236 - Math.sin((Math.PI * Math.min(q, g.ini)) / g.ini) * 90).setAngle(q * 14));
          break;
        case 'ciclo': {
          const roda = f.estado === 'agarrando' && f.q <= R.ESCAPE;
          os.forEach((o, k) => { const an = this.est.q / 3 + (k * Math.PI * 2) / 3; o.setVisible(roda).setPosition(f.x + L * 40 + Math.cos(an) * 84, f.y - 130 - this.altura(f) + Math.sin(an) * 40).setAngle(this.est.q * 20); });
          break;
        }
        case 'sumico': { // as cartas se abrem quando ele some e fecham onde ele reaparece
          const [s0, s1] = g.some, p = q < s0 ? q / s0 : q < s1 ? 1 + (q - s0) / 5 : Math.max(0, 2.4 - (q - s1) / 4);
          os.forEach((o, k) => { const an = q / 4 + (k * Math.PI * 2) / os.length; o.setVisible(p > 0 && !(q > s0 + 8 && q < s1)).setPosition(f.x + Math.cos(an) * 34 * p, f.y - 125 + Math.sin(an) * 40 * p).setAngle(q * 22 + k * 40); });
          break;
        }
      }
    }
    // o corpo nos golpes próprios: ângulo do mortal, altura do pilão
    giro(f) { const g = f.golpe, k = Math.max(0, Math.min(1, (f.gq - g.ini) / (g.ativo + 5))); return -f.lado * 360 * k; }
    altura(f) { return Math.sin((Math.PI * Math.min(f.q, R.ESCAPE)) / R.ESCAPE) * 120; }
    // ajusta a figura (o) do lutador f; no: o rival
    corpoProprio(f, no, s, sombra) {
      s.setAngle(0).setVisible(true); sombra.setVisible(true);
      const meio = (ang, dy) => { const a = (ang * Math.PI) / 180, h = 112; s.setAngle(ang).setPosition(f.x - Math.sin(a) * h, f.y - h + Math.cos(a) * h - (dy || 0)); }; // gira pelo meio do corpo
      const g = f.estado === 'golpe' ? f.golpe : null;
      if (g && g.nome === 'mortal' && f.gq > g.ini) meio(this.giro(f));
      else if (g && g.nome === 'surfe') { if (f.gq <= g.ini + g.ativo) s.setPosition(f.x, f.y - 34 * Math.min(1, f.gq / g.ini)).setAngle(f.lado * 6); }
      else if (g && g.some && f.gq >= g.some[0] && f.gq < g.some[1]) { s.setVisible(false); sombra.setVisible(false); }
      else if (f.estado === 'agarrando' && f.preso && f.preso.nome === 'ciclo' && f.q <= R.ESCAPE) { s.setPosition(f.x, f.y - this.altura(f)).setFlipX(Math.floor(f.q / 3) % 2 === 0); }
      else if (f.estado === 'agarrado' && no.preso && no.preso.nome === 'ciclo' && no.estado === 'agarrando') {
        const y = this.altura(no), k = Math.min(1, no.q / 6); // de ponta-cabeça, na frente dele
        meio(180 * k, y - 20 * k);
        s.x += (no.x + no.lado * 30 - f.x) * k;
        s.setFlipX(Math.floor(no.q / 3) % 2 === 0);
      }
    }

    // ---------------------------------------------------------------- desenho
    desenhar() {
      const est = this.est;
      // no K.O. a pausa de impacto não corre mais: treme só no impacto, não a queda inteira
      const tremor = est.parada > 0 && (est.fase === 'luta' || (est.fase === 'fimRound' && est.faseQ < 14)) ? (Math.floor(this.time.now / 33) % 2 ? 3 : -3) : 0;
      est.lutadores.forEach((f, t) => {
        const o = this.spr[t];
        const pz = R.pose(est, f);
        this.moverAdereco(f, t, Array.isArray(pz) ? pz[1] : 0);
        const atingido = ['atordoado', 'caindo', 'agarrado'].includes(f.estado);
        o.s.setPosition(f.x + (atingido ? tremor : 0), f.y);
        if (o.tex) {
          const [nome, i] = Array.isArray(pz) ? pz : [pz, 0];
          o.s.setFrame(quadro(nome, i));
          o.s.setFlipX(f.lado < 0);
        }
        // pisca quando está invulnerável levantando
        o.s.setAlpha(f.estado === 'levantando' && Math.floor(est.q / 3) % 2 ? 0.6 : 1);
        this.corpoProprio(f, est.lutadores[1 - t], o.s, o.sombra);
        o.sombra.setPosition(f.x, R.CHAO).setScale(1 - Math.min(0.5, (R.CHAO - f.y) / 400));
        o.marca.setPosition(f.x + f.lado * 14, f.y - (['deitado', 'ko'].includes(f.estado) ? 90 : 252)).setVisible(est.fase === 'intro' || this.mesmo); // de que time é cada um: no começo do round e, com dois iguais, a luta toda
        if (o.aura) {
          const sup = f.estado === 'golpe' && f.golpe && f.golpe.super;
          o.aura.setVisible(!!sup).setPosition(f.x, f.y).setFlipX(f.lado < 0);
          if (sup && !o.aura.anims.isPlaying) o.aura.play('luta_aura');
        }
        // quem está na frente: quem ataca
        o.s.setDepth(f.estado === 'golpe' ? 9 : 8);
      });
      // projéteis
      const vivos = new Set();
      for (const p of est.proj) {
        vivos.add(p);
        let s = this.projSpr.get(p);
        if (!s) {
          const proprio = p.golpe !== 'projetil', item = proprio ? this.esp[p.dono].proprio.itens[0] : this.esp[p.dono].item;
          s = this.textures.exists(item) ? this.add.image(p.x, p.y, item).setScale(ESCALA + 1).setDepth(12)
            : this.add.circle(p.x, p.y, 20, corInt(p.dono)).setDepth(12);
          if (s.setFlipX) s.setFlipX(p.vx < 0);
          s.gira = proprio;
          s.rastro = !proprio && this.anims.exists('luta_energia') ? this.add.sprite(p.x, p.y, 'luta_energia').setScale(ESCALA + 0.6).setFlipX(p.vx < 0).setDepth(11).setAlpha(0.85).play('luta_energia')
            : this.add.ellipse(p.x, p.y, 70, 26, corInt(p.dono), 0.45).setDepth(11);
          this.projSpr.set(p, s);
        }
        s.setPosition(p.x, p.y + (s.gira ? 0 : Math.sin(p.q / 4) * 4));
        if (s.gira) s.setAngle(p.q * 16 * Math.sign(p.vx));
        s.rastro.setPosition(p.x - Math.sign(p.vx) * (s.gira ? 30 : 10), p.y - (s.gira ? p.vy * 3 : 0));
      }
      for (const [p, s] of this.projSpr) if (!vivos.has(p)) { s.rastro.destroy(); s.destroy(); this.projSpr.delete(p); }
      // torcida: pula mais quando alguém apanha
      if (this.torcida) {
        const rapido = this.agito && this.time.now < this.agito;
        this.torcida.setFrame(Math.floor(this.time.now / (rapido ? 140 : 420)) % 2);
      }
      this.desenharHud();
    }

    update(time, delta) {
      if (this.menu) { this.lerMenu(time); return; }
      if (time < this.since) return;
      const est = this.est;
      if (!this.acabou && est.fase !== 'fim' && (Input.keyTapped('Escape') || Input.anyJustDown('start'))) { this.pausar(); return; }
      // quadros fixos de 1/60 s; no K.O., câmera lenta
      this.acc += Math.min(delta, 100) * (this.lento > 0 ? 0.35 : 1);
      let n = 0;
      while (this.acc >= PASSO_MS && n < 5) {
        this.acc -= PASSO_MS; n++;
        if (this.lento > 0) this.lento--;
        const ent = [0, 1].map((t) => {
          const inp = Input.teams[t];
          return { up: inp.isDown('up'), down: inp.isDown('down'), left: inp.isDown('left'), right: inp.isDown('right'), a: inp.isDown('a'), b: inp.isDown('b'), esp: inp.isDown('falar') || inp.isDown('y') };
        });
        this.tratar(R.passo(est, ent));
      }
      this.desenhar();
    }

    // ---------------------------------------------------------------- menus (pausa e fim)
    abrirMenu(titulo, ops, cor, quem, aoEscolher, podeFechar) {
      const c = this.add.container(0, 0).setDepth(100);
      c.add(this.add.rectangle(W / 2, H / 2, W, H, 0x100810, 0.8));
      c.add(txt(this, W / 2, 150, titulo, 28, cor || '#ffd6a0', { pixel: true, stroke: '#202030', strokeThickness: 8, align: 'center' }).setOrigin(0.5));
      const itens = ops.map((s, i) => { const t = txt(this, W / 2 - 180, 240 + i * 56, s, 36, '#ffffff'); c.add(t); return t; });
      const cur = txt(this, 0, 0, '▶', 30, '#ff8fb8'); c.add(cur);
      c.add(txt(this, W / 2, 470, podeFechar ? 'A: escolher   •   B ou Start: continuar' : 'A: escolher', 24, '#a8a0c8').setOrigin(0.5));
      if (podeFechar && quem != null) c.add(txt(this, W / 2, 504, `Pausado pelo ${CONFIG.times[quem].nome}: só ele escolhe (Esc também vale)`, 22, CONFIG.times[quem].cor).setOrigin(0.5));
      this.menu = { c, itens, cur, idx: 0, quem, aoEscolher, podeFechar, since: this.time.now + 300, comPad: quem != null && !!Input.padFor(quem) };
      this.marcar();
    }
    marcar() {
      const m = this.menu, it = m.itens[m.idx];
      m.cur.setPosition(it.x - 34, it.y + it.height / 2 - 16);
      m.itens.forEach((x, i) => x.setColor(i === m.idx ? '#fff27a' : '#ffffff'));
    }
    fecharMenu() { this.menu.c.destroy(); this.menu = null; }
    lerMenu(time) {
      const m = this.menu;
      if (time < m.since) return;
      const quem = G.timesDoMenu(m);
      // na pausa, só quem pausou fecha (Esc sempre vale, para ninguém ficar trancado)
      if (m.podeFechar && (Input.keyTapped('Escape') || quem.some((i) => i.justDown('start') || i.justDown('b')))) { this.fecharMenu(); m.aoEscolher(0); return; }
      for (const inp of quem) {
        if (inp.menu('up', time) && m.idx > 0) { m.idx--; this.marcar(); }
        else if (inp.menu('down', time) && m.idx < m.itens.length - 1) { m.idx++; this.marcar(); }
        if (inp.justDown('a')) { const k = m.idx; this.fecharMenu(); m.aoEscolher(k); return; }
      }
    }
    pausar() {
      this.pausado = true;
      this.sound.pauseAll();
      this.time.paused = true; // letreiros e avisos agendados esperam a pausa acabar
      this.tweens.pauseAll();
      this.menuPausa(G.quemPausou());
    }
    menuPausa(quem) {
      this.abrirMenu('PAUSA', ['Continuar', 'Ver os golpes', 'Escolher de novo', Torneio.rotulo()], '#ffd6a0', quem, (op) => {
        if (op === 1) { this.verGolpes(quem); return; }
        const k = op > 1 ? op - 1 : op; // 0 continua, 1 escolhe de novo, 2 sai (os números de sair())
        this.pausado = false;
        this.time.paused = false; this.tweens.resumeAll();
        if (k === 0) {
          Input.teams.forEach((x) => x.engolir());
          // a luta lê os botões segurados (isDown): o A ou B que fechou a pausa viraria soco ou chute
          this.est.lutadores.forEach((f, t) => { const inp = Input.teams[t]; f.ant = { a: inp.isDown('a'), b: inp.isDown('b'), esp: inp.isDown('falar') || inp.isDown('y') }; });
          this.sound.resumeAll(); this.acc = 0;
        }
        else this.sair(k);
      }, true);
    }
    // a lista de golpes dos dois, com as setas para o lado em que cada um está agora
    verGolpes(quem) {
      this.abrirMenu('GOLPES', ['Voltar'], '#ffd6a0', quem, () => this.menuPausa(quem));
      const m = this.menu, c = m.c;
      m.podeFechar = true; // B, Start ou Esc: também volta à pausa
      m.itens[0].setPosition(W / 2 - 40, 428); this.marcar();
      c.getAt(0).setFillStyle(0x100810, 0.93); c.getAt(1).setY(50); c.getAt(c.length - 1).setText('A ou B: voltar à pausa').setY(484);
      [0, 1].forEach((t) => {
        const x = t === 0 ? 40 : W / 2 + 20, lado = this.est.lutadores[t].lado;
        c.add(txt(this, x, 92, this.dados.quem[t].nome.toUpperCase(), 16, COR(t), { pixel: true }));
        listaDe(this.esp[t]).forEach(([nome, com, dele], i) => {
          c.add(txt(this, x, 126 + i * 48, nome + (dele ? '  ★ só dele' : ''), 11, dele ? '#fff27a' : '#ffffff', { pixel: true }));
          c.add(txt(this, x, 142 + i * 48, paraLado(com, lado), 24, dele ? '#fff27a' : '#d0c8e8'));
        });
      });
    }
    fim(v) {
      if (this.acabou) return;
      this.acabou = true;
      const torneio = window.Torneio && Torneio.ativo;
      if (window.Torneio && v != null) Torneio.vitoria('ringue', v); // empate no torneio: o placar repete o jogo
      this.time.delayedCall(600, () => {
        sfx(this, 'jingle_encontro', 0.7);
        if (v != null) {
          for (let i = 0; i < 40; i++) {
            const r = this.add.rectangle(Phaser.Math.Between(0, W), -20, 8, 14, Phaser.Math.RND.pick([corInt(v), 0xfff27a, 0xffffff, 0xff8a30])).setDepth(89);
            this.tweens.add({ targets: r, y: H + 20, angle: Phaser.Math.Between(-360, 360), duration: Phaser.Math.Between(1800, 3200), delay: Phaser.Math.Between(0, 1200), onComplete: () => r.destroy() });
          }
        }
        const titulo = v == null ? 'EMPATE!' : `${this.dados.quem[v].nome.toUpperCase()}\nVENCEU!`;
        this.anunciar(titulo, 2400, v == null ? ['#ffffff', '#c0c0c0'] : [COR(v), '#ffffff'], 40);
      });
      this.time.delayedCall(3300, () => {
        const titulo = v == null ? 'EMPATE!' : `${NOME(v).toUpperCase()} VENCEU!\n${this.dados.quem[v].nome}`;
        this.abrirMenu(titulo, torneio ? ['Ver o placar do torneio'] : ['Revanche', 'Escolher de novo', 'Voltar aos modos'], v == null ? '#ffffff' : COR(v), v, (k) => this.sair(torneio ? 'torneio' : k));
      });
    }
    sair(k) {
      this.sound.stopAll();
      Music.silence(); // destrói a música (só parar deixava um som sobrando a cada saída)
      const dados = this.dados;
      this.scene.start(k === 'torneio' ? 'torneio-placar' : k === 0 ? 'luta-ringue' : k === 1 ? 'luta' : Torneio.volta(), k === 0 ? dados : undefined);
    }
  }

  if (window.Modos && !Modos.find((x) => x.id === 'ringue')) {
    const i = Modos.findIndex((x) => x.id === 'torneio');
    const m = { id: 'ringue', nome: 'Ringue dos Maridos', desc: 'Luta de videogame:\nsoco, chute e especiais', icone: 'alianca', cena: 'luta', pronto: true };
    if (i >= 0) Modos.splice(i, 0, m); else Modos.push(m);
  }
  window.LutaScenes = [Escolha, Ringue];
})();
