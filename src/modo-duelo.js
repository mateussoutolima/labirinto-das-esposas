// Duelo dos Maridos: os dois times escolhem os seus maridos e lutam, um time por vez, como no
// Pokémon. As regras (golpes, efeitos, turnos) ficam em src/duelo-regras.js; aqui é só a tela:
// a escolha dos maridos (cena 'duelo') e a luta (cena 'duelo-luta').
(function () {
  const { W, H, txt, box, Bar, wait } = G;
  const R = window.DueloRegras;
  const COR = (t) => CONFIG.times[t].cor;
  const NOME = (t) => CONFIG.times[t].nome;
  const corInt = (t) => G.hexToInt(COR(t));

  // retrato em pixel art do marido (o desenho dele, não a foto)
  function retrato(scene, idx) {
    const b = (CONFIG.noivos[idx] || {}).boneco;
    let key = 'noivo_' + (idx % 4);
    if (typeof b === 'string' && scene.textures.exists('noivo_' + b)) key = 'noivo_' + b;
    else if (typeof b === 'number') key = 'noivo_' + ((b - 1) % 4);
    const w = scene.textures.get(key).getSourceImage().width || 32;
    return { key, scale: 192 / w }; // escala para 192 px de largura
  }

  function estrelas(scene) {
    const g = scene.add.graphics();
    for (let i = 0; i < 70; i++) {
      g.fillStyle(Phaser.Display.Color.GetColor(255, 200 + Math.random() * 55, 230), Math.random() * 0.6 + 0.2);
      g.fillRect(Math.random() * W, Math.random() * H, 2, 2);
    }
  }

  function sfx(scene, key, volume) { if (scene.cache.audio.exists(key) && G.somLivre(scene)) scene.sound.play(key, { volume: volume || 0.6 }); }

  // ================================================================ escolha dos maridos
  class Escolha extends Phaser.Scene {
    constructor() { super('duelo'); }
    create() {
      this.cameras.main.setBackgroundColor('#1a1426');
      estrelas(this);
      const n = CONFIG.noivos.length;
      this.porTime = Math.min(3, Math.floor(n / 2));
      this.ordem = Array.from({ length: this.porTime * 2 }, (_, k) => [0, 1, 1, 0][k % 4]); // A, B, B, A, A, B
      this.picks = [[], []];
      this.historico = [];
      // no torneio, cada time escolhe entre os seus (e o coringa)
      this.pode = [0, 1].map((t) => (window.Torneio && Torneio.maridos(t)) || null);
      this.cur = this.pode[0] ? this.pode.map((p) => p[0]) : [0, n - 1];
      this.leaving = false;

      txt(this, W / 2, 34, 'DUELO DOS MARIDOS', 22, '#ffd6e6', { pixel: true, stroke: '#702040', strokeThickness: 7 }).setOrigin(0.5);
      this.banner = txt(this, W / 2, 76, '', 30, '#ffffff').setOrigin(0.5);

      // cartões dos maridos: 3 colunas
      const cols = Math.min(n > 6 ? 4 : 3, n), cw = cols > 3 ? 166 : 196, ch = 176, gx = cols > 3 ? 12 : 16, gy = 14; // com 4 colunas, sobra lugar para os escolhidos dos lados
      const x0 = W / 2 - ((cols - 1) * (cw + gx)) / 2, y0 = 196;
      this.cards = CONFIG.noivos.map((noivo, i) => {
        const x = x0 + (i % cols) * (cw + gx), y = y0 + Math.floor(i / cols) * (ch + gy);
        const bg = this.add.rectangle(x, y, cw, ch, 0x2a2140).setStrokeStyle(3, 0x5a4a80);
        const r = retrato(this, i);
        const img = this.add.image(x, y - 18, r.key).setScale(r.scale * 0.62);
        const nome = txt(this, x, y + 58, noivo.nome.toUpperCase(), 12, '#ffd6e6', { pixel: true }).setOrigin(0.5);
        const tag = txt(this, x, y - ch / 2 + 6, '', 11, '#1a1426', { pixel: true, padding: { x: 6, y: 3 } }).setOrigin(0.5, 0);
        bg.setInteractive({ useHandCursor: true }).on('pointerdown', () => { const t = this.vez(); if (t != null) { this.cur[t] = i; this.escolher(t); } });
        return { bg, img, nome, tag, x, y, w: cw, h: ch };
      });
      // molduras dos cursores de cada time
      this.molduras = [0, 1].map((t) => this.add.rectangle(0, 0, cw + 10, ch + 10).setStrokeStyle(5, corInt(t)).setFillStyle(0, 0));
      // escolhidos de cada lado
      this.lados = [0, 1].map((t) => {
        const x = t === 0 ? 70 : W - 70;
        txt(this, x, 120, NOME(t).toUpperCase(), 12, COR(t), { pixel: true }).setOrigin(0.5);
        return { x, objs: [] };
      });
      this.ajuda = txt(this, W / 2, 524, 'A: escolher   •   B: desfazer   •   Y: ' + this.rotuloY() + '   •   Esc: voltar' + (Torneio.ativo ? ' ao placar' : ' aos modos'), 22, '#8a80a8').setOrigin(0.5);
      this.msg = txt(this, W / 2, 494, '', 24, '#fff27a').setOrigin(0.5);
      this.since = this.time.now + 300;
      this.atualizar();
      Music.play(this, 'musica_titulo');
    }
    vez() { const k = this.picks[0].length + this.picks[1].length; return k < this.ordem.length ? this.ordem[k] : null; }
    escolhido(i) { return this.picks[0].includes(i) ? 0 : this.picks[1].includes(i) ? 1 : -1; }
    escolher(t) {
      const i = this.cur[t];
      if (this.escolhido(i) >= 0) { this.msg.setText(`${CONFIG.noivos[i].nome} já está no ${NOME(this.escolhido(i))}!`); return; }
      if (this.pode[t] && !this.pode[t].includes(i)) { this.msg.setText(`${CONFIG.noivos[i].nome} é do ${NOME(1 - t)} neste torneio!`); return; }
      this.picks[t].push(i);
      this.historico.push(t);
      Input.rumble(t, 120, 0.5);
      sfx(this, 'sfx_magia', 0.4);
      const c = this.cards[i];
      this.tweens.add({ targets: c.img, scale: c.img.scale * 1.15, duration: 120, yoyo: true });
      // o cursor de quem escolheu pula para o próximo livre
      for (const tt of [0, 1]) {
        const livre = this.cards.findIndex((_, k) => this.escolhido(k) < 0 && (!this.pode[tt] || this.pode[tt].includes(k)));
        if (this.escolhido(this.cur[tt]) >= 0 && livre >= 0) this.cur[tt] = livre;
      }
      this.msg.setText('');
      this.atualizar();
    }
    // cada time só desfaz a sua última escolha (com os trios prontos, qualquer um: t = undefined)
    desfazer(t) {
      const ult = this.historico[this.historico.length - 1];
      if (ult == null) { this.voltar(); return; }
      if (t == null) t = ult;
      if (ult !== t) { this.msg.setText(`A última escolha foi do ${NOME(ult)}: só ele pode desfazer.`); return; }
      this.historico.pop();
      const i = this.picks[t].pop();
      this.cur[t] = i;
      this.msg.setText('');
      this.atualizar();
    }
    timesDaFesta() {
      const A = [], B = [];
      if (window.Torneio && Torneio.ativo && Torneio.times) Torneio.times.forEach((v, i) => { const L = v === 1 ? A : v === 2 ? B : null; if (L && L.length < this.porTime) L.push(i); });
      else CONFIG.noivos.forEach((n, i) => { if (n.time === 1) A.push(i); else if (n.time === 2) B.push(i); });
      if (A.length !== this.porTime || B.length !== this.porTime) { this.msg.setText('Os times da festa não fecham aqui.'); return; }
      this.picks = [A, B];
      this.historico = [0, 1, 1, 0, 0, 1].slice(0, this.ordem.length);
      this.msg.setText(Torneio.ativo && Torneio.times ? 'Os times do torneio!' : 'Times da festa!');
      this.atualizar();
    }
    rotuloY() { return Torneio.ativo && Torneio.times ? 'os três do time' : 'times da festa'; }
    voltar() { this.leaving = true; this.scene.start(Torneio.volta()); }
    atualizar() {
      const t = this.vez();
      this.cards.forEach((c, i) => {
        const e = this.escolhido(i);
        c.bg.setFillStyle(e >= 0 ? 0x16111f : 0x2a2140).setStrokeStyle(3, e >= 0 ? corInt(e) : 0x5a4a80);
        const apagado = e >= 0 || (t != null && this.pode[t] && !this.pode[t].includes(i)); // já escolhido, ou do outro time do torneio
        c.img.setAlpha(apagado ? 0.35 : 1);
        c.nome.setAlpha(apagado ? 0.5 : 1);
        c.tag.setText(e >= 0 ? NOME(e).toUpperCase() : '').setBackgroundColor(e >= 0 ? COR(e) : '#00000000');
      });
      this.molduras.forEach((m, tt) => {
        const c = this.cards[this.cur[tt]];
        m.setPosition(c.x + (tt === 0 ? -3 : 3), c.y).setVisible(t === tt);
      });
      for (const tt of [0, 1]) {
        const L = this.lados[tt];
        L.objs.forEach((o) => o.destroy());
        L.objs = this.picks[tt].flatMap((i, k) => {
          const r = retrato(this, i);
          return [this.add.image(L.x, 186 + k * 110, r.key).setScale(r.scale * 0.4),
            txt(this, L.x, 232 + k * 110, CONFIG.noivos[i].nome, 22, '#ffffff').setOrigin(0.5)];
        });
      }
      if (t == null) {
        this.banner.setText('Times prontos! Aperte A para lutar').setColor('#9ee6a0');
        this.ajuda.setText('A: lutar!   •   B: desfazer   •   Esc: voltar' + (Torneio.ativo ? ' ao placar' : ' aos modos'));
      } else {
        const k = this.picks[t].length + 1;
        this.banner.setText(`${NOME(t)} escolhe o ${k}º marido`).setColor(COR(t));
        this.ajuda.setText('A: escolher   •   B: desfazer   •   Y: ' + this.rotuloY() + '   •   Esc: voltar' + (Torneio.ativo ? ' ao placar' : ' aos modos'));
      }
    }
    update(time) {
      if (this.leaving || time < this.since) return;
      if (Input.keyTapped('Escape')) { this.voltar(); return; }
      if (Input.anyJustDown('y') || Input.keyTapped('KeyY')) { this.timesDaFesta(); return; }
      const t = this.vez();
      if (t == null) {
        if (Input.anyJustDown('a') || Input.anyJustDown('start')) { this.leaving = true; this.scene.start('duelo-luta', { times: this.picks.map((p) => p.slice()) }); return; }
        if (Input.anyJustDown('b')) this.desfazer();
        return;
      }
      const inp = Input.teams[t];
      for (const tt of [t, 1 - t]) if (Input.teams[tt].justDown('b')) { this.desfazer(tt); return; }
      const n = this.cards.length, cols = Math.min(n > 6 ? 4 : 3, n);
      let i = this.cur[t];
      if (inp.menu('left', time) && i % cols > 0) i--;
      else if (inp.menu('right', time) && i % cols < cols - 1 && i + 1 < n) i++;
      else if (inp.menu('up', time) && i - cols >= 0) i -= cols;
      else if (inp.menu('down', time) && i + cols < n) i += cols;
      if (i !== this.cur[t]) { this.cur[t] = i; this.msg.setText(''); this.atualizar(); }
      if (inp.justDown('a')) this.escolher(t);
    }
  }

  // ================================================================ luta
  const POS = [{ x: 250, y: 236 }, { x: 710, y: 236 }];
  const BOX_Y = 392;

  class Luta extends Phaser.Scene {
    constructor() { super('duelo-luta'); }
    create(data) {
      this.run = (this.run || 0) + 1; // a cena é reaproveitada: laços antigos param ao ver outro número
      this.times = data.times;
      this.menu = null;
      this.pausa = null;
      this.pularTexto = null;
      this.relogios = [null, null];
      this.bolhas = [null, null];
      this.cameras.main.setBackgroundColor('#1a1426');

      // arena
      const g = this.add.graphics();
      g.fillGradientStyle(0xffe6f0, 0xffe6f0, 0xf8c8dc, 0xf8c8dc, 1).fillRect(0, 0, W, BOX_Y);
      g.fillStyle(0xf0b8cc, 1).fillRect(0, 290, W, BOX_Y - 290);
      for (const p of POS) {
        g.fillStyle(0xd8a0b8, 1).fillEllipse(p.x, p.y + 92, 260, 54);
        g.fillStyle(0xc88aa4, 1).fillEllipse(p.x, p.y + 96, 210, 34);
      }
      txt(this, W / 2, 150, 'VS', 26, '#702040', { pixel: true }).setOrigin(0.5).setAlpha(0.5);

      // estado das regras
      const primeiro = Math.random() < 0.5 ? 0 : 1;
      this.d = R.novoDuelo(this.times, (i) => CONFIG.noivos[i].nome, primeiro);

      this.spr = [0, 1].map((t) => this.add.image(POS[t].x, POS[t].y, '__DEFAULT').setDepth(5));
      this.seta = this.add.triangle(0, 0, 0, 0, 28, 0, 14, 18, 0xffffff).setDepth(6).setVisible(false);
      this.setaY = 0;
      this.infos = [0, 1].map((t) => this.criarInfo(t));
      [0, 1].forEach((t) => this.mostrarLutador(t));

      // caixa de texto
      box(this, 6, BOX_Y + 4, W - 12, H - BOX_Y - 10).setDepth(20);
      this.texto = txt(this, 34, BOX_Y + 26, '', 34, '#202030', { wordWrap: { width: W - 80 }, lineSpacing: 2 }).setDepth(21);
      this.caixaMenu = this.add.container(0, 0).setDepth(30);

      this.since = this.time.now + 300;
      Music.play(this, 'musica_batalha');
      this.laco(this.run, primeiro);
    }

    // ---------------------------------------------------------------- caixas de vida
    criarInfo(t) {
      const x = t === 0 ? 16 : W - 336, y = 16;
      const c = this.add.container(0, 0).setDepth(10);
      c.add(box(this, x, y, 320, 100));
      const nome = txt(this, x + 20, y + 16, '', 13, '#202030', { pixel: true });
      const bar = new Bar(this, x + 70, y + 54, 200, 'VIDA');
      const hp = txt(this, x + 300, y + 60, '', 26, '#202030').setOrigin(1, 0);
      const st = txt(this, x + 20, y + 66, '', 20, '#ffffff', { padding: { x: 5, y: 0 } });
      const time = txt(this, x + 300, y + 14, NOME(t).toUpperCase(), 10, COR(t), { pixel: true, stroke: '#202030', strokeThickness: 3 }).setOrigin(1, 0);
      c.add([nome, bar.g, bar.label, hp, st, time]);
      // reservas: uma bolinha por marido
      const bolas = this.times[t].map((_, k) => {
        const b = this.add.circle(x + 150 + k * 22, y + 78, 7, 0xff6f9c).setStrokeStyle(2, 0x202030);
        c.add(b);
        return b;
      });
      return { c, nome, bar, hp, st, bolas };
    }
    atualizarInfo(t, animar) {
      const f = R.ativo(this.d, t);
      const I = this.infos[t];
      I.nome.setText(f.nome.toUpperCase().slice(0, 14));
      I.hp.setText(`${f.hp}/${f.max}`);
      const efs = Object.keys(f.st);
      if (efs.length) I.st.setText(efs.map((k) => R.EFEITOS[k].nome).join(' ')).setBackgroundColor(R.EFEITOS[efs[0]].cor).setVisible(true);
      else I.st.setVisible(false);
      this.d.times[t].lutadores.forEach((x, k) => I.bolas[k].setFillStyle(x.hp > 0 ? 0x40d060 : 0x606070));
      return I.bar.set(f.hp / f.max, animar);
    }
    mostrarLutador(t) {
      const f = R.ativo(this.d, t);
      const r = retrato(this, f.idx);
      const s = this.spr[t];
      s.setTexture(r.key).setScale(r.scale).setData('scale', r.scale).setAlpha(1).setAngle(0).clearTint()
        .setPosition(POS[t].x, POS[t].y).setFlipX(t === 0);
      this.atualizarInfo(t, false);
    }

    // ---------------------------------------------------------------- texto
    async dizer(s, ms) {
      const tok = this.run;
      this.texto.setText('');
      for (let i = 1; i <= s.length; i += 2) {
        if (tok !== this.run) return;
        this.texto.setText(s.slice(0, i));
        await wait(this, 12);
      }
      this.texto.setText(s);
      // espera um pouco, ou até alguém apertar A
      await new Promise((res) => {
        const fim = this.time.delayedCall(ms || 1100, () => { this.pularTexto = null; res(); });
        this.pularTexto = () => { fim.remove(); this.pularTexto = null; res(); };
      });
    }

    // ---------------------------------------------------------------- menus
    // Menu no lado do time t. opcoes: [{ txt, desc, off }]. Devolve o índice ou -1 (B).
    escolherMenu(t, titulo, opcoes, cols, aviso) {
      cols = cols || 1;
      const c = this.caixaMenu;
      c.removeAll(true);
      const w = 600, x = t === 0 ? 6 : W - 6 - w, y = BOX_Y + 4, h = H - BOX_Y - 10;
      c.add(box(this, x, y, w, h, 0xfff6fa));
      const borda = this.add.graphics().lineStyle(4, corInt(t), 1).strokeRoundedRect(x + 2, y + 2, w - 4, h - 4, 8);
      c.add(borda);
      c.add(txt(this, x + 22, y + 12, titulo, 22, COR(t), { stroke: '#202030', strokeThickness: 3 }));
      const colW = (w - 50) / cols, rowH = cols > 1 ? 34 : 30;
      const itens = opcoes.map((o, i) => {
        const tx = txt(this, x + 46 + (i % cols) * colW, y + 42 + Math.floor(i / cols) * rowH, o.txt, cols > 1 ? 24 : 26, o.off ? '#a0a0b0' : '#202030');
        tx.setInteractive({ useHandCursor: true }).on('pointerdown', () => { if (this.menu && !this.pausa && !opcoes[i].off) { this.menu.idx = i; this.menu.res(i); } });
        c.add(tx);
        return tx;
      });
      const cursor = txt(this, 0, 0, '▶', 22, '#ff4f8c');
      const desc = txt(this, x + 22, y + h - 34, '', 21, '#5a5070', { wordWrap: { width: w - 40 } });
      c.add([cursor, desc]);
      // o outro lado mostra de quem é a vez
      this.texto.setText('');
      const outro = txt(this, t === 0 ? x + w + 24 : 30, y + 30, aviso || `Vez do\n${NOME(t)}!`, 30, COR(t), { stroke: '#202030', strokeThickness: 4, wordWrap: { width: W - w - 60 } });
      c.add(outro);
      this.seta.setFillStyle(corInt(t)).setPosition(POS[t].x, POS[t].y - 110).setVisible(true);
      this.setaY = POS[t].y - 110;
      return new Promise((res) => {
        const m = { t, cols, opcoes, itens, cursor, desc, idx: Math.max(0, opcoes.findIndex((o) => !o.off)), res: null };
        const place = () => {
          const it = itens[m.idx];
          cursor.setPosition(it.x - 26, it.y + 2);
          itens.forEach((x2, k) => x2.setColor(opcoes[k].off ? '#a0a0b0' : k === m.idx ? '#c0306a' : '#202030'));
          desc.setText(opcoes[m.idx].desc || '');
        };
        m.place = place;
        m.res = (v) => { if (this.menu !== m) return; this.menu = null; c.removeAll(true); this.seta.setVisible(false); res(v); };
        this.menu = m;
        place();
      });
    }
    lerMenu(time) {
      const m = this.menu;
      const inp = Input.teams[m.t];
      const n = m.opcoes.length;
      let i = m.idx;
      if (inp.menu('up', time)) i -= m.cols;
      else if (inp.menu('down', time)) i += m.cols;
      else if (m.cols > 1 && inp.menu('left', time) && i % m.cols > 0) i--;
      else if (m.cols > 1 && inp.menu('right', time) && i % m.cols < m.cols - 1) i++;
      if (i >= 0 && i < n && i !== m.idx) { m.idx = i; m.place(); }
      if (inp.justDown('a')) {
        if (m.opcoes[m.idx].off) { Input.rumble(m.t, 60, 0.3); return; }
        m.res(m.idx);
      } else if (inp.justDown('b')) m.res(-1);
    }

    // ---------------------------------------------------------------- o laço da luta
    async laco(tok, primeiro) {
      const d = this.d;
      await this.dizer(`Duelo dos Maridos! ${NOME(0)} contra ${NOME(1)}!`, 1400);
      await this.dizer(`Sorteio... o ${NOME(primeiro)} começa, mas na primeira vez só tem o golpe certeiro, e pela metade!`, 2200);
      while (tok === this.run && d.vencedor == null) {
        const t = d.vez;
        const ini = R.inicioDaVez(d, t, Math.random);
        if (ini.ev.length) await this.tocar(ini.ev, tok);
        if (tok !== this.run) return;
        if (!ini.perdeu && d.vencedor == null) {
          const ev = await this.vezDoTime(t, tok);
          if (tok !== this.run) return;
          await this.tocar(ev, tok);
        }
        if (tok !== this.run) return;
        // derrubado: o dono põe outro em campo (o time da vez primeiro)
        for (const l of [t, 1 - t]) {
          if (d.vencedor != null || R.ativo(d, l).hp > 0) continue;
          const vivos = d.times[l].lutadores.map((f, k) => k).filter((k) => d.times[l].lutadores[k].hp > 0);
          let j = vivos[0];
          if (vivos.length > 1) {
            let k = -1;
            while (k < 0) k = await this.escolherMenu(l, 'Quem entra agora?', vivos.map((v) => this.opcaoMarido(l, v)));
            if (tok !== this.run) return;
            j = vivos[k];
          }
          await this.tocar(R.entrar(d, l, j), tok);
        }
      }
      if (tok === this.run) await this.vitoria(d.vencedor, tok);
    }
    opcaoMarido(t, k) {
      const f = this.d.times[t].lutadores[k];
      return { txt: `${f.nome}  ${f.hp}/${f.max}`, desc: f.golpes.map((g) => g.nome).join(' • '), off: f.hp <= 0 };
    }
    async vezDoTime(t, tok) {
      const d = this.d;
      for (;;) {
        const f = R.ativo(d, t);
        const reservas = d.times[t].lutadores.map((x, k) => k).filter((k) => k !== d.times[t].ativo && d.times[t].lutadores[k].hp > 0);
        const raiz = await this.escolherMenu(t, `O que ${f.nome} vai fazer?`, [
          { txt: 'LUTAR', desc: 'Escolher um golpe' },
          { txt: 'TROCAR', desc: reservas.length ? 'Pôr outro marido em campo (gasta a vez)' : 'Não tem ninguém no banco', off: !reservas.length },
        ]);
        if (tok !== this.run) return [];
        if (raiz === 0) {
          const ops = f.golpes.map((g, i) => ({
            txt: g.nome + (f.usos[i] !== Infinity ? ` (${f.usos[i]})` : ''),
            off: !R.podeUsar(f, i, d),
            desc: R.motivo(f, i, d) || descGolpe(g, d.abertura), // bloqueado: o porquê no lugar da descrição
          }));
          const i = await this.escolherMenu(t, `Golpes de ${f.nome}`, ops, 2);
          if (tok !== this.run) return [];
          if (i >= 0) return R.usarGolpe(d, t, i, Math.random);
        } else if (raiz === 1) {
          const k = await this.escolherMenu(t, 'Trocar por quem?', reservas.map((v) => this.opcaoMarido(t, v)));
          if (tok !== this.run) return [];
          if (k >= 0) return R.trocar(d, t, reservas[k]);
        }
      }
    }

    // ---------------------------------------------------------------- o que aconteceu, na tela
    async tocar(evs, tok) {
      for (const e of evs) {
        if (tok !== this.run) return;
        switch (e.t) {
          case 'texto': await this.dizer(e.s); break;
          case 'anim': await this.animar(e.de, e.golpe); break;
          case 'dano': await this.levou(e.alvo, e.v); break;
          case 'contra': await this.levou(e.alvo, e.v); break;
          case 'cura': this.popup(e.alvo, '+' + e.v, '#2a9a4a'); await this.atualizarInfo(e.alvo, true); break;
          case 'erro': this.popup(e.alvo, 'ERROU', '#5a5070'); await this.desvia(e.alvo); break;
          case 'escudo': this.bolha(e.alvo, true); break;
          case 'bloqueio': await this.bloqueou(e.alvo); break;
          case 'falhou': this.popup(e.alvo, 'FALHOU', '#5a5070'); break;
          case 'status': await this.efeitoNaTela(e.alvo, e.efeito); this.atualizarInfo(e.alvo, false); break;
          case 'carga': this.relogio(e.alvo, true); break;
          case 'desmaio': await this.caiu(e.alvo); break;
          case 'troca': case 'entra': await this.entra(e.lado); break;
          default: break;
        }
      }
      // o relógio e a bolha somem quando o efeito acaba
      for (const t of [0, 1]) {
        const f = R.ativo(this.d, t);
        if (!f.carga) this.relogio(t, false);
        if (!f.escudo) this.bolha(t, false);
        this.atualizarInfo(t, false);
      }
    }
    popup(t, s, cor) {
      const p = txt(this, POS[t].x + Phaser.Math.Between(-30, 30), POS[t].y - 60, s, 22, cor, { pixel: true, stroke: '#ffffff', strokeThickness: 6 }).setOrigin(0.5).setDepth(40);
      this.tweens.add({ targets: p, y: p.y - 50, alpha: 0, duration: 1100, ease: 'Cubic.easeOut', onComplete: () => p.destroy() });
    }
    async levou(t, v) {
      const s = this.spr[t];
      sfx(this, 'sfx_golpe', 0.6);
      Input.buzz(t, 'golpe');
      this.popup(t, '-' + v, '#e03050');
      this.cameras.main.shake(160, v > 25 ? 0.012 : 0.006);
      for (let i = 0; i < 3; i++) { s.setTintFill(0xffffff); await wait(this, 60); s.clearTint(); await wait(this, 60); }
      await this.atualizarInfo(t, true);
    }
    async desvia(t) {
      const s = this.spr[t];
      await new Promise((r) => this.tweens.add({ targets: s, x: s.x + (t === 0 ? -40 : 40), duration: 120, yoyo: true, onComplete: r }));
    }
    bolha(t, on) {
      if (on && !this.bolhas[t]) {
        const b = this.add.circle(POS[t].x, POS[t].y, 120, 0x9ad8ff, 0.25).setStrokeStyle(4, 0xffffff, 0.8).setDepth(7).setScale(0.2);
        this.tweens.add({ targets: b, scale: 1, duration: 300, ease: 'Back.easeOut' });
        this.tweens.add({ targets: b, alpha: 0.6, duration: 600, yoyo: true, repeat: -1 });
        this.bolhas[t] = b;
      } else if (!on && this.bolhas[t]) { this.bolhas[t].destroy(); this.bolhas[t] = null; }
    }
    async bloqueou(t) {
      if (this.bolhas[t]) {
        const b = this.bolhas[t];
        this.bolhas[t] = null;
        this.tweens.killTweensOf(b);
        await new Promise((r) => this.tweens.add({ targets: b, scale: 1.4, alpha: 0, duration: 350, onComplete: () => { b.destroy(); r(); } }));
      }
      this.popup(t, 'PROTEGIDO', '#3a7ad0');
    }
    relogio(t, on) {
      if (on && !this.relogios[t]) {
        const r = this.add.image(POS[t].x + (t === 0 ? 90 : -90), POS[t].y - 90, 'duelo_relogio').setScale(3).setDepth(8);
        this.tweens.add({ targets: r, angle: { from: -15, to: 15 }, duration: 160, yoyo: true, repeat: -1 });
        this.relogios[t] = r;
      } else if (!on && this.relogios[t]) { this.relogios[t].destroy(); this.relogios[t] = null; }
    }
    async caiu(t) {
      const s = this.spr[t];
      this.bolha(t, false); this.relogio(t, false);
      sfx(this, 'sfx_fuga', 0.5);
      await new Promise((r) => this.tweens.add({ targets: s, y: s.y + 80, alpha: 0, angle: t === 0 ? -20 : 20, duration: 600, onComplete: r }));
      this.atualizarInfo(t, false);
    }
    async entra(t) {
      const s = this.spr[t];
      this.bolha(t, false); this.relogio(t, false);
      await new Promise((r) => this.tweens.add({ targets: s, x: t === 0 ? -150 : W + 150, duration: 250, onComplete: r }));
      this.mostrarLutador(t);
      s.setX(t === 0 ? -150 : W + 150);
      sfx(this, 'sfx_magia', 0.4);
      await new Promise((r) => this.tweens.add({ targets: s, x: POS[t].x, duration: 380, ease: 'Back.easeOut', onComplete: r }));
    }
    async efeitoNaTela(t, ef) {
      const cor = G.hexToInt(R.EFEITOS[ef].cor);
      const s = this.spr[t];
      s.setTint(cor);
      if (ef === 'sono') await this.zzz(t);
      else if (ef === 'confuso') await this.espiral(t, cor);
      else await wait(this, 350);
      s.clearTint();
    }

    // ponto do rosto (olhos ou boca) do marido em campo, na tela; sem rosto desenhado, o lugar de sempre
    noRosto(t, parte) {
      const n = CONFIG.noivos[R.ativo(this.d, t).idx], P = POS[t];
      const r = n.visual && window.Rostos && window.Rostos[n.visual.rosto];
      if (!r) return { x: P.x, y: P.y + (parte === 'olhos' ? -12 : 26) };
      const e = this.spr[t].getData('scale') || 3;
      return { x: P.x + (r[parte][0] - 32) * e * (t === 0 ? -1 : 1), y: P.y + (r[parte][1] - 32) * e }; // o do Time A aparece espelhado
    }

    // ---------------------------------------------------------------- animações dos golpes
    async animar(de, g) {
      const para = 1 - de;
      const A = POS[de], B = POS[para];
      const dir = de === 0 ? 1 : -1;
      const item = (k, x, y, sc) => this.add.image(x, y, this.textures.exists(k) ? k : 'coracao').setScale(sc || 4).setDepth(30);
      const tw = (cfg) => new Promise((r) => this.tweens.add(Object.assign({}, cfg, { onComplete: r })));
      const s = this.spr[de], alvo = this.spr[para];
      switch (g.anim) {
        case 'soco': { // o fusca atravessa a arena
          const o = item(g.item, A.x + 60 * dir, A.y + 50, 5).setFlipX(dir < 0);
          await tw({ targets: o, x: B.x, duration: 320, ease: 'Quad.easeIn' });
          this.cameras.main.flash(80, 255, 255, 255);
          await tw({ targets: o, x: B.x + 200 * dir, y: o.y - 60, angle: 200 * dir, alpha: 0, duration: 300 });
          o.destroy(); break;
        }
        case 'bumerangue': {
          const o = item(g.item, A.x, A.y, 4);
          this.tweens.add({ targets: o, angle: 1080, duration: 900 });
          await tw({ targets: o, x: B.x, y: B.y - 70, duration: 450, ease: 'Sine.easeOut' });
          await tw({ targets: o, x: A.x, y: A.y + 40, duration: 450, ease: 'Sine.easeIn' });
          o.destroy(); break;
        }
        case 'cobre': { // a toalha voa em arco e cobre o rival
          const o = item(g.item, A.x, A.y - 40, 4);
          await tw({ targets: o, x: B.x, duration: 500, ease: 'Linear' });
          await tw({ targets: o, y: B.y - 30, scale: 9, alpha: 0.9, duration: 220 });
          await wait(this, 300);
          await tw({ targets: o, y: B.y + 60, alpha: 0, duration: 400 });
          o.destroy(); break;
        }
        case 'brilho': { // estrelinhas em volta de quem cura
          const pts = [];
          for (let i = 0; i < 10; i++) {
            const p = this.add.star(A.x + Phaser.Math.Between(-90, 90), A.y + Phaser.Math.Between(-90, 90), 5, 4, 10, 0xfff27a).setDepth(30).setScale(0);
            pts.push(p);
            this.tweens.add({ targets: p, scale: 1.4, angle: 180, duration: 300, delay: i * 60, yoyo: true });
          }
          s.setTint(0xfff6c0);
          if (g.dentes) { // o brilho no dente
            const b = this.noRosto(de, 'boca');
            const d = this.add.star(b.x + 8 * dir, b.y - 4, 4, 4, 22, 0xffffff).setStrokeStyle(2, 0xfff27a).setDepth(31).setScale(0);
            pts.push(d);
            this.tweens.add({ targets: d, scale: 1.8, angle: 180, duration: 420, delay: 120, yoyo: true });
          }
          await wait(this, 1000);
          s.clearTint(); pts.forEach((p) => p.destroy()); break;
        }
        case 'raio': {
          // o raio sai de algum lugar: dos óculos, que caem no rosto, ou da camisa, que acende no peito
          const P = g.de === 'olhos' ? this.noRosto(de, 'olhos') : { x: A.x + 4 * dir, y: A.y + 44 };
          let o = null;
          if (g.item && g.de === 'olhos') {
            o = item(g.item, P.x, P.y - 90, 4).setFlipX(dir < 0);
            await tw({ targets: o, y: P.y, duration: 280, ease: 'Bounce.easeOut' });
          } else if (g.item) {
            o = item(g.item, P.x, P.y, 2).setAlpha(0);
            await tw({ targets: o, scale: 6.5, alpha: 1, duration: 260, ease: 'Back.easeOut' });
            s.setTint(g.cor);
          }
          const brilho = this.add.star(P.x + 14 * dir, P.y - 6, 4, 4, 20, 0xffffff).setDepth(32).setScale(0);
          await tw({ targets: brilho, scale: 1.8, angle: 90, duration: 160 });
          const gr = this.add.graphics().setDepth(31);
          for (let i = 0; i < 4; i++) {
            gr.clear().lineStyle(14 - i * 2, g.cor || 0xffffff, 0.9).lineBetween(P.x, P.y, B.x, B.y - 20);
            gr.lineStyle(4, 0xffffff, 1).lineBetween(P.x, P.y, B.x, B.y - 20);
            await wait(this, 90);
            gr.clear(); await wait(this, 50);
          }
          gr.destroy(); brilho.destroy(); s.clearTint();
          if (o) { await tw({ targets: o, alpha: 0, duration: 160 }); o.destroy(); }
          break;
        }
        case 'chuva': { // pratos caem do alto
          const ps = [];
          for (let i = 0; i < 5; i++) {
            const o = item(g.item, B.x + Phaser.Math.Between(-70, 70), -40, 3.5);
            ps.push(o);
            this.tweens.add({ targets: o, y: B.y + Phaser.Math.Between(-20, 60), angle: Phaser.Math.Between(-90, 90), duration: 420, delay: i * 110, ease: 'Quad.easeIn',
              onComplete: () => { this.cameras.main.shake(60, 0.004); this.tweens.add({ targets: o, alpha: 0, duration: 250 }); } });
          }
          await wait(this, 1100);
          ps.forEach((o) => o.destroy()); break;
        }
        case 'espiral': await this.espiral(para, 0xffb04a); break;
        case 'escudo': {
          if (g.item) {
            const o = item(g.item, A.x + 80 * dir, A.y + 40, 4).setAlpha(0);
            await tw({ targets: o, alpha: 1, y: A.y + 20, duration: 300 });
            await wait(this, 400);
            this.tweens.add({ targets: o, alpha: 0, duration: 300, onComplete: () => o.destroy() });
          } else await wait(this, 200);
          break;
        }
        case 'investida': {
          const x0 = s.x;
          await tw({ targets: s, x: x0 + 40 * -dir, duration: 150 });
          await tw({ targets: s, x: B.x - 120 * dir, duration: 160, ease: 'Quad.easeIn' });
          this.cameras.main.shake(100, 0.01);
          await tw({ targets: s, x: x0, duration: 300, ease: 'Quad.easeOut' });
          break;
        }
        case 'bando': { // os bichos correm um depois do outro
          const itens = g.itens || [g.item];
          const os = itens.map((k, i) => {
            const o = item(k, A.x - 40 * dir, A.y + 70 - i * 14, 4).setFlipX(dir < 0).setAlpha(0);
            this.tweens.add({ targets: o, alpha: 1, x: B.x + 40 * dir, duration: 520, delay: i * 220, ease: 'Quad.easeIn' });
            this.tweens.add({ targets: o, y: o.y - 18, duration: 110, yoyo: true, repeat: 3, delay: i * 220 });
            return o;
          });
          await wait(this, 520 + itens.length * 220);
          os.forEach((o) => this.tweens.add({ targets: o, x: o.x + 220 * dir, alpha: 0, duration: 300, onComplete: () => o.destroy() }));
          break;
        }
        case 'relogio': {
          const o = item(g.item, A.x, A.y - 110, 0);
          await tw({ targets: o, scale: 5, duration: 300, ease: 'Back.easeOut' });
          await tw({ targets: o, angle: { from: -20, to: 20 }, duration: 100, yoyo: true, repeat: 3 });
          o.destroy(); break;
        }
        case 'come': {
          const o = item(g.item, A.x + 110 * dir, A.y + 60, 5);
          const b = this.noRosto(de, 'boca');
          await tw({ targets: o, x: b.x, y: b.y, scale: 1.4, duration: 600, ease: 'Quad.easeIn' });
          o.destroy();
          await this.animar(de, { anim: 'brilho' });
          break;
        }
        case 'arremesso': {
          const o = item(g.item, A.x, A.y - 30, 4);
          this.tweens.add({ targets: o, angle: 720 * dir, duration: 560 });
          this.tweens.add({ targets: o, y: A.y - 150, duration: 280, yoyo: true, ease: 'Sine.easeOut' });
          await tw({ targets: o, x: B.x, duration: 560 });
          await tw({ targets: o, alpha: 0, scale: 6, duration: 160 });
          o.destroy(); break;
        }
        case 'rasante': { // a pipa entra pelo alto e desce em cima do rival
          const o = item(g.item, B.x - 300 * dir, -40, 6).setAngle(-30 * dir);
          await tw({ targets: o, x: B.x, y: B.y - 40, angle: 20 * dir, duration: 520, ease: 'Quad.easeIn' });
          this.cameras.main.shake(120, 0.012);
          await tw({ targets: o, x: B.x + 300 * dir, y: -60, angle: 40 * dir, duration: 450, ease: 'Quad.easeOut' });
          o.destroy(); break;
        }
        case 'onda': { // "HÃ?" em ondas
          const h = txt(this, A.x, A.y - 120, 'HÃ?', 30, '#ffffff', { pixel: true, stroke: '#702040', strokeThickness: 8 }).setOrigin(0.5).setDepth(30).setScale(0);
          await tw({ targets: h, scale: 1.2, duration: 250, ease: 'Back.easeOut' });
          for (let i = 0; i < 3; i++) {
            const c = this.add.circle(A.x, A.y, 30, 0, 0).setStrokeStyle(5, 0xb08cff).setDepth(29);
            this.tweens.add({ targets: c, x: B.x, scale: 3, alpha: 0, duration: 650, delay: i * 140, onComplete: () => c.destroy() });
          }
          await wait(this, 900);
          h.destroy(); break;
        }
        case 'gira': { // centrifugação
          const c = this.add.circle(B.x, B.y, 110, 0x6ab0ff, 0.25).setDepth(4);
          await tw({ targets: alvo, angle: 720, duration: 900, ease: 'Cubic.easeInOut' });
          alvo.setAngle(0);
          c.destroy(); break;
        }
        case 'mancha': {
          const ms = [];
          for (let i = 0; i < 6; i++) {
            const m = this.add.circle(A.x, A.y, Phaser.Math.Between(10, 20), 0x8a7458).setDepth(30);
            ms.push(m);
            this.tweens.add({ targets: m, x: B.x + Phaser.Math.Between(-60, 60), y: B.y + Phaser.Math.Between(-80, 50), duration: 420, delay: i * 70, ease: 'Quad.easeOut' });
          }
          await wait(this, 900);
          ms.forEach((m) => this.tweens.add({ targets: m, alpha: 0, duration: 300, onComplete: () => m.destroy() }));
          break;
        }
        case 'zzz': await this.zzz(para); break;
        default: await wait(this, 300);
      }
    }
    async espiral(t, cor) {
      const P = POS[t];
      const os = [];
      for (let i = 0; i < 3; i++) {
        const st = this.add.star(P.x, P.y - 110, 5, 5, 12, cor).setDepth(30);
        os.push(st);
        this.tweens.addCounter({ from: 0, to: 1, duration: 1000, onUpdate: (tw) => {
          const a = tw.getValue() * Math.PI * 4 + (i * Math.PI * 2) / 3;
          st.setPosition(P.x + Math.cos(a) * 60, P.y - 110 + Math.sin(a) * 18);
        } });
      }
      await wait(this, 1000);
      os.forEach((o) => o.destroy());
    }
    async zzz(t) {
      const P = POS[t];
      for (let i = 0; i < 3; i++) {
        const z = txt(this, P.x + 40, P.y - 80, 'Z', 20 + i * 6, '#7a5ad0', { pixel: true, stroke: '#ffffff', strokeThickness: 4 }).setDepth(30);
        this.tweens.add({ targets: z, x: z.x + 50, y: z.y - 70, alpha: 0, duration: 900, delay: i * 200, onComplete: () => z.destroy() });
      }
      await wait(this, 1200);
    }

    // ---------------------------------------------------------------- fim
    async vitoria(t, tok) {
      if (window.Torneio) Torneio.vitoria('duelo', t);
      sfx(this, 'jingle_encontro', 0.7);
      Input.buzz(t, 'captura');
      const vivos = R.vivos(this.d, t).map((f) => f.nome).join(', ');
      const cor = corInt(t);
      for (let i = 0; i < 40; i++) {
        const c = this.add.rectangle(Phaser.Math.Between(0, W), -20, 8, 14, Phaser.Math.RND.pick([cor, 0xfff27a, 0xffffff, 0x9ee6a0])).setDepth(50);
        this.tweens.add({ targets: c, y: H + 20, angle: Phaser.Math.Between(-360, 360), duration: Phaser.Math.Between(1800, 3200), delay: Phaser.Math.Between(0, 1200) });
      }
      for (const I of this.infos) this.tweens.add({ targets: I.c, alpha: 0, duration: 300 });
      this.tweens.add({ targets: this.spr[t], x: W / 2, duration: 600, ease: 'Sine.easeInOut' });
      const b = txt(this, W / 2, 60, `${NOME(t).toUpperCase()} VENCEU!`, 30, COR(t), { pixel: true, stroke: '#202030', strokeThickness: 8 }).setOrigin(0.5).setDepth(51).setScale(0);
      this.tweens.add({ targets: b, scale: 1, duration: 500, ease: 'Back.easeOut' });
      await this.dizer(vivos ? `${NOME(t)} venceu o duelo! Ficaram de pé: ${vivos}.` : `Os dois caíram juntos! ${NOME(t)} devolveu por último e venceu!`, 2200);
      if (tok !== this.run) return;
      let k = -1;
      if (window.Torneio && Torneio.ativo) { // no torneio, segue para o placar
        while (k < 0) k = await this.escolherMenu(t, 'E agora?', [{ txt: 'Ver o placar do torneio' }], 1, 'Quem venceu\nescolhe!');
        if (tok !== this.run) return;
        this.sair('torneio');
        return;
      }
      while (k < 0) k = await this.escolherMenu(t, 'E agora?', [{ txt: 'Revanche (mesmos times)' }, { txt: 'Escolher os maridos de novo' }, { txt: 'Voltar aos modos' }], 1, 'Quem venceu\nescolhe!');
      if (tok !== this.run) return;
      this.sair(k);
    }
    sair(k) {
      this.run++;
      this.menu = null;
      this.sound.stopAll();
      Music.silence(); // destrói a música (só parar deixava um som sobrando a cada saída)
      if (k === 0) this.scene.restart({ times: this.times });
      else this.scene.start(k === 'torneio' ? 'torneio-placar' : k === 1 ? 'duelo' : Torneio.volta());
    }

    // ---------------------------------------------------------------- pausa
    abrirPausa() {
      const c = this.add.container(0, 0).setDepth(100);
      c.add(this.add.rectangle(W / 2, H / 2, W, H, 0x0a0612, 0.82));
      c.add(txt(this, W / 2, 150, 'PAUSA', 34, '#ffd6e6', { pixel: true, stroke: '#702040', strokeThickness: 8 }).setOrigin(0.5));
      const ops = ['Continuar', 'Escolher os maridos de novo', Torneio.rotulo()];
      const itens = ops.map((s, i) => { const t = txt(this, W / 2 - 170, 230 + i * 56, s, 36, '#ffffff'); c.add(t); return t; });
      const cur = txt(this, 0, 0, '▶', 30, '#ff8fb8'); c.add(cur);
      c.add(txt(this, W / 2, 430, 'A: escolher   •   B ou Start: continuar', 24, '#a8a0c8').setOrigin(0.5));
      // só quem pausou decide (o outro time, apertando A para pular texto, escolhia sair sem querer)
      const quem = G.quemPausou();
      if (quem != null) c.add(txt(this, W / 2, 464, `Pausado pelo ${CONFIG.times[quem].nome}: só ele escolhe (Esc também vale)`, 22, CONFIG.times[quem].cor).setOrigin(0.5));
      this.pausa = { c, itens, cur, idx: 0, quem, since: this.time.now + 250 };
      this.tweens.pauseAll();
      this.time.paused = true;
      this.marcarPausa();
    }
    marcarPausa() {
      const p = this.pausa;
      const it = p.itens[p.idx];
      p.cur.setPosition(it.x - 34, it.y + it.height / 2 - 16);
      p.itens.forEach((x, i) => x.setColor(i === p.idx ? '#fff27a' : '#ffffff'));
    }
    fecharPausa() {
      this.pausa.c.destroy();
      this.pausa = null;
      this.tweens.resumeAll();
      this.time.paused = false;
    }
    lerPausa(time) {
      const p = this.pausa;
      if (time < p.since) return;
      const times = G.timesDoMenu(p);
      if (Input.keyTapped('Escape') || times.some((i) => i.justDown('start') || i.justDown('b'))) { this.fecharPausa(); return; }
      for (const inp of times) {
        if (inp.menu('up', time) && p.idx > 0) { p.idx--; this.marcarPausa(); }
        else if (inp.menu('down', time) && p.idx < p.itens.length - 1) { p.idx++; this.marcarPausa(); }
        if (inp.justDown('a')) {
          const k = p.idx;
          this.fecharPausa();
          if (k > 0) this.sair(k);
          return;
        }
      }
    }

    update(time) {
      this.seta.y = this.setaY + Math.sin(time / 130) * 5; // a seta da vez balança
      if (time < this.since) return;
      if (this.pausa) { this.lerPausa(time); return; }
      // depois da vitória não há pausa: o menu do fim decide (no torneio, a vitória já foi contada)
      if (this.d.vencedor == null && (Input.keyTapped('Escape') || Input.anyJustDown('start'))) { this.abrirPausa(); return; }
      if (this.menu) { this.lerMenu(time); return; }
      if (this.pularTexto && (Input.anyJustDown('a') || Input.anyJustDown('b'))) this.pularTexto();
    }
  }

  // abertura: a primeira vez da luta, quando o golpe bate pela metade (o menu mostra o dano de verdade)
  function descGolpe(g, abertura) {
    const MOLDE = { certeiro: 'Certeiro', forte: 'Forte', efeito: 'De efeito', especial: 'Especial' };
    let s = MOLDE[g.tipo] + ': ' + g.desc;
    const f = abertura ? R.MOD.abertura : 1;
    if (g.dano) s += ` • ${g.golpes ? g.golpes + 'x ' : ''}${Math.round(g.dano[0] * f)}-${Math.round(g.dano[1] * f)}${abertura ? ' (metade)' : ''}`;
    if (g.acerto != null && g.acerto < 1) s += ` • acerta ${Math.round(g.acerto * 100)}%`;
    if (g.usos) s += ' • usos limitados';
    return s;
  }

  const m = window.Modos && Modos.find((x) => x.id === 'duelo');
  if (m) m.pronto = true;
  window.DueloScenes = [Escolha, Luta];
})();
