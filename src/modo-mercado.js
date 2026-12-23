// Mercado: cada time escolhe quem faz as compras e o tamanho da lista. Ganha quem pegar tudo e
// passar no caixa primeiro. A planta, os produtos, a lista e as manias ficam em src/mercado-regras.js.
//  - 'mercado': escolha de quem compra e de quantos itens;
//  - 'mercado-loja': a loja, com uma câmera para cada time;
//  - 'mercado-hud': o painel por cima (lista, avisos, conversa do Jureg, pausa e fim).
// Botões: direcional anda, A pega (de frente para a prateleira) e paga (de frente para o caixa),
// B mostra a lista.
(function () {
  const { W, H, HALF, GAP, txt } = G;
  const R = window.MercadoRegras;
  const T = 16; // tamanho da casa em pixels
  const VEL = 4.5; // casas por segundo (igual ao simulador)
  const COR = (t) => CONFIG.times[t].cor;
  const NOMET = (t) => CONFIG.times[t].nome;
  const corInt = (t) => G.hexToInt(COR(t));
  const sfx = (scene, key, volume) => { if (scene.cache.audio.exists(key) && G.somLivre(scene)) scene.sound.play(key, { volume: volume || 0.6 }); };
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  function opcoes(t) {
    const meus = [], outros = [], pode = window.Torneio && Torneio.maridos(t); // no torneio, só os do time (e o coringa)
    CONFIG.noivos.forEach((n, idx) => (pode && !pode.includes(idx) ? [] : n.time === t + 1 ? meus : outros).push({ tipo: 'marido', idx, nome: n.nome }));
    return meus.concat(outros, [{ tipo: 'noiva', t, nome: `Noiva do ${NOMET(t)}` }]);
  }
  function boneco(scene, op) {
    if (op.tipo === 'noiva') return { tex: 'noivas', base: op.t * 10, esc: 1 };
    const look = G.groomLook(scene, op.idx);
    return { tex: look.walkTex, base: look.base, esc: look.esc };
  }
  const mesmo = (a, b) => a.tipo === 'marido' && b.tipo === 'marido' && a.idx === b.idx;
  const maniaDe = (op) => (op.tipo === 'marido' ? R.maniaDe(CONFIG.noivos[op.idx].nome) : null);
  const preencher = (s, op) => {
    const n = op.tipo === 'marido' ? CONFIG.noivos[op.idx] : {};
    return s.replace(/\{esposa\}/g, n.esposa || 'amor').replace(/\{nome\}/g, n.nome || '');
  };

  // ================================================================ escolha
  class Escolha extends Phaser.Scene {
    constructor() { super('mercado'); }
    create() {
      this.cameras.main.setBackgroundColor('#1a2a1a');
      const g = this.add.graphics();
      for (let i = 0; i < 60; i++) { g.fillStyle(0xd0ffd0, Math.random() * 0.5 + 0.2); g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
      this.ops = [opcoes(0), opcoes(1)];
      if (!Escolha.ultimo) Escolha.ultimo = { idx: [0, 0], itens: 6 };
      this.idx = Escolha.ultimo.idx.map((i, t) => Math.min(i, this.ops[t].length - 1)); // no torneio a lista é menor
      this.itens = Escolha.ultimo.itens;
      this.memoria = !!Escolha.ultimo.memoria; // lista de memória: só aparece no começo
      this.pronto = [false, false];
      this.leaving = false;
      txt(this, W / 2, 34, 'MERCADO', 22, '#c8f0b0', { pixel: true, stroke: '#2a5a20', strokeThickness: 7 }).setOrigin(0.5);
      txt(this, W / 2, 74, 'Pegue tudo da lista e passe no caixa primeiro!', 28, '#ffffff').setOrigin(0.5);
      this.cols = [0, 1].map((t) => {
        const x = t === 0 ? W * 0.27 : W * 0.73;
        txt(this, x, 116, NOMET(t).toUpperCase(), 14, COR(t), { pixel: true }).setOrigin(0.5);
        const spr = this.add.image(x, 212, 'noivas', 0).setScale(7);
        this.add.image(x + 70, 246, 'merc_lista').setScale(3).setAngle(12);
        const nome = txt(this, x, 316, '', 30, '#ffffff').setOrigin(0.5);
        const mania = txt(this, x, 350, '', 21, '#ffd27a', { align: 'center', wordWrap: { width: W / 2 - 60 } }).setOrigin(0.5, 0);
        txt(this, x, 290, '▲ ▼', 20, '#8ab08a').setOrigin(0.5);
        const status = txt(this, x, 404, '', 26, '#9ee6a0').setOrigin(0.5);
        return { spr, nome, mania, status };
      });
      this.itensTxt = txt(this, W / 2, 440, '', 30, '#fff27a').setOrigin(0.5);
      this.modoTxt = txt(this, W / 2, 472, '', 26, '#c8f0b0').setOrigin(0.5);
      this.msg = txt(this, W / 2, 500, '', 24, '#ffb0c8').setOrigin(0.5);
      txt(this, W / 2, 526, 'Cima/baixo: quem compra  •  Esq./dir.: itens  •  E ou O: modo da lista  •  A: pronto  •  B: voltar', 20, '#7aa07a').setOrigin(0.5);
      this.since = this.time.now + 300;
      this.atualizar();
      Music.play(this, 'musica_titulo');
    }
    atualizar() {
      for (const t of [0, 1]) {
        const c = this.cols[t];
        const op = this.ops[t][this.idx[t]];
        const b = boneco(this, op);
        c.spr.setTexture(b.tex, b.base).setScale(Math.round(7 * b.esc)); // inteira: pixels iguais
        c.nome.setText(op.nome);
        const m = maniaDe(op);
        c.mania.setText(m ? (m.tipo === 'esquece' ? 'Mania: vive esquecendo a lista...' : 'Mania: não resiste a um gatinho...') : '');
        c.status.setText(this.pronto[t] ? '✔ Pronto!' : 'A quando estiver pronto').setColor(this.pronto[t] ? '#9ee6a0' : '#8ab08a');
      }
      this.itensTxt.setText(`ITENS NA LISTA:  ◀ ${this.itens} ▶`);
      this.modoTxt.setText(this.memoria ? 'LISTA DE MEMÓRIA: decore, pegue o que lembrar e ganhe pontos!' : 'LISTA À MÃO: B abre a lista (parado)');
    }
    conflito() { return mesmo(this.ops[0][this.idx[0]], this.ops[1][this.idx[1]]); }
    comecar() {
      if (this.conflito()) { this.msg.setText('Os dois times escolheram o mesmo marido!'); return; }
      this.leaving = true;
      Escolha.ultimo = { idx: this.idx.slice(), itens: this.itens, memoria: this.memoria };
      this.scene.start('mercado-loja', { quem: [0, 1].map((t) => this.ops[t][this.idx[t]]), itens: this.itens, memoria: this.memoria });
    }
    update(time) {
      if (this.leaving || time < this.since) return;
      if (Input.keyTapped('Escape')) { this.leaving = true; this.scene.start(Torneio.volta()); return; }
      // Start não larga sem os dois times prontos (quem aperta achando que é a pausa não atropela a escolha do outro)
      if (Input.anyJustDown('start') || Input.keyTapped('Digit1') || Input.keyTapped('Digit2')) {
        if (this.pronto[0] && this.pronto[1]) { this.comecar(); return; }
        this.msg.setText('Cada time aperta A quando estiver pronto');
      }
      let mudou = false;
      for (const t of [0, 1]) {
        const inp = Input.teams[t];
        const n = this.ops[t].length;
        if (!this.pronto[t]) {
          if (inp.menu('up', time)) { this.idx[t] = (this.idx[t] + n - 1) % n; mudou = true; }
          else if (inp.menu('down', time)) { this.idx[t] = (this.idx[t] + 1) % n; mudou = true; }
        }
        if (inp.menu('left', time) && this.itens > 3) { this.itens--; mudou = true; }
        else if (inp.menu('right', time) && this.itens < 12) { this.itens++; mudou = true; }
        if (inp.justDown('falar')) { this.memoria = !this.memoria; mudou = true; }
        if (inp.justDown('a') && !this.pronto[t]) {
          if (this.conflito()) { this.msg.setText(`${this.ops[t][this.idx[t]].nome} já está no outro time!`); continue; }
          this.pronto[t] = true; mudou = true;
          Input.rumble(t, 150, 0.5);
        } else if (inp.justDown('b')) {
          if (this.pronto[t]) { this.pronto[t] = false; mudou = true; }
          else if (!this.pronto[1 - t]) { this.leaving = true; this.scene.start(Torneio.volta()); return; }
        }
      }
      if (mudou) { this.msg.setText(''); this.atualizar(); }
      if (this.pronto[0] && this.pronto[1]) this.comecar();
    }
  }

  // ================================================================ loja
  class Loja extends Phaser.Scene {
    constructor() { super('mercado-loja'); }
    create(data) {
      this.dados = data;
      this.p = R.novaPartida({ itens: data.itens });
      this.memoria = !!data.memoria;
      this.t = 0;
      this.rodando = false;
      this.fim = false;
      this.vencedor = null;
      this.pagando = []; // quem pagou neste quadro (decide-se depois de mover os dois)

      while (this.cameras.cameras.length > 1) this.cameras.remove(this.cameras.cameras[1]);
      const camA = this.cameras.main.setViewport(0, 0, HALF, H);
      const camB = this.cameras.add(HALF + GAP, 0, HALF, H);
      this.cams = [camA, camB];
      for (const cam of this.cams) cam.setBounds(0, 0, R.W * T, R.H * T).setZoom(3).setBackgroundColor('#202020');
      this.desenharLoja();

      const ent = R.entradas();
      this.jog = [0, 1].map((t) => {
        const op = data.quem[t];
        const b = boneco(this, op);
        const [cx, cy] = ent[R.LARGADA[t]];
        const spr = this.add.sprite(cx * T + 8, cy * T + 8, b.tex, b.base + 1).setDepth(10).setScale(b.esc);
        const marca = this.add.triangle(0, 0, 0, 0, 8, 0, 4, 5, corInt(t)).setDepth(12);
        const mania = maniaDe(op);
        return {
          t, op, spr, marca, base: b.base, x: cx * T + 8, y: cy * T + 12, dir: 'up', passo: 0,
          pegos: new Set(), errados: new Set(), ultimaPega: null, chegou: null, ocupado: false,
          mania, nome: op.tipo === 'marido' ? CONFIG.noivos[op.idx].nome : op.nome,
          // Bruno
          semLista: false, listaEm: null, esqueceu: 0, proxEsquece: mania && mania.tipo === 'esquece' ? mania.aPartirDe : Infinity, listaSpr: null,
          // ânimo e faro do gato
          animoAte: -1, farejo: null, farejoSpr: null, gatosSeguindo: [],
        };
      });
      for (const j of this.jog) this.cams[j.t].startFollow(j.spr, true, 0.15, 0.15);
      // cada marca de time aparece só na própria câmera
      this.cams[1].ignore(this.jog[0].marca); this.cams[0].ignore(this.jog[1].marca);

      // gatos: só aparecem se alguém tem a mania dos gatos
      this.gatos = [];
      const dono = this.jog.find((j) => j.mania && j.mania.tipo === 'gatos');
      if (dono) {
        this.p.gatosPos.forEach((gp, i) => {
          const s = this.add.image(gp.x * T + 8, gp.y * T + 8, dono.mania.gatos[i]).setDepth(9);
          this.tweens.add({ targets: s, y: s.y - 1.5, duration: 500 + i * 90, yoyo: true, repeat: -1 });
          this.gatos.push({ ...gp, spr: s, visto: false, segue: null, hist: [] });
        });
      }

      this.scene.launch('mercado-hud', { loja: this });
      this.hud = this.scene.get('mercado-hud');
      Music.play(this, 'musica_labirinto');
    }

    desenharLoja() {
      const g = this.add.graphics();
      const P = R.PLANTA;
      for (let y = 0; y < R.H; y++) for (let x = 0; x < R.W; x++) {
        const c = P[y][x], px = x * T, py = y * T;
        if (c === '#') { g.fillStyle(0x4a4058, 1).fillRect(px, py, T, T); g.fillStyle(0x5a5068, 1).fillRect(px, py, T, 3); continue; }
        g.fillStyle((x + y) % 2 ? 0xe8e4dc : 0xf4f0e8, 1).fillRect(px, py, T, T);
        if (c === 'E') { g.fillStyle(0x9ee6a0, 0.6).fillRect(px, py, T, T); continue; }
        if (c === 'C') {
          g.fillStyle(0x606878, 1).fillRect(px + 1, py, T - 2, T);
          g.fillStyle(0x303844, 1).fillRect(px + 3, py + 3, T - 6, 4);
          if (P[y - 1][x] !== 'C') { g.fillStyle(0xffd24a, 1).fillRect(px + 4, py + 9, 8, 5); g.fillStyle(0x202020, 1).fillRect(px + 6, py + 10, 4, 2); }
          continue;
        }
        if (R.ehPrateleira(c)) {
          const cor = R.COR_SECAO[c];
          g.fillStyle(0x8a7a6a, 1).fillRect(px, py, T, T);
          g.fillStyle(cor, 1).fillRect(px + 1, py + 1, T - 2, T - 2);
          g.fillStyle(0xffffff, 0.25).fillRect(px + 1, py + 1, T - 2, 2);
          const id = this.p.prod[y][x];
          if (id && this.textures.exists('merc_' + id)) this.add.image(px + 8, py + 8, 'merc_' + id).setScale(0.8).setDepth(2);
        }
      }
      // placas das seções (texto grande reduzido: fica nítido com o zoom 3)
      const placa = (x, y, s) => {
        const tx = txt(this, x, y, s, 24, '#ffffff', { stroke: '#202030', strokeThickness: 6 }).setOrigin(0.5).setScale(1 / 3).setDepth(5).setAlpha(0.9);
        return tx;
      };
      for (const [x, c] of [[6, 'd'], [11, 'b'], [16, 'l'], [21, 'g'], [26, 'm'], [31, 't']]) {
        placa((x + 1) * T, 4 * T + 6, R.SECOES[c]);
        placa((x + 1) * T, 11.5 * T + 8, R.SECOES[c]);
      }
      placa(7 * T, 2 * T + 4, 'Laticínios'); placa(21 * T, 2 * T + 4, 'Açougue'); placa(35 * T, 2 * T + 4, 'Padaria');
      placa(3.5 * T, 13 * T, 'Congelados'); placa(40 * T, 8.5 * T, 'Hortifrúti');
      placa(15 * T, 21.5 * T, 'CAIXAS'); placa(36.5 * T, 26 * T, 'ENTRADA');
    }

    largou() { this.rodando = true; }

    // ---------------------------------------------------------------- movimento
    livrePx(x, y) {
      // caixa de colisão nos pés: 10 x 6
      for (const [dx, dy] of [[-5, -3], [5, -3], [-5, 3], [5, 3]]) {
        if (!R.livre(Math.floor((x + dx) / T), Math.floor((y + dy) / T))) return false;
      }
      return true;
    }
    casa(j) { return [Math.floor(j.x / T), Math.floor(j.y / T)]; }
    frente(j) { const [cx, cy] = this.casa(j); const d = DIRS[j.dir]; return [cx + d[0], cy + d[1]]; }

    update(time, delta) {
      const dt = Math.min(0.05, delta / 1000);
      if (this.rodando) this.t += dt;
      if (this.rodando && this.memoria && this.t >= R.PONTOS.limite(this.p.listas[0].length)) {
        // acabou o tempo: quem não pagou passa no caixa assim mesmo, sem bônus de tempo
        for (const j of this.jog) if (j.chegou == null) { j.chegou = R.PONTOS.limite(this.p.listas[0].length); j.naoPagou = true; }
        this.encerrar();
      }
      for (const j of this.jog) this.atualizarJogador(j, dt, time);
      if (this.pagando.length) this.decidirCaixa();
      this.seguirGatos();
    }

    atualizarJogador(j, dt, time) {
      const inp = Input.teams[j.t];
      const s = j.spr;
      let mx = 0, my = 0;
      if (this.rodando && !j.ocupado && j.chegou == null && !this.hud.menu) {
        if (this.hud.listaAberta[j.t]) { /* lendo a lista: fica parado */ }
        else if (inp.isDown('left')) { mx = -1; j.dir = 'left'; } else if (inp.isDown('right')) { mx = 1; j.dir = 'right'; }
        else if (inp.isDown('up')) { my = -1; j.dir = 'up'; } else if (inp.isDown('down')) { my = 1; j.dir = 'down'; }
        if (inp.justDown('a') && !this.hud.listaAberta[j.t]) this.apertouA(j);
        if (inp.justDown('b')) this.abrirLista(j);
      }
      const vel = VEL * T * (this.t < j.animoAte ? R.ANIMO.mult : 1);
      if (mx || my) {
        const nx = j.x + mx * vel * dt, ny = j.y + my * vel * dt;
        if (this.livrePx(nx, j.y)) j.x = nx;
        if (this.livrePx(j.x, ny)) j.y = ny;
        // ajuda a entrar nos corredores: centraliza devagar no eixo que não está andando
        if (mx) { const cy = Math.floor(j.y / T) * T + 8; if (this.livrePx(j.x, j.y + Math.sign(cy - j.y))) j.y += Math.sign(cy - j.y) * Math.min(Math.abs(cy - j.y), vel * dt * 0.5); }
        if (my) { const cx = Math.floor(j.x / T) * T + 8; if (this.livrePx(j.x + Math.sign(cx - j.x), j.y)) j.x += Math.sign(cx - j.x) * Math.min(Math.abs(cx - j.x), vel * dt * 0.5); }
        j.passo += dt * 8;
      }
      // quadro do boneco
      const andando = !!(mx || my) || j.andandoSozinho;
      const fr = j.dir === 'down' ? [4, 0, 5, 0] : j.dir === 'up' ? [6, 1, 7, 1] : [8, 2, 9, 2];
      const parado = j.dir === 'down' ? 0 : j.dir === 'up' ? 1 : 2;
      s.setFlipX(j.dir === 'left').setFrame(j.base + (andando ? fr[Math.floor(j.passo) % 4] : parado));
      s.setPosition(j.x, j.y - 4);
      j.marca.setPosition(j.x, j.y - 16 + Math.sin(time / 150));

      if (!this.rodando || j.chegou != null) return;
      const [cx, cy] = this.casa(j);
      // Bruno esquece a lista andando (não só ao abri-la: quem decora a lista também a perde)
      if ((mx || my) && !this.memoria && !this.hud.listaAberta[j.t] && this.podeEsquecer(j)) this.esquecer(j);
      // Bruno achou a lista que tinha esquecido
      if (j.semLista && j.listaEm && cx === j.listaEm[0] && cy === j.listaEm[1]) this.achouLista(j);
      // Jureg viu um gato
      if (j.mania && j.mania.tipo === 'gatos' && !j.ocupado) {
        for (const g of this.gatos) {
          if (!g.visto && R.avista(cx, cy, g.x, g.y, j.mania.visao)) { this.cenaDoGato(j, g); break; }
        }
      }
    }

    // ---------------------------------------------------------------- botões
    apertouA(j) {
      const [fx, fy] = this.frente(j);
      const c = R.dentro(fx, fy) ? R.PLANTA[fy][fx] : '#';
      const h = this.hud;
      if (c === 'C') { this.pagar(j); return; }
      const id = R.dentro(fx, fy) ? this.p.prod[fy][fx] : null;
      if (id && this.memoria) {
        // de memória: pega o que quiser, sem saber se estava na lista (o placar conta no fim)
        if (j.pegos.has(id) || j.errados.has(id)) { h.aviso(j.t, `${R.NOME[id]} já está no carrinho.`, '#ffffff'); return; }
        (this.p.listas[j.t].includes(id) ? j.pegos : j.errados).add(id);
        sfx(this, 'sfx_magia', 0.4);
        Input.buzz(j.t, 'acerto');
        this.pulo(j, id);
        h.aviso(j.t, `+ ${R.NOME[id]}!  (${j.pegos.size + j.errados.size} no carrinho)`, '#ffffff');
        if (j.farejo === id) this.limparFaro(j);
        return;
      }
      if (id) {
        if (j.semLista) { h.aviso(j.t, 'Sem a lista não lembro\no que era pra pegar!', '#ffb04a'); return; }
        if (!this.p.listas[j.t].includes(id)) { h.aviso(j.t, `${R.NOME[id]}? Não está na lista!`, '#ffb04a'); Input.buzz(j.t, 'parede'); return; }
        if (j.pegos.has(id)) { h.aviso(j.t, `${R.NOME[id]} já está no carrinho.`, '#ffffff'); return; }
        j.pegos.add(id);
        j.ultimaPega = this.casa(j);
        sfx(this, 'sfx_magia', 0.4);
        Input.buzz(j.t, 'acerto');
        this.pulo(j, id);
        const faltam = this.p.listas[j.t].length - j.pegos.size;
        if (!faltam) j.tudoEm = this.t; // desempate de quem paga no mesmo quadro
        h.aviso(j.t, faltam ? `+ ${R.NOME[id]}!  (faltam ${faltam})` : `+ ${R.NOME[id]}! Tudo pego!\nCorre pro caixa!`, '#9ee6a0');
        if (j.farejo === id) this.limparFaro(j);
        h.atualizarLista(j.t);
        return;
      }
      // carinho num gato já visto
      const g = this.gatos.find((x) => x.visto && Math.hypot(x.spr.x - j.x, x.spr.y - j.y) < T * 1.6);
      if (g) this.carinho(j, g);
    }
    pulo(j, id) {
      const o = this.add.image(j.x, j.y - 14, 'merc_' + id).setDepth(30);
      this.cams[1 - j.t].ignore(o);
      this.tweens.add({ targets: o, y: o.y - 14, alpha: 0, duration: 700, onComplete: () => o.destroy() });
    }
    pagar(j) {
      const h = this.hud;
      if (this.memoria) {
        if (!j.pegos.size && !j.errados.size) { h.aviso(j.t, 'O carrinho está vazio!', '#ffb04a'); return; }
        j.chegou = this.t;
        sfx(this, 'jingle_encontro', 0.6);
        Input.buzz(j.t, 'captura');
        if (this.jog.every((x) => x.chegou != null)) this.encerrar();
        else h.aviso(j.t, 'Pagou! Agora é esperar\no outro time...', '#9ee6a0');
        return;
      }
      const faltam = this.p.listas[j.t].filter((id) => !j.pegos.has(id));
      if (faltam.length) { h.aviso(j.t, `Ainda faltam ${faltam.length} ${faltam.length > 1 ? 'itens' : 'item'}!`, '#ffb04a'); Input.buzz(j.t, 'bloqueado'); return; }
      j.chegou = this.t;
      sfx(this, 'jingle_encontro', 0.6);
      Input.buzz(j.t, 'captura');
      // o vencedor sai depois de mover os dois (decidirCaixa): no laço, o Time A pagava antes
      if (this.vencedor == null) this.pagando.push(j);
      else h.aviso(j.t, 'Pagou! Mas o outro time foi mais rápido.', '#ffffff');
    }
    decidirCaixa() {
      const v = R.primeiroNoCaixa(this.pagando, this.p.rng);
      this.pagando = [];
      this.vencedor = v; this.fim = true;
      if (window.Torneio) Torneio.vitoria('mercado', v);
      this.hud.vitoria(v);
      const outro = this.jog[1 - v];
      if (outro.chegou === this.jog[v].chegou) this.hud.aviso(outro.t, 'Pagou junto! O outro time levou\nno desempate.', '#ffffff');
    }
    // lista de memória: os dois pagaram (ou o tempo acabou) -> placar
    encerrar() {
      if (this.fim) return;
      this.fim = true;
      this.rodando = false;
      const n = this.p.listas[0].length;
      const res = this.jog.map((j) => R.pontuar({ certos: j.pegos.size, errados: j.errados.size, t: j.chegou }, n));
      // desempate: mais pontos; depois quem pagou antes; depois mais itens certos; senão, EMPATE (null)
      const cmp = (a, b) => [res[a].total - res[b].total, this.jog[b].chegou - this.jog[a].chegou, res[a].certos - res[b].certos].find((d) => Math.abs(d) > 1e-9) || 0;
      const d = cmp(0, 1);
      const v = d > 0 ? 0 : d < 0 ? 1 : null;
      this.vencedor = v;
      if (window.Torneio && v != null) Torneio.vitoria('mercado', v); // empate no torneio: o placar repete o jogo
      this.hud.placar(res, v);
    }
    abrirLista(j) {
      const h = this.hud;
      if (h.listaAberta[j.t]) { h.mostrarLista(j.t, false); return; }
      if (this.memoria) { h.aviso(j.t, 'Lista de memória!\nPuxa pela cabeça...', '#ffd27a'); return; }
      if (this.podeEsquecer(j)) { this.esquecer(j); return; }
      if (j.semLista) { h.aviso(j.t, 'A lista ficou lá atrás!\nVolta pra buscar.', '#ffb04a'); return; }
      h.mostrarLista(j.t, true);
    }
    podeEsquecer(j) {
      // antes de medir a distância a pé (roda a cada quadro andando), o resto das condições;
      // sem mania (j.mania null) nem chega a medir: antes, B depois da primeira pegada dava erro
      const n = this.p.listas[j.t].length;
      if (!R.deveEsquecer(j, Infinity, this.t, n)) return false;
      const [cx, cy] = this.casa(j);
      return R.deveEsquecer(j, R.distancias(cx, cy)(j.ultimaPega[0], j.ultimaPega[1]), this.t, n);
    }
    esquecer(j) {
      const h = this.hud;
      j.esqueceu++;
      j.semLista = true;
      j.listaEm = j.ultimaPega.slice();
      const s = this.add.image(j.listaEm[0] * T + 8, j.listaEm[1] * T + 10, 'merc_lista').setDepth(8);
      this.tweens.add({ targets: s, y: s.y - 3, duration: 400, yoyo: true, repeat: -1 });
      const ex = this.add.image(s.x, s.y - 14, 'exclamacao').setDepth(8).setScale(0.6);
      this.tweens.add({ targets: ex, alpha: 0.3, duration: 300, yoyo: true, repeat: -1 });
      j.listaSpr = [s, ex];
      this.cams[1 - j.t].ignore(j.listaSpr);
      Input.buzz(j.t, 'bloqueado');
      const ult = [...j.pegos].pop();
      h.aviso(j.t, `Cadê a lista?! Esqueci lá\nperto do(a) ${R.NOME[ult]}!`, '#ffb04a');
    }
    achouLista(j) {
      j.semLista = false;
      j.listaEm = null;
      if (j.listaSpr) j.listaSpr.forEach((o) => o.destroy());
      j.listaSpr = null;
      j.proxEsquece = this.t + j.mania.intervalo;
      j.animoAte = this.t + R.ANIMO.dura;
      sfx(this, 'sfx_magia', 0.5);
      Input.buzz(j.t, 'resolvido');
      this.hud.aviso(j.t, 'Achei a lista! Agora não esqueço mais!\n(mais rápido por um tempo)', '#9ee6a0');
    }

    // ---------------------------------------------------------------- gatos
    async cenaDoGato(j, g) {
      g.visto = true;
      j.ocupado = true;
      const h = this.hud;
      const m = j.mania;
      // "!" em cima da cabeça, como quando alguém te vê para batalhar
      const ex = this.add.image(j.x, j.y - 24, 'exclamacao').setDepth(40).setScale(0.9);
      this.cams[1 - j.t].ignore(ex);
      sfx(this, 'jingle_encontro', 0.5);
      Input.buzz(j.t, 'ja');
      await G.wait(this, 600);
      ex.destroy();
      // vai até o gato
      const [cx, cy] = this.casa(j);
      const alvo = R.acessos(g.x, g.y).map((a) => ({ a, p: R.caminho(cx, cy, a[0], a[1]) })).filter((o) => o.p).sort((a, b) => a.p.length - b.p.length)[0];
      if (alvo) {
        j.andandoSozinho = true;
        for (let i = 1; i < alvo.p.length; i++) {
          const [nx, ny] = alvo.p[i];
          const [ox, oy] = alvo.p[i - 1];
          j.dir = nx > ox ? 'right' : nx < ox ? 'left' : ny > oy ? 'down' : 'up';
          await new Promise((r) => this.tweens.add({ targets: j, x: nx * T + 8, y: ny * T + 12, duration: 1000 / VEL, onUpdate: () => { j.passo += 0.25; }, onComplete: r }));
        }
        j.andandoSozinho = false;
        const [px, py] = this.casa(j);
        j.dir = g.x > px ? 'right' : g.x < px ? 'left' : g.y > py ? 'down' : 'up';
      }
      // conversa (A passa mais rápido)
      for (const [quem, texto, seg] of m.falas) {
        await h.falar(j.t, quem === 'tel' ? '☎' : j.nome, preencher(texto, j.op), seg);
        if (quem === 'tel') Input.pattern(j.t, [[80, 0.4, 80], [80, 0.4]]);
      }
      const sim = this.p.rng() < m.chanceSim;
      const lista = sim ? m.sim : m.nao;
      const esposa = j.op.tipo === 'marido' ? (CONFIG.noivos[j.op.idx].esposa || 'Esposa') : 'Esposa';
      await h.falar(j.t, `☎ ${esposa}`, preencher(lista[Math.floor(this.p.rng() * lista.length)], j.op), m.resposta);
      h.fecharFala(j.t);
      if (sim) {
        g.segue = j;
        j.gatosSeguindo.push(g);
        this.tweens.killTweensOf(g.spr);
        this.farejar(j);
      } else {
        j.animoAte = this.t + R.ANIMO.dura;
        h.aviso(j.t, 'Tudo bem... tchau, gatinho!\n(mais rápido por um tempo)', '#ffffff');
      }
      j.ocupado = false;
    }
    // o gato que veio junto fareja o produto da lista mais perto
    farejar(j) {
      this.limparFaro(j);
      const [cx, cy] = this.casa(j);
      const dd = R.distancias(cx, cy);
      let melhor = null;
      for (const id of this.p.listas[j.t]) {
        if (j.pegos.has(id)) continue;
        for (const o of R.ondePegar(this.p.prod, id)) { const d = dd(o.chao[0], o.chao[1]); if (!melhor || d < melhor.d) melhor = { d, id, o }; }
      }
      if (!melhor) { this.hud.aviso(j.t, 'O gatinho vem junto!', '#9ee6a0'); return; }
      j.farejo = melhor.id;
      const [px, py] = melhor.o.prat;
      const aro = this.add.rectangle(px * T + 8, py * T + 8, T + 4, T + 4).setStrokeStyle(2, corInt(j.t)).setDepth(25);
      const pata = txt(this, px * T + 8, py * T - 6, '🐾', 30, '#ffffff').setOrigin(0.5).setScale(1 / 3).setDepth(26);
      this.tweens.add({ targets: [aro, pata], alpha: 0.3, duration: 350, yoyo: true, repeat: -1 });
      this.cams[1 - j.t].ignore([aro, pata]);
      j.farejoSpr = [aro, pata];
      this.hud.aviso(j.t, `O gatinho vem junto e farejou:\n${R.NOME[melhor.id]}! (marcado)`, '#9ee6a0');
    }
    limparFaro(j) {
      if (j.farejoSpr) j.farejoSpr.forEach((o) => o.destroy());
      j.farejoSpr = null; j.farejo = null;
    }
    carinho(j, g) {
      Input.pattern(j.t, [[60, 0.2, 60], [60, 0.2, 60], [60, 0.2]]);
      for (let i = 0; i < 3; i++) {
        const c = this.add.image(g.spr.x + (i - 1) * 6, g.spr.y - 8, 'coracao').setScale(0.5).setDepth(30);
        this.tweens.add({ targets: c, y: c.y - 16, alpha: 0, duration: 800, delay: i * 120, onComplete: () => c.destroy() });
      }
      this.hud.aviso(j.t, 'Prrrr... miau!', '#ffd6e6');
    }
    seguirGatos() {
      for (const g of this.gatos) {
        if (!g.segue) continue;
        const j = g.segue;
        const fila = j.gatosSeguindo.indexOf(g);
        // só guarda o rastro quando o marido anda: parado, o gato fica atrás dele
        const ult = g.hist[g.hist.length - 1];
        if (!ult || Math.hypot(ult[0] - j.x, ult[1] - j.y) > 1) g.hist.push([j.x, j.y]);
        const atras = 12 * (fila + 1);
        if (g.hist.length > atras) {
          const [x, y] = g.hist.shift();
          g.spr.setPosition(x, y - 2).setFlipX(x < g.spr.x);
        }
      }
    }
  }

  // ================================================================ painel
  class Painel extends Phaser.Scene {
    constructor() { super('mercado-hud'); }
    create(data) {
      this.loja = data.loja;
      this.menu = null;
      this.placarC = null;
      this.pausado = false;
      this.listaAberta = [false, false];
      this.since = this.time.now + 300;
      this.partes = [0, 1].map((t) => {
        const ox = t * (HALF + GAP);
        const fundo = this.add.graphics();
        fundo.fillStyle(0x10180f, 0.75).fillRoundedRect(ox + 8, 8, 300, 56, 8);
        const j = this.loja.jog[t];
        txt(this, ox + 18, 12, `${NOMET(t)} • ${j.nome}`, 20, COR(t), { stroke: '#000', strokeThickness: 3 });
        const cont = txt(this, ox + 18, 34, '', 24, '#ffffff');
        const frente = txt(this, ox + HALF / 2, H - 26, '', 22, '#ffffff', { backgroundColor: '#10180fcc', padding: { x: 8, y: 2 } }).setOrigin(0.5);
        const aviso = txt(this, ox + HALF / 2, H * 0.28, '', 28, '#ffffff', { align: 'center', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setAlpha(0).setDepth(20);
        const conta = txt(this, ox + HALF / 2, H / 2 - 40, '', 34, '#ffffff', { pixel: true, stroke: '#202030', strokeThickness: 8 }).setOrigin(0.5).setDepth(30);
        const lista = this.add.container(0, 0).setDepth(15).setVisible(false);
        const fala = this.add.container(0, 0).setDepth(25).setVisible(false);
        const dica = txt(this, ox + 300, 38, this.loja.memoria ? 'de memória' : 'B: lista', 20, '#c8f0b0', { stroke: '#000', strokeThickness: 3 }).setOrigin(1, 0);
        return { ox, cont, frente, aviso, conta, lista, fala, dica, pularFala: null };
      });
      // um relógio em cada painel (um só, em cima da divisória, cobria o nome do Time B)
      this.relogio = [0, 1].map((t) => txt(this, t * (HALF + GAP) + 300, 12, '', 20, '#ffffff', { stroke: '#000', strokeThickness: 3 }).setOrigin(1, 0));
      [0, 1].forEach((t) => this.atualizarLista(t));
      this.contagem();
    }
    async contagem() {
      for (const t of [0, 1]) this.mostrarLista(t, true); // começa mostrando a lista
      if (this.loja.memoria) {
        // lista de memória: um tempo para decorar (mais itens, mais tempo) e depois some de vez
        const seg = Math.round(4 + 1.2 * this.loja.p.listas[0].length);
        for (let k = seg; k > 0; k--) {
          for (const p of this.partes) p.conta.setText(`DECOREM A LISTA!  ${k}`).setFontSize(18).setAlpha(1).setY(H - 50);
          if (k <= 3) sfx(this, 'sfx_passo', 0.6);
          await G.wait(this, 1000);
        }
        for (const t of [0, 1]) this.mostrarLista(t, false);
        for (const p of this.partes) p.conta.setFontSize(34).setY(H / 2 - 40);
      }
      for (const s of ['3', '2', '1', 'JÁ!']) {
        for (const p of this.partes) { p.conta.setText(s).setScale(1.6).setAlpha(1); this.tweens.add({ targets: p.conta, scale: 1, duration: 300 }); }
        if (s === 'JÁ!') { sfx(this, 'sfx_magia', 0.6); for (const t of [0, 1]) this.mostrarLista(t, false); this.loja.largou(); } else sfx(this, 'sfx_passo', 0.8);
        await G.wait(this, 800);
      }
      for (const p of this.partes) this.tweens.add({ targets: p.conta, alpha: 0, duration: 300 });
    }
    aviso(t, s, cor) {
      const p = this.partes[t];
      p.aviso.setText(s).setColor(cor || '#ffffff').setAlpha(1).setScale(1.15);
      this.tweens.killTweensOf(p.aviso);
      this.tweens.add({ targets: p.aviso, scale: 1, duration: 200 });
      this.tweens.add({ targets: p.aviso, alpha: 0, delay: 1800, duration: 500 });
    }
    // lista de compras no canto da metade do time
    atualizarLista(t) {
      const p = this.partes[t], j = this.loja.jog[t], lista = this.loja.p.listas[t];
      p.lista.removeAll(true);
      const w = 230, lh = 26, h = 44 + lista.length * lh, x = p.ox + HALF - w - 10, y = 74;
      const g = this.add.graphics();
      g.fillStyle(0xfffdf0, 0.97).fillRoundedRect(x, y, w, h, 6).lineStyle(3, 0x202030, 1).strokeRoundedRect(x, y, w, h, 6);
      for (let i = 0; i < lista.length; i++) g.lineStyle(1, 0xa0c0e0, 0.8).lineBetween(x + 8, y + 40 + i * lh + lh - 2, x + w - 8, y + 40 + i * lh + lh - 2);
      p.lista.add(g);
      p.lista.add(txt(this, x + w / 2, y + 8, 'LISTA', 14, '#c03060', { pixel: true }).setOrigin(0.5, 0));
      lista.forEach((id, i) => {
        const ok = j.pegos.has(id);
        const yy = y + 40 + i * lh;
        p.lista.add(this.add.image(x + 22, yy + 11, 'merc_' + id).setScale(1.2).setAlpha(ok ? 0.45 : 1));
        const tx = txt(this, x + 40, yy, R.NOME[id], 24, ok ? '#909090' : '#202030');
        p.lista.add(tx);
        if (ok) {
          p.lista.add(this.add.rectangle(x + 40, yy + 13, tx.width, 2, 0x606060).setOrigin(0, 0.5));
          p.lista.add(txt(this, x + w - 14, yy, '✔', 24, '#2a9a4a').setOrigin(1, 0));
        }
      });
    }
    mostrarLista(t, on) { this.listaAberta[t] = on; this.partes[t].lista.setVisible(on); }
    falar(t, quem, texto, seg) {
      const p = this.partes[t];
      p.fala.removeAll(true);
      const x = p.ox + 8, y = H - 136, w = HALF - 16, h = 124;
      p.fala.add(G.box(this, x, y, w, h));
      p.fala.add(txt(this, x + 20, y + 14, quem, 12, '#c03060', { pixel: true }));
      if (quem.startsWith('☎')) p.fala.add(this.add.image(x + w - 44, y + 34, 'merc_celular').setScale(3));
      const tx = txt(this, x + 20, y + 40, '', 30, '#202030', { wordWrap: { width: w - 40 } });
      p.fala.add(tx);
      p.fala.setVisible(true);
      return new Promise((res) => {
        let i = 0;
        const tip = this.time.addEvent({ delay: 18, repeat: texto.length, callback: () => { i += 2; tx.setText(texto.slice(0, i)); } });
        const fim = this.time.delayedCall(seg * 1000, () => { p.pularFala = null; tip.remove(); tx.setText(texto); res(); });
        p.pularFala = { desde: this.time.now + 350, ir: () => { fim.remove(); tip.remove(); tx.setText(texto); p.pularFala = null; res(); } };
      });
    }
    fecharFala(t) { this.partes[t].fala.setVisible(false); }

    update(time) {
      if (this.menu) { this.lerMenu(time); return; }
      if (this.placarC) {
        if (time > this.placarDesde && Input.anyJustDown('a')) {
          this.placarC.destroy(); this.placarC = null;
          const v = this.loja.vencedor;
          const titulo = v == null ? 'EMPATE!' : `${NOMET(v).toUpperCase()} VENCEU!`;
          this.abrirMenu(titulo, (window.Torneio && Torneio.ativo ? ['Ver o placar do torneio'] : ['Revanche', 'Escolher de novo', 'Voltar aos modos']), v == null ? '#ffffff' : COR(v), v, (k) => this.sair(window.Torneio && Torneio.ativo ? 'torneio' : k));
        }
        return;
      }
      if (time < this.since) return;
      const loja = this.loja;
      if (!this.pausado && !loja.fim && loja.rodando && (Input.keyTapped('Escape') || Input.anyJustDown('start'))) { this.pausar(); return; }
      // na lista de memória o relógio conta para trás (em amarelo) até o limite
      const relogio = G.fmtTime((loja.memoria ? Math.max(0, R.PONTOS.limite(loja.p.listas[0].length) - loja.t) : loja.t) * 1000);
      this.relogio.forEach((r) => r.setText(relogio).setColor(loja.memoria ? '#fff27a' : '#ffffff'));
      for (const t of [0, 1]) {
        const p = this.partes[t], j = loja.jog[t];
        if (p.pularFala && time > p.pularFala.desde && Input.teams[t].justDown('a')) p.pularFala.ir();
        p.cont.setText(j.chegou != null ? `PAGOU em ${G.fmtTime(j.chegou * 1000)}` : loja.memoria ? `Carrinho: ${j.pegos.size + j.errados.size} ${j.pegos.size + j.errados.size === 1 ? 'item' : 'itens'}` : (j.semLista ? `Carrinho: ${j.pegos.size}/?  (sem lista!)` : `Carrinho: ${j.pegos.size}/${loja.p.listas[j.t].length}`));
        // o que está na frente
        const [fx, fy] = loja.frente(j);
        let s = '';
        if (R.dentro(fx, fy)) {
          const id = loja.p.prod[fy][fx];
          if (id) s = `${R.NOME[id]}${!j.pegos.has(id) && (loja.memoria || (!j.semLista && loja.p.listas[j.t].includes(id))) ? '  •  A: pegar' : ''}`;
          else if (R.PLANTA[fy][fx] === 'C') s = j.pegos.size === loja.p.listas[j.t].length ? 'Caixa  •  A: pagar' : 'Caixa';
        }
        p.frente.setText(s).setVisible(!!s && j.chegou == null);
      }
    }

    // ---------------------------------------------------------------- menus (pausa e fim)
    abrirMenu(titulo, ops, cor, quem, aoEscolher, podeFechar) {
      const c = this.add.container(0, 0).setDepth(100);
      c.add(this.add.rectangle(W / 2, H / 2, W, H, 0x081008, 0.82));
      c.add(txt(this, W / 2, 150, titulo, 28, cor || '#c8f0b0', { pixel: true, stroke: '#202030', strokeThickness: 8, align: 'center' }).setOrigin(0.5));
      const itens = ops.map((s, i) => { const t = txt(this, W / 2 - 180, 240 + i * 56, s, 36, '#ffffff'); c.add(t); return t; });
      const cur = txt(this, 0, 0, '▶', 30, '#ff8fb8'); c.add(cur);
      c.add(txt(this, W / 2, 440, podeFechar ? 'A: escolher   •   B ou Start: continuar' : 'A: escolher', 24, '#a8c0a0').setOrigin(0.5));
      if (podeFechar && quem != null) c.add(txt(this, W / 2, 474, `Pausado pelo ${CONFIG.times[quem].nome}: só ele escolhe (Esc também vale)`, 22, CONFIG.times[quem].cor).setOrigin(0.5));
      this.menu = { c, itens, cur, idx: 0, quem, aoEscolher, podeFechar, since: this.time.now + 300, comPad: quem != null && !!Input.padFor(quem) };
      this.marcar();
    }
    marcar() {
      const m = this.menu;
      const it = m.itens[m.idx];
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
      this.scene.pause('mercado-loja');
      this.tweens.pauseAll();
      this.time.paused = true; // a conversa do Jureg também para
      this.sound.pauseAll();
      this.abrirMenu('PAUSA', ['Continuar', 'Escolher de novo', Torneio.rotulo()], '#c8f0b0', G.quemPausou(), (k) => {
        this.pausado = false;
        this.tweens.resumeAll();
        this.time.paused = false;
        if (k === 0) { Input.teams.forEach((x) => x.engolir()); this.scene.resume('mercado-loja'); this.sound.resumeAll(); }
        else this.sair(k);
      }, true);
    }
    // placar da lista de memória: o que cada time acertou, errou, o bônus de tempo e o total
    placar(res, v) {
      const loja = this.loja, n = loja.p.listas[0].length;
      const c = this.add.container(0, 0).setDepth(95);
      c.add(this.add.rectangle(W / 2, H / 2, W, H, 0x081008, 0.88));
      c.add(txt(this, W / 2, 22, 'PLACAR', 24, '#c8f0b0', { pixel: true, stroke: '#202030', strokeThickness: 6 }).setOrigin(0.5, 0));
      [0, 1].forEach((t) => {
        const r = res[t], j = loja.jog[t], x = t === 0 ? W * 0.26 : W * 0.74;
        const lin = (y, a, b, cor) => { c.add(txt(this, x - 170, y, a, 26, cor || '#ffffff')); c.add(txt(this, x + 170, y, b, 26, cor || '#ffffff').setOrigin(1, 0)); };
        c.add(txt(this, x, 78, `${NOMET(t).toUpperCase()} • ${j.nome}`, 12, COR(t), { pixel: true }).setOrigin(0.5, 0));
        lin(112, `✔ Da lista: ${r.certos}`, `+${r.certos}`, '#9ee6a0');
        lin(144, `✖ Fora da lista: ${r.errados}`, r.errados ? `-${r.errados}` : '0', '#ffb04a');
        lin(176, `… Faltaram: ${r.faltaram}`, '0', '#a8b0a8');
        lin(208, j.naoPagou ? '⏱ Não pagou a tempo' : `⏱ Caixa em ${G.fmtTime(j.chegou * 1000)}`, `+${r.tempo.toFixed(1)}`, '#bfe8ff');
        c.add(this.add.rectangle(x, 246, 340, 2, 0xffffff, 0.5));
        lin(256, 'TOTAL', r.total.toFixed(1), t === v ? '#fff27a' : '#ffffff');
        if (t === v) c.add(txt(this, x, 300, '★ VENCEU! ★', 16, COR(t), { pixel: true, stroke: '#202030', strokeThickness: 6 }).setOrigin(0.5, 0));
      });
      // a lista de verdade de cada time, para conferir (cada um tinha a sua)
      [0, 1].forEach((t) => {
        const cx = t === 0 ? W * 0.26 : W * 0.74, j = loja.jog[t];
        const cols = n <= 6 ? 2 : 3, cw = cols === 2 ? 210 : 150, rh = n <= 6 ? 30 : 28;
        c.add(txt(this, cx, 344, 'A LISTA ERA:', 11, '#c8f0b0', { pixel: true }).setOrigin(0.5, 0));
        loja.p.listas[t].forEach((id, i) => {
          const x = cx + (i % cols - (cols - 1) / 2) * cw - cw / 2 + 6, y = 370 + Math.floor(i / cols) * rh;
          const cor = j.pegos.has(id) ? '#9ee6a0' : '#ffffff';
          c.add(this.add.image(x + 10, y + 10, 'merc_' + id).setScale(1.1));
          const tx = txt(this, x + 24, y, R.NOME[id], cols === 2 ? 20 : 17, cor);
          if (tx.width > cw - 30) tx.setScale((cw - 30) / tx.width);
          c.add(tx);
        });
      });
      c.add(txt(this, W / 2, H - 24, `+1 por produto da lista, -1 por produto de fora, +1 a cada ${R.PONTOS.segPorPonto(n)} s que sobraram  •  A: continuar`, 19, '#a8c0a0').setOrigin(0.5));
      this.placarC = c;
      this.placarDesde = this.time.now + 1500;
      sfx(this, 'jingle_encontro', 0.7);
      for (let i = 0; i < 30; i++) {
        const r = this.add.rectangle(Phaser.Math.Between(0, W), -20, 8, 14, Phaser.Math.RND.pick([corInt(v), 0xfff27a, 0xffffff])).setDepth(96);
        this.tweens.add({ targets: r, y: H + 20, angle: Phaser.Math.Between(-360, 360), duration: Phaser.Math.Between(1800, 3200), delay: Phaser.Math.Between(0, 1200), onComplete: () => r.destroy() });
      }
    }
    vitoria(t) {
      const loja = this.loja;
      const b = txt(this, W / 2, H / 2 - 30, `${NOMET(t).toUpperCase()}\nPASSOU NO CAIXA!`, 28, COR(t), { pixel: true, stroke: '#202030', strokeThickness: 8, align: 'center' }).setOrigin(0.5).setDepth(90).setScale(0);
      this.tweens.add({ targets: b, scale: 1, duration: 500, ease: 'Back.easeOut' });
      for (let i = 0; i < 40; i++) {
        const r = this.add.rectangle(Phaser.Math.Between(0, W), -20, 8, 14, Phaser.Math.RND.pick([corInt(t), 0xfff27a, 0xffffff, 0x9ee6a0])).setDepth(89);
        this.tweens.add({ targets: r, y: H + 20, angle: Phaser.Math.Between(-360, 360), duration: Phaser.Math.Between(1800, 3200), delay: Phaser.Math.Between(0, 1200), onComplete: () => r.destroy() });
      }
      this.time.delayedCall(3000, () => {
        b.destroy();
        const j = loja.jog[t];
        this.abrirMenu(`${NOMET(t).toUpperCase()} VENCEU!\n${j.nome} em ${G.fmtTime(j.chegou * 1000)}`, (window.Torneio && Torneio.ativo ? ['Ver o placar do torneio'] : ['Revanche', 'Escolher de novo', 'Voltar aos modos']), COR(t), t, (k) => this.sair(window.Torneio && Torneio.ativo ? 'torneio' : k));
      });
    }
    sair(k) {
      this.sound.stopAll();
      Music.silence(); // destrói a música (só parar deixava um som sobrando a cada saída)
      const dados = this.loja.dados;
      this.scene.stop('mercado-loja');
      this.scene.start(k === 'torneio' ? 'torneio-placar' : k === 0 ? 'mercado-loja' : k === 1 ? 'mercado' : Torneio.volta(), k === 0 ? dados : undefined); // start também fecha este painel
    }
  }

  if (window.Modos && !Modos.find((x) => x.id === 'mercado')) {
    Modos.push({ id: 'mercado', nome: 'Mercado', desc: 'Pegue tudo da lista\ne passe no caixa', icone: 'merc_lista', cena: 'mercado', pronto: true });
  }
  window.MercadoScenes = [Escolha, Loja, Painel];
})();
