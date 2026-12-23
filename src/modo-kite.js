// Corrida de Kite: cada time escolhe quem veleja (um marido ou a noiva) e o número de voltas, e as
// duas correm ao mesmo tempo em tela dividida. As regras (física, boias, águas-vivas, rajadas, linha
// cortada) ficam em src/kite-regras.js; aqui é só a tela:
//  - 'kite': escolha de quem veleja e das voltas;
//  - 'kite-corrida': o mar, com uma câmera para cada time;
//  - 'kite-hud': o painel por cima (voltas, posição, recargas, mapinha, avisos, pausa e fim).
(function () {
  const { W, H, HALF, GAP, txt } = G;
  const K = window.KiteRegras;
  const COR = (t) => CONFIG.times[t].cor;
  const NOME = (t) => CONFIG.times[t].nome;
  const corInt = (t) => G.hexToInt(COR(t));
  const sfx = (scene, key, volume) => { if (scene.cache.audio.exists(key) && G.somLivre(scene)) scene.sound.play(key, { volume: volume || 0.6 }); };

  // quem pode velejar por um time: os maridos (os do time primeiro) e a noiva do time
  function opcoes(t) {
    const meus = [], outros = [], pode = window.Torneio && Torneio.maridos(t); // no torneio, só os do time (e o coringa)
    CONFIG.noivos.forEach((n, idx) => (pode && !pode.includes(idx) ? [] : n.time === t + 1 ? meus : outros).push({ tipo: 'marido', idx, nome: n.nome }));
    return meus.concat(outros, [{ tipo: 'noiva', t, nome: `Noiva do ${NOME(t)}` }]);
  }
  // textura e quadro do boneco de quem veleja
  function boneco(scene, op) {
    if (op.tipo === 'noiva') return { tex: 'noivas', frame: op.t * 10, esc: 1 };
    const look = G.groomLook(scene, op.idx);
    return { tex: look.walkTex, frame: look.base, esc: look.esc };
  }
  const MAPA_W = 150, MAPA_H = 94; // tamanho do mapinha no painel
  const mesmo = (a, b) => a.tipo === 'marido' && b.tipo === 'marido' && a.idx === b.idx;

  function estrelas(scene) {
    const g = scene.add.graphics();
    for (let i = 0; i < 70; i++) {
      g.fillStyle(Phaser.Display.Color.GetColor(200 + Math.random() * 55, 230, 255), Math.random() * 0.6 + 0.2);
      g.fillRect(Math.random() * W, Math.random() * H, 2, 2);
    }
  }

  // ================================================================ escolha
  class Escolha extends Phaser.Scene {
    constructor() { super('kite'); }
    create() {
      this.cameras.main.setBackgroundColor('#10243a');
      estrelas(this);
      this.ops = [opcoes(0), opcoes(1)];
      if (!Escolha.ultimo) Escolha.ultimo = { idx: [0, 0], voltas: 3 };
      this.idx = Escolha.ultimo.idx.map((i, t) => Math.min(i, this.ops[t].length - 1)); // no torneio a lista é menor
      this.voltas = Escolha.ultimo.voltas;
      this.pronto = [false, false];
      this.leaving = false;

      txt(this, W / 2, 34, 'CORRIDA DE KITE', 22, '#bfe8ff', { pixel: true, stroke: '#1a4a70', strokeThickness: 7 }).setOrigin(0.5);
      txt(this, W / 2, 74, 'Cada time escolhe quem veleja', 28, '#ffffff').setOrigin(0.5);
      this.cols = [0, 1].map((t) => {
        const x = t === 0 ? W * 0.27 : W * 0.73;
        txt(this, x, 112, NOME(t).toUpperCase(), 14, COR(t), { pixel: true }).setOrigin(0.5);
        const pipa = this.add.image(x + 60, 178, 'kite_pipa').setScale(5).setTint(corInt(t));
        const linha = this.add.graphics();
        const prancha = this.add.rectangle(x, 300, 110, 16, 0xffd24a).setStrokeStyle(3, 0x202030);
        const spr = this.add.image(x, 262, 'noivas', 0).setScale(6);
        linha.lineStyle(2, 0xffffff, 0.8).lineBetween(x + 20, 244, x + 60, 192);
        const nome = txt(this, x, 334, '', 30, '#ffffff').setOrigin(0.5);
        const setas = txt(this, x, 368, '▲ ▼ trocar', 22, '#8ab0d0').setOrigin(0.5);
        const status = txt(this, x, 398, '', 26, '#9ee6a0').setOrigin(0.5);
        this.tweens.add({ targets: pipa, y: 170, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        return { x, spr, nome, setas, status, prancha, pipa };
      });
      this.voltasTxt = txt(this, W / 2, 452, '', 30, '#fff27a').setOrigin(0.5);
      this.msg = txt(this, W / 2, 486, '', 24, '#ffb0c8').setOrigin(0.5);
      txt(this, W / 2, 522, 'Cima/baixo: quem veleja  •  Esq./dir.: voltas  •  A: pronto  •  B: voltar', 21, '#7a90b0').setOrigin(0.5);
      this.since = this.time.now + 300;
      this.atualizar();
      Music.play(this, 'musica_titulo');
    }
    atualizar() {
      for (const t of [0, 1]) {
        const c = this.cols[t];
        const op = this.ops[t][this.idx[t]];
        const b = boneco(this, op);
        c.spr.setTexture(b.tex, b.frame).setScale(6 * b.esc);
        c.nome.setText(op.nome);
        c.status.setText(this.pronto[t] ? '✔ Pronto!' : 'A quando estiver pronto').setColor(this.pronto[t] ? '#9ee6a0' : '#8ab0d0');
      }
      this.voltasTxt.setText(`VOLTAS:  ◀ ${this.voltas} ▶`);
    }
    conflito() { return mesmo(this.ops[0][this.idx[0]], this.ops[1][this.idx[1]]); }
    largar() {
      if (this.conflito()) { this.msg.setText('Os dois times escolheram o mesmo marido!'); return; }
      this.leaving = true;
      Escolha.ultimo = { idx: this.idx.slice(), voltas: this.voltas };
      this.scene.start('kite-corrida', { quem: [0, 1].map((t) => this.ops[t][this.idx[t]]), voltas: this.voltas });
    }
    update(time) {
      if (this.leaving || time < this.since) return;
      if (Input.keyTapped('Escape')) { this.leaving = true; this.scene.start(Torneio.volta()); return; }
      // Start não larga sem os dois times prontos (quem aperta achando que é a pausa não atropela a escolha do outro)
      if (Input.anyJustDown('start') || Input.keyTapped('Digit1') || Input.keyTapped('Digit2')) {
        if (this.pronto[0] && this.pronto[1]) { this.largar(); return; }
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
        if (inp.menu('left', time) && this.voltas > 1) { this.voltas--; mudou = true; }
        else if (inp.menu('right', time) && this.voltas < 5) { this.voltas++; mudou = true; }
        if (inp.justDown('a') && !this.pronto[t]) {
          if (this.conflito()) { this.msg.setText(`${this.ops[t][this.idx[t]].nome} já veleja pelo outro time!`); continue; }
          this.pronto[t] = true; mudou = true;
          Input.rumble(t, 150, 0.5);
          this.tweens.add({ targets: this.cols[t].spr, y: 250, duration: 120, yoyo: true });
        } else if (inp.justDown('b')) {
          if (this.pronto[t]) { this.pronto[t] = false; mudou = true; }
          else if (!this.pronto[1 - t]) { this.leaving = true; this.scene.start(Torneio.volta()); return; }
        }
      }
      if (mudou) { this.msg.setText(''); this.atualizar(); }
      if (this.pronto[0] && this.pronto[1]) this.largar();
    }
  }

  // ================================================================ corrida
  class Corrida extends Phaser.Scene {
    constructor() { super('kite-corrida'); }
    create(data) {
      this.dados = data;
      const M = K.MAPA;
      this.c = K.novaCorrida({ voltas: data.voltas });
      this.rodando = false;
      this.fim = false;

      // câmeras: uma para cada metade da tela (a cena é reaproveitada: tira a câmera extra da corrida anterior)
      while (this.cameras.cameras.length > 1) this.cameras.remove(this.cameras.cameras[1]);
      const camA = this.cameras.main.setViewport(0, 0, HALF, H);
      const camB = this.cameras.add(HALF + GAP, 0, HALF, H);
      this.cams = [camA, camB];
      for (const cam of this.cams) cam.setBounds(0, 0, M.w, M.h).setBackgroundColor('#1e6fa8');

      // mar
      if (!this.textures.exists('kite_agua')) {
        const cv = this.textures.createCanvas('kite_agua', 64, 64);
        const x = cv.getContext();
        x.fillStyle = '#2a7fbf'; x.fillRect(0, 0, 64, 64);
        x.fillStyle = '#3a90cf';
        for (const [a, b] of [[6, 10], [30, 4], [44, 28], [14, 40], [50, 52], [24, 58]]) x.fillRect(a, b, 8, 2);
        x.fillStyle = '#7cc4ef';
        for (const [a, b] of [[8, 9], [46, 27], [16, 39]]) x.fillRect(a, b, 4, 1);
        cv.refresh();
      }
      this.agua = this.add.tileSprite(0, 0, M.w, M.h, 'kite_agua').setOrigin(0).setScale(1);
      const g = this.add.graphics();
      // praia
      g.fillStyle(0xf0d898, 1).fillRect(0, 0, M.praia, M.h);
      g.fillStyle(0xd8bc78, 1).fillRect(M.praia - 30, 0, 30, M.h);
      g.fillStyle(0xffffff, 0.5).fillRect(M.praia, 0, 8, M.h);
      // fora da pista: mar fundo e escuro, atrás dos paredões
      if (!this.textures.exists('kite_fora')) {
        const CEL = 40, cw = Math.ceil(M.w / CEL), ch = Math.ceil(M.h / CEL);
        const cv = this.textures.createCanvas('kite_fora', cw, ch);
        const x = cv.getContext();
        for (let cy = 0; cy < ch; cy++) {
          for (let cx = 0; cx < cw; cx++) {
            const p = { x: cx * CEL + CEL / 2, y: cy * CEL + CEL / 2 };
            if (p.x < M.praia) continue;
            const d = K.pertoDaPista(p).d - M.pista;
            if (d < 20) continue;
            x.fillStyle = d < 160 ? 'rgba(20,60,100,0.45)' : 'rgba(12,40,72,0.62)';
            x.fillRect(cx, cy, 1, 1);
          }
        }
        cv.refresh();
      }
      this.add.image(0, 0, 'kite_fora').setOrigin(0).setScale(40);
      // paredões de pedra em volta da pista
      const TINTAS = [0xffffff, 0xe8e4f0, 0xd8dce8, 0xf0ece0];
      for (const p of M.paredes) {
        this.add.image(p.x, p.y, 'kite_pedra').setScale(p.r * 2 / 16 * M.arteParede).setFlipX(p.v % 2 === 1).setTint(TINTAS[p.v]);
      }
      // pedras e ilha
      for (const r of M.pedras) {
        if (r.ilha) {
          g.fillStyle(0x9ad6f0, 0.6).fillCircle(r.x, r.y, r.r + 40);
          g.fillStyle(0xf0d898, 1).fillCircle(r.x, r.y, r.r);
          g.fillStyle(0x6cbf5a, 1).fillCircle(r.x + 20, r.y - 10, r.r * 0.6);
          for (const [dx, dy] of [[-120, -60], [60, -140], [150, 60], [-40, 110], [0, -20]]) this.add.image(r.x + dx, r.y + dy, 'kite_palmeira').setScale(6);
        } else {
          g.fillStyle(0x9ad6f0, 0.5).fillCircle(r.x, r.y, r.r + 18);
          g.fillStyle(0x6a6a78, 1).fillCircle(r.x, r.y, r.r);
          g.fillStyle(0x8a8a98, 1).fillCircle(r.x - r.r * 0.3, r.y - r.r * 0.3, r.r * 0.5);
        }
      }
      // largada e chegada: faixa quadriculada
      const L = M.largada;
      for (let y = L.y - L.r; y < L.y + L.r; y += 24) {
        for (let k = 0; k < 2; k++) {
          g.fillStyle(((y - L.y) / 24 + k) % 2 === 0 ? 0xffffff : 0x202030, 0.9).fillRect(L.x - 12 + k * 12, y, 12, 24);
        }
      }
      txt(this, L.x, L.y - L.r - 40, 'LARGADA / CHEGADA', 28, '#ffffff', { stroke: '#202030', strokeThickness: 5 }).setOrigin(0.5);
      // boias
      M.boias.forEach((b, i) => {
        this.add.circle(b.x, b.y, M.raioBoia, 0xffffff, 0.06).setStrokeStyle(3, 0xffffff, 0.25);
        this.add.image(b.x, b.y, 'kite_boia').setScale(5);
        txt(this, b.x, b.y + 56, String(i + 1), 30, '#ffffff', { pixel: true, stroke: '#202030', strokeThickness: 6 }).setOrigin(0.5);
      });
      // águas-vivas e rajadas
      // águas-vivas: pulsam devagar; quando vão atrás de alguém, pulsam rápido e ficam vermelhas
      this.jelly = this.c.aguasVivas.map((j) => this.add.image(j.x, j.y, 'kite_agua_viva').setScale(3.4).setDepth(2));
      this.jellyFase = this.c.aguasVivas.map(() => Math.random() * 6);
      this.avisoVem = [0, 0]; // quando avisou "vem atrás" pela última vez (para não repetir toda hora)
      this.gVento = this.add.graphics();
      this.gLinhas = this.add.graphics().setDepth(8);

      // velejadoras
      this.riders = [0, 1].map((t) => {
        const b = boneco(this, data.quem[t]);
        const prancha = this.add.rectangle(0, 0, 46, 12, 0xffd24a).setStrokeStyle(2, 0x202030).setDepth(5);
        const spr = this.add.image(0, 0, b.tex, b.frame).setScale(3 * b.esc).setDepth(6);
        const pipa = this.add.image(0, 0, 'kite_pipa').setScale(3.2).setTint(corInt(t)).setDepth(9);
        const espuma = this.add.circle(0, 0, 26, 0xffffff, 0).setStrokeStyle(3, 0xffffff, 0.7).setDepth(4).setVisible(false);
        const nome = txt(this, 0, 0, NOME(t), 18, COR(t), { pixel: false, stroke: '#202030', strokeThickness: 4 }).setOrigin(0.5).setDepth(10);
        return { prancha, spr, pipa, espuma, nome, rastro: 0 };
      });
      // do próprio time: aro na próxima boia e seta apontando para ela
      this.guias = [0, 1].map((t) => {
        const aro = this.add.circle(0, 0, M.raioBoia, 0, 0).setStrokeStyle(6, corInt(t), 0.9).setDepth(3);
        const seta = this.add.triangle(0, 0, 0, -12, 26, 0, 0, 12, corInt(t)).setStrokeStyle(2, 0x202030).setDepth(11);
        this.tweens.add({ targets: aro, scale: 1.1, duration: 500, yoyo: true, repeat: -1 });
        this.cams[1 - t].ignore([aro, seta]);
        return { aro, seta };
      });
      for (const t of [0, 1]) this.cams[t].startFollow(this.riders[t].spr, true, 0.12, 0.12);
      this.desenhar();

      this.scene.launch('kite-hud', { corrida: this });
      this.hud = this.scene.get('kite-hud');
      Music.play(this, 'musica_batalha');
    }
    largou() { this.rodando = true; }

    update(time, delta) {
      const dt = Math.min(0.05, delta / 1000);
      this.agua.tilePositionX += dt * 6;
      this.agua.tilePositionY += dt * 3;
      if (this.rodando) {
        const cmds = [0, 1].map((t) => {
          const inp = Input.teams[t];
          return { esq: inp.isDown('left'), dir: inp.isDown('right'), freio: inp.isDown('down'), a: inp.justDown('a'), b: inp.justDown('b') };
        });
        const ev = K.passo(this.c, dt, cmds);
        for (const e of ev) this.evento(e);
      }
      this.desenhar(time);
    }

    // tesourada: um aro mostra o alcance e uma tesoura abre e fecha em volta da velejadora
    animarTesoura(t, acertou) {
      const spr = this.riders[t].spr, cor = acertou ? 0x9ee6a0 : 0xffffff;
      const aro = this.add.graphics({ x: spr.x, y: spr.y }).setDepth(40);
      aro.lineStyle(4, cor, 0.9).strokeCircle(0, 0, K.FIS.corte.alcance);
      aro.setScale(0.2);
      this.tweens.add({ targets: aro, scale: 1, alpha: 0, duration: 380, ease: 'Cubic.easeOut', onComplete: () => aro.destroy() });
      const tes = this.add.container(spr.x, spr.y - 40).setDepth(41);
      let sobe = 0; // a tesoura acompanha a velejadora
      const seguir = () => { if (!tes.active) return; aro.setPosition(spr.x, spr.y); tes.setPosition(spr.x, spr.y - 40 - sobe); };
      this.events.on('update', seguir);
      tes.once('destroy', () => this.events.off('update', seguir));
      const lamina = (lado) => {
        const g = this.add.graphics();
        g.fillStyle(0xe8eef4, 1).fillTriangle(0, -3, 0, 3, 30, 0); // lâmina
        g.lineStyle(3, acertou ? 0xff5070 : 0xffb04a, 1).strokeCircle(-8, lado * 6, 6); // cabo
        g.setAngle(-lado * 35);
        tes.add(g);
        return g;
      };
      const a = lamina(1), b = lamina(-1);
      tes.setScale(0.4);
      this.tweens.add({ targets: tes, scale: 1.6, duration: 140, ease: 'Back.easeOut' });
      this.tweens.add({ targets: [a, b], angle: 0, duration: 110, delay: 140, yoyo: true, repeat: 1 }); // snip-snip
      this.tweens.add({ targets: tes, alpha: 0, duration: 260, delay: 520, onUpdate: (tw) => { sobe = 24 * tw.progress; }, onComplete: () => tes.destroy() });
      if (!acertou) sfx(this, 'sfx_fuga', 0.25);
    }

    evento(e) {
      const h = this.hud;
      switch (e.t) {
        case 'cortou':
          sfx(this, 'sfx_golpe', 0.7);
          Input.buzz(e.alvo, 'golpe'); Input.buzz(e.k, 'acertou_golpe');
          h.aviso(e.k, 'CORTOU A LINHA!', '#9ee6a0');
          h.aviso(e.alvo, 'LINHA CORTADA!\nNade até a pipa', '#ff6070');
          this.cams[e.alvo].shake(250, 0.01);
          break;
        case 'pipaCaiu': h.aviso(e.k, 'A pipa caiu na água!\nVai buscar!', '#ffffff'); break;
        case 'achouPipa': Input.buzz(e.k, 'acerto'); h.aviso(e.k, `Aperte A para amarrar!`, '#fff27a'); break;
        case 'amarra': Input.rumble(e.k, 50, 0.3); h.amarra(e.k, e.n, e.de); break;
        case 'amarrou': sfx(this, 'sfx_magia', 0.5); h.amarra(e.k, 0, 0); h.aviso(e.k, 'Amarrou! Bora!', '#9ee6a0'); break;
        case 'aguaViva':
          sfx(this, 'sfx_fuga', 0.5);
          Input.buzz(e.k, 'bloqueado');
          h.aviso(e.k, 'ÁGUA-VIVA! Ai!', '#ff8ce0');
          this.cams[e.k].flash(250, 220, 100, 220);
          break;
        case 'rajada': Input.buzz(e.k, e.favor ? 'acerto' : 'parede'); h.aviso(e.k, e.favor ? 'RAJADA A FAVOR!' : 'VENTO CONTRA!', e.favor ? '#9ee6a0' : '#ffb04a'); break;
        case 'arrancada': Input.rumble(e.k, 120, 0.5); break;
        case 'corteLonge': h.aviso(e.k, 'Chegue mais perto da rival\npara cortar a linha', '#ffffff'); break;
        case 'semCorte': h.aviso(e.k, 'Acabaram as tesouradas!', '#ffb04a'); break;
        case 'corteNaFrente': h.aviso(e.k, 'Na frente não dá para cortar:\nsó quem está atrás corta', '#ffffff'); break;
        case 'corteRetaFinal': h.aviso(e.k, 'Na reta final\nninguém corta a linha!', '#ffffff'); break;
        case 'corteLargada': h.aviso(e.k, 'Só depois da boia 1\ndá para cortar a linha', '#ffffff'); break;
        case 'tesourada': this.animarTesoura(e.k, e.acertou); break;
        case 'corteRecarga': h.aviso(e.k, `Tesoura recarregando: ${Math.ceil(e.falta)} s`, '#ffffff'); break;
        case 'aguaVivaVem':
          if (this.c.t - this.avisoVem[e.k] < 8) break;
          this.avisoVem[e.k] = this.c.t;
          Input.rumble(e.k, 60, 0.2);
          h.aviso(e.k, 'Uma água-viva vem atrás!', '#ff8ce0');
          break;
        case 'bateu':
          Input.buzz(e.k, 'parede'); this.cams[e.k].shake(150, 0.006);
          h.aviso(e.k, e.parede ? 'Bateu no paredão!' : e.ilha ? 'Encalhou na ilha!' : 'Bateu na pedra!', '#ffb04a');
          break;
        case 'boia': sfx(this, 'sfx_magia', 0.35); Input.buzz(e.k, 'tique'); h.aviso(e.k, `Boia ${e.boia} contornada!`, '#bfe8ff'); break;
        case 'volta': sfx(this, 'sfx_magia', 0.5); Input.buzz(e.k, 'resolvido'); h.aviso(e.k, `VOLTA ${e.volta + 1} DE ${this.c.voltas}!`, '#fff27a'); break;
        case 'chegou':
          Input.buzz(e.k, 'captura');
          if (this.c.vencedor === e.k && !this.fim) { this.fim = true; h.vitoria(e.k); }
          else h.aviso(e.k, 'Chegou!', '#ffffff');
          break;
        case 'empate': if (!this.fim) { this.fim = true; h.empate(); } break;
        default: break;
      }
    }

    desenhar(time) {
      const c = this.c;
      const tt = (time || 0) / 1000;
      c.aguasVivas.forEach((j, i) => {
        const vem = j.caca >= 0;
        const pulso = Math.sin(tt * (vem ? 11 : 4.5) + this.jellyFase[i]);
        this.jelly[i].setPosition(j.x, j.y).setScale(3.4 + (vem ? 0.5 : 0), 3.2 + pulso * (vem ? 0.6 : 0.3))
          .setTint(vem ? 0xff9aa8 : 0xffffff);
      });
      // rajadas: círculo claro com aro, riscos de vento e setas andando na direção do vento
      const gv = this.gVento.clear();
      const R = K.FIS.rajada.raio;
      for (const r of c.rajadas) {
        const al = Math.min(1, Math.max(0, c.t - r.nasce)); // a rajada nova aparece aos poucos
        if (al <= 0) continue;
        gv.fillStyle(0xffffff, 0.1 * al).fillCircle(r.x, r.y, R);
        gv.lineStyle(3, 0xffffff, 0.35 * al).strokeCircle(r.x, r.y, R);
        const a = r.ang;
        for (let k = -2; k <= 2; k++) {
          for (let m = 0; m < 3; m++) {
            const off = ((tt * 150 + m * (2 * R / 3) + k * 37) % (2 * R)) - R;
            const px = r.x + r.dx * off - r.dy * k * 60, py = r.y + r.dy * off + r.dx * k * 60;
            if (Math.hypot(px - r.x, py - r.y) > R - 30) continue;
            if (k % 2 === 0) {
              // seta
              gv.lineStyle(6, 0xffffff, 0.75 * al);
              gv.lineBetween(px, py, px - Math.cos(a - 0.6) * 28, py - Math.sin(a - 0.6) * 28);
              gv.lineBetween(px, py, px - Math.cos(a + 0.6) * 28, py - Math.sin(a + 0.6) * 28);
            } else {
              // risco de vento
              gv.lineStyle(3, 0xd8f0ff, 0.55 * al).lineBetween(px, py, px - r.dx * 50, py - r.dy * 50);
            }
          }
        }
      }
      const gl = this.gLinhas.clear();
      c.kites.forEach((k, t) => {
        const rd = this.riders[t];
        const velejando = k.estado === 'velejando';
        rd.spr.setPosition(k.x, k.y - (velejando ? 14 : 4));
        rd.prancha.setPosition(k.x, k.y + 6).setRotation(k.ang).setVisible(velejando || k.estado === 'amarrando');
        rd.espuma.setPosition(k.x, k.y).setVisible(!velejando);
        rd.nome.setPosition(k.x, k.y - 60);
        let p;
        if (velejando) p = K.posPipa(k, c.t);
        else p = K.pipaNaAgua(k);
        if (p) {
          rd.pipa.setPosition(p.x, p.y).setAngle(velejando ? Math.sin(c.t * 2 + t) * 10 : (p.noAr ? c.t * 400 : 0)).setAlpha(velejando || p.noAr ? 1 : 0.85);
          if (velejando || k.estado === 'amarrando') gl.lineStyle(2, 0xffffff, 0.85).lineBetween(k.x, k.y - 10, p.x, p.y);
        }
        // guias do time
        const gd = this.guias[t];
        const alvo = !velejando && p ? p : K.pontosDaVolta()[k.ponto];
        const ultimo = velejando && k.ponto === K.pontosDaVolta().length - 1;
        gd.aro.setPosition(alvo.x, alvo.y).setRadius(ultimo ? K.MAPA.largada.r : !velejando ? 50 : K.MAPA.raioBoia).setVisible(k.chegou == null);
        const a = Math.atan2(alvo.y - k.y, alvo.x - k.x);
        gd.seta.setPosition(k.x + Math.cos(a) * 80, k.y + Math.sin(a) * 80).setRotation(a).setVisible(k.chegou == null && K.dist(k, alvo) > 200);
      });
    }
  }

  // ================================================================ painel
  class Painel extends Phaser.Scene {
    constructor() { super('kite-hud'); }
    create(data) {
      this.corrida = data.corrida;
      this.menu = null;
      this.pausado = false;
      this.since = this.time.now + 300;
      this.partes = [0, 1].map((t) => {
        const ox = t * (HALF + GAP);
        const fundo = this.add.graphics();
        fundo.fillStyle(0x0a1a2a, 0.7).fillRoundedRect(ox + 8, 8, 230, 74, 8);
        const nome = this.corrida.dados.quem[t].nome;
        txt(this, ox + 18, 14, `${NOME(t)} • ${nome}`, 20, COR(t), { stroke: '#000', strokeThickness: 3 });
        const volta = txt(this, ox + 18, 38, '', 24, '#ffffff');
        const boia = txt(this, ox + 18, 58, '', 20, '#bfe8ff');
        const pos = txt(this, ox + HALF - 16, 12, '', 34, '#fff27a', { pixel: true, stroke: '#202030', strokeThickness: 6 }).setOrigin(1, 0);
        // recargas
        const rec = this.add.graphics();
        const lA = txt(this, ox + 14, H - 56, 'A arrancada', 20, '#ffffff', { stroke: '#000', strokeThickness: 3 });
        const lB = txt(this, ox + 14, H - 30, 'B cortar linha', 20, '#ffffff', { stroke: '#000', strokeThickness: 3 });
        const aviso = txt(this, ox + HALF / 2, H * 0.3, '', 30, '#ffffff', { align: 'center', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setAlpha(0);
        const amarra = this.add.graphics();
        const conta = txt(this, ox + HALF / 2, H / 2 - 40, '', 34, '#ffffff', { pixel: true, stroke: '#202030', strokeThickness: 8 }).setOrigin(0.5);
        // mapinha: o fundo (mar, praia, pista, paredões, ilha e pedras) é desenhado uma vez só
        this.add.image(ox + HALF - MAPA_W - 10, H - MAPA_H - 10, this.texturaMapinha()).setOrigin(0).setAlpha(0.92);
        const mapa = this.add.graphics();
        return { ox, volta, boia, pos, rec, lA, lB, aviso, amarra, conta, mapa, tAviso: null };
      });
      // um relógio em cada painel (um só, em cima da divisória, cobria o "1º" do Time A e o nome do Time B)
      this.relogio = [0, 1].map((t) => txt(this, t * (HALF + GAP) + 230, 40, '', 22, '#ffffff').setOrigin(1, 0));
      this.contagem();
    }
    texturaMapinha() {
      const M = K.MAPA;
      if (this.textures.exists('kite_mapinha')) return 'kite_mapinha';
      const cv = this.textures.createCanvas('kite_mapinha', MAPA_W, MAPA_H);
      const x = cv.getContext();
      const sx = M.w / MAPA_W, sy = M.h / MAPA_H;
      for (let py = 0; py < MAPA_H; py++) {
        for (let px = 0; px < MAPA_W; px++) {
          const p = { x: (px + 0.5) * sx, y: (py + 0.5) * sy };
          const d = K.pertoDaPista(p).d - M.pista;
          let cor;
          if (p.x < M.praia) cor = '#f0d898';
          else if (M.pedras.some((r) => K.dist(p, r) < r.r + 20)) cor = M.pedras.find((r) => K.dist(p, r) < r.r + 20).ilha ? '#f0d898' : '#8a8a98';
          else if (d < 0) cor = '#3a90cf';
          else if (d < 110) cor = '#9a96a8';
          else cor = '#16466e';
          x.fillStyle = cor; x.fillRect(px, py, 1, 1);
        }
      }
      x.strokeStyle = 'rgba(255,255,255,0.6)'; x.lineWidth = 2; x.strokeRect(1, 1, MAPA_W - 2, MAPA_H - 2);
      cv.refresh();
      return 'kite_mapinha';
    }
    async contagem() {
      for (const s of ['3', '2', '1', 'JÁ!']) {
        for (const p of this.partes) { p.conta.setText(s).setScale(1.6).setAlpha(1); this.tweens.add({ targets: p.conta, scale: 1, duration: 300 }); }
        if (s === 'JÁ!') { sfx(this, 'sfx_magia', 0.6); this.corrida.largou(); } else sfx(this, 'sfx_passo', 0.8);
        await G.wait(this, 800);
      }
      for (const p of this.partes) this.tweens.add({ targets: p.conta, alpha: 0, duration: 300 });
    }
    aviso(t, s, cor) {
      const p = this.partes[t];
      p.aviso.setText(s).setColor(cor || '#ffffff').setAlpha(1).setScale(1.2);
      this.tweens.killTweensOf(p.aviso);
      this.tweens.add({ targets: p.aviso, scale: 1, duration: 200 });
      this.tweens.add({ targets: p.aviso, alpha: 0, delay: 1500, duration: 500 });
    }
    amarra(t, n, de) {
      const p = this.partes[t];
      p.amarra.clear();
      if (!de) return;
      const x = p.ox + HALF / 2 - 100, y = H * 0.3 + 40;
      p.amarra.fillStyle(0x202030, 0.8).fillRoundedRect(x - 4, y - 4, 208, 22, 6);
      p.amarra.fillStyle(0xfff27a, 1).fillRect(x, y, 200 * n / de, 14);
      this.aviso(t, `Amarrando... ${n}/${de}`, '#fff27a');
    }
    update(time) {
      if (this.menu) { this.lerMenu(time); return; }
      if (time < this.since) return;
      const cor = this.corrida;
      if (!this.pausado && !cor.fim && cor.rodando && (Input.keyTapped('Escape') || Input.anyJustDown('start'))) { this.pausar(); return; }
      const c = cor.c;
      this.relogio.forEach((r) => r.setText(G.fmtTime(c.t * 1000)));
      const nPts = K.pontosDaVolta().length;
      for (const t of [0, 1]) {
        const k = c.kites[t], p = this.partes[t];
        // chegada apertada (menos de 1 s): com décimos, senão as duas mostravam o mesmo tempo
        const rival = c.kites[1 - t], perto = k.chegou != null && rival.chegou != null && Math.abs(k.chegou - rival.chegou) < 1;
        p.volta.setText(k.chegou != null ? `CHEGOU em ${G.fmtTime(k.chegou * 1000)}${perto ? ',' + Math.floor((k.chegou * 10) % 10) : ''}` : `VOLTA ${Math.min(k.volta + 1, c.voltas)}/${c.voltas}`);
        p.boia.setText(k.chegou != null ? '' : k.ponto === nPts - 1 ? 'Rumo à CHEGADA' : `Rumo à boia ${k.ponto + 1}/${nPts - 1}`);
        p.pos.setText(K.posicao(c, t) === 0 ? '1º' : '2º');
        // recargas
        const g = p.rec.clear();
        const bar = (y, frac, pronto) => {
          g.fillStyle(0x0a1a2a, 0.7).fillRoundedRect(p.ox + 150, y + 4, 110, 14, 5);
          g.fillStyle(pronto ? 0x9ee6a0 : 0x8ab0d0, 1).fillRect(p.ox + 152, y + 6, 106 * frac, 10);
        };
        bar(H - 56, 1 - k.recArrancada / K.FIS.arrancada.recarga, k.recArrancada <= 0);
        if (k.cortes > 0) bar(H - 30, 1 - k.recCorte / K.FIS.corte.recarga, k.recCorte <= 0);
        // a tesoura só vale para quem está atrás, depois da boia 1 e antes da reta final da rival
        // (kite-regras, querCortar)
        const o = c.kites[1 - t], FC = K.FIS.corte;
        const trava = o.chegou != null ? 'rival chegou' : FC.retaFinal && K.naRetaFinal(c, o) ? 'reta final' : FC.largada && K.naLargada(o) ? 'largada'
          : FC.soAtras && K.progresso(k) > K.progresso(o) ? 'na frente' : null;
        p.lB.setText(k.cortes <= 0 ? 'B sem tesoura' : trava ? `B ${trava} x${k.cortes}` : `B cortar  x${k.cortes}`)
          .setColor(k.cortes > 0 && !trava ? '#ffffff' : '#808890');
        // mapinha
        const m = p.mapa.clear();
        const mw = MAPA_W, mh = MAPA_H, mx = p.ox + HALF - mw - 10, my = H - mh - 10, sx = mw / K.MAPA.w, sy = mh / K.MAPA.h;
        K.MAPA.boias.forEach((b, i) => m.fillStyle(i === k.ponto ? corInt(t) : 0xff8a30, 1).fillCircle(mx + b.x * sx, my + b.y * sy, i === k.ponto ? 4 : 2.5));
        m.fillStyle(0xffffff, 1).fillRect(mx + K.MAPA.largada.x * sx - 1, my + (K.MAPA.largada.y - K.MAPA.largada.r) * sy, 2, 2 * K.MAPA.largada.r * sy);
        for (const u of [1 - t, t]) m.fillStyle(corInt(u), 1).fillCircle(mx + c.kites[u].x * sx, my + c.kites[u].y * sy, 4).lineStyle(1, 0x000000, 1).strokeCircle(mx + c.kites[u].x * sx, my + c.kites[u].y * sy, 4);
      }
    }

    // ---------------------------------------------------------------- menus (pausa e fim)
    abrirMenu(titulo, ops, cor, quem, aoEscolher, podeFechar) {
      const c = this.add.container(0, 0).setDepth(100);
      c.add(this.add.rectangle(W / 2, H / 2, W, H, 0x06101a, 0.8));
      c.add(txt(this, W / 2, 150, titulo, 30, cor || '#bfe8ff', { pixel: true, stroke: '#202030', strokeThickness: 8, align: 'center' }).setOrigin(0.5));
      const itens = ops.map((s, i) => { const t = txt(this, W / 2 - 180, 240 + i * 56, s, 36, '#ffffff'); c.add(t); return t; });
      const cur = txt(this, 0, 0, '▶', 30, '#ff8fb8'); c.add(cur);
      c.add(txt(this, W / 2, 440, podeFechar ? 'A: escolher   •   B ou Start: continuar' : 'A: escolher', 24, '#a8a0c8').setOrigin(0.5));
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
      this.scene.pause('kite-corrida');
      this.sound.pauseAll();
      this.abrirMenu('PAUSA', ['Continuar', 'Escolher de novo', Torneio.rotulo()], '#bfe8ff', G.quemPausou(), (k) => {
        this.pausado = false;
        if (k === 0) { Input.teams.forEach((x) => x.engolir()); this.scene.resume('kite-corrida'); this.sound.resumeAll(); }
        else this.sair(k);
      }, true);
    }
    vitoria(t) {
      const cor = this.corrida;
      if (window.Torneio) Torneio.vitoria('kite', t);
      sfx(this, 'jingle_encontro', 0.7);
      const b = txt(this, W / 2, H / 2 - 30, `${NOME(t).toUpperCase()}\nVENCEU A CORRIDA!`, 28, COR(t), { pixel: true, stroke: '#202030', strokeThickness: 8, align: 'center' }).setOrigin(0.5).setDepth(90).setScale(0);
      this.tweens.add({ targets: b, scale: 1, duration: 500, ease: 'Back.easeOut' });
      for (let i = 0; i < 40; i++) {
        const r = this.add.rectangle(Phaser.Math.Between(0, W), -20, 8, 14, Phaser.Math.RND.pick([corInt(t), 0xfff27a, 0xffffff, 0x9ee6a0])).setDepth(89);
        this.tweens.add({ targets: r, y: H + 20, angle: Phaser.Math.Between(-360, 360), duration: Phaser.Math.Between(1800, 3200), delay: Phaser.Math.Between(0, 1200), onComplete: () => r.destroy() });
      }
      this.time.delayedCall(3000, () => {
        b.destroy();
        const ks = cor.c.kites, perto = ks[1 - t].chegou != null && Math.abs(ks[t].chegou - ks[1 - t].chegou) < 1;
        const tempo = G.fmtTime(ks[t].chegou * 1000) + (perto ? ',' + Math.floor((ks[t].chegou * 10) % 10) : ''); // chegada apertada: com décimos
        this.abrirMenu(`${NOME(t).toUpperCase()} VENCEU!\n${cor.dados.quem[t].nome} em ${tempo}`, (window.Torneio && Torneio.ativo ? ['Ver o placar do torneio'] : ['Revanche', 'Escolher de novo', 'Voltar aos modos']), COR(t), t, (k) => this.sair(window.Torneio && Torneio.ativo ? 'torneio' : k));
      });
    }
    // chegaram no mesmo instante exato (raríssimo): ninguém marca ponto; no torneio, o placar repete o jogo
    empate() {
      const cor = this.corrida;
      sfx(this, 'jingle_encontro', 0.7);
      const b = txt(this, W / 2, H / 2 - 30, 'EMPATE!\nCHEGARAM JUNTAS!', 28, '#fff27a', { pixel: true, stroke: '#202030', strokeThickness: 8, align: 'center' }).setOrigin(0.5).setDepth(90).setScale(0);
      this.tweens.add({ targets: b, scale: 1, duration: 500, ease: 'Back.easeOut' });
      this.time.delayedCall(3000, () => {
        b.destroy();
        const tempo = G.fmtTime(cor.c.kites[0].chegou * 1000);
        this.abrirMenu(`EMPATE!\nAs duas em ${tempo}`, (window.Torneio && Torneio.ativo ? ['Ver o placar do torneio'] : ['Revanche', 'Escolher de novo', 'Voltar aos modos']), '#ffffff', null, (k) => this.sair(window.Torneio && Torneio.ativo ? 'torneio' : k));
      });
    }
    sair(k) {
      this.sound.stopAll();
      Music.silence(); // destrói a música (só parar deixava um som sobrando a cada saída)
      const dados = this.corrida.dados;
      this.scene.stop('kite-corrida');
      this.scene.start(k === 'torneio' ? 'torneio-placar' : k === 0 ? 'kite-corrida' : k === 1 ? 'kite' : Torneio.volta(), k === 0 ? dados : undefined); // start também fecha este painel
    }
  }

  const m = window.Modos && Modos.find((x) => x.id === 'kite');
  if (m) m.pronto = true;
  window.KiteScenes = [Escolha, Corrida, Painel];
})();
