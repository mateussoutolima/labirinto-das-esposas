// Interface de um time: barra de status, diálogos, batalha com noivos e quiz dos magos.
(function () {
  const { HALF, GAP, H, txt, box, Bar, wait } = G;
  const BOX_Y = 404, BOX_H = H - BOX_Y;

  // golpes das esposas. nome: no menu; golpe: na mensagem; dano: null = não machuca na hora.
  // efeito: o que acontece com o marido (veja groomTurn em startBattle).
  const MOVES = [
    { nome: 'VOCÊ QUE SABE', golpe: 'VOCÊ QUE SABE (O QUE VOCÊ QUER FAZER)', tipo: 'PSÍQUICO/FANTASMA', dano: null, acerto: 1.0, efeito: 'paranoia' },
    { nome: 'TEM CERTEZA?', golpe: 'TEM CERTEZA?', tipo: 'SOMBRIO', dano: null, acerto: 1.0, efeito: 'certeza' },
    { nome: 'PÉS GELADOS', golpe: 'PÉS GELADOS NA MADRUGADA', tipo: 'GELO', dano: [22, 30], acerto: 0.95, efeito: 'gelo' },
    { nome: 'TANTO FAZ', golpe: 'TANTO FAZ (MAS NÃO ESSE)', tipo: 'CONFUSÃO', dano: null, acerto: 1.0, efeito: 'confusao' },
    { nome: 'NOME COMPLETO', golpe: 'CHAMAR PELO NOME COMPLETO', tipo: 'DRAGÃO', dano: [45, 55], acerto: 0.7, efeito: 'medo' },
    { nome: 'FAXINA RELÂMPAGO', golpe: 'FAXINA RELÂMPAGO', tipo: 'TERRA', dano: null, acerto: 0.4, efeito: 'faxina', erro: 'Ele inventou um compromisso e escapou da faxina!' },
  ];
  const ITEM_NAMES = { tocha: 'TOCHA', picareta: 'PICARETA', bussola: 'BÚSSOLA' };
  // chegadas à saída neste quadro, para desempatar (veja win)
  let chegadas = null;

  class UI extends Phaser.Scene {
    constructor(team) { super('ui' + team); this.team = team; }

    create() {
      const team = this.team;
      this.cameras.main.setViewport(team * (HALF + GAP), 0, HALF, H);
      this.inp = Input.teams[team];
      this.state = Match.teams[team];
      this.world = this.scene.get('world' + team);
      this.mode = 'busy';
      this.waiters = [];
      this.menu = null;
      this.teamCfg = CONFIG.times[team];
      // as cenas são reaproveitadas: nada da partida anterior pode sobrar
      this.tb = this.mb = this.balloon = this.battle = this.bag = null;
      this.cooldowns = {};
      this.lastSaid = this.lastTick = undefined;
      // handicap automático: o time com mais trabalho estimado (aventuras, itens de busca) ganha as
      // ajudas antes (Maze.adiantoAjudas); no celular não há com quem comparar
      this.adianto = 0;
      if (!G.SOLO && Match.escalacao) {
        const noivos = CONFIG.noivos.map((n, k) => Object.assign({}, n, { time: Match.escalacao[k] }));
        this.adianto = Maze.adiantoAjudas(Maze.estimativa(noivos, [0, 1], CONFIG.regras), team);
      }

      this.buildHud();
      this.countdown();
      this.events.once('shutdown', () => { this.waiters = []; this.menu = null; });
    }

    // ------------------------------------------------------------ HUD
    buildHud() {
      const g = this.add.graphics().setDepth(50);
      g.fillStyle(0x000000, 0.6).fillRect(0, 0, HALF, 36);
      g.fillStyle(G.hexToInt(this.teamCfg.cor), 1).fillRect(0, 36, HALF, 3);
      this.hud = { g };
      this.hud.name = txt(this, 10, 11, this.teamCfg.nome, 12, this.teamCfg.cor, { pixel: true }).setDepth(51);
      this.hud.ring = this.add.image(HALF - 150, 18, 'alianca').setScale(1.5).setDepth(51);
      this.hud.count = txt(this, HALF - 136, 4, '', 28, '#ffffff').setDepth(51);
      this.hud.time = txt(this, HALF / 2 + 22, 4, '00:00', 28, '#ffffff').setOrigin(0.5, 0).setDepth(51);
      this.hud.tools = this.add.container(HALF - 74, 18).setDepth(51);
      this.hud.arrow = this.add.image(HALF - 30, 70, 'seta').setScale(2.5).setDepth(51).setVisible(false);
      this.hud.arrowBg = this.add.circle(HALF - 30, 70, 24, 0x000000, 0.55).setDepth(50).setVisible(false);
      this.refreshHud();
    }

    refreshHud() {
      this.hud.count.setText(this.state.captured.length + '/' + needGrooms(this.team));
      this.hud.tools.removeAll(true);
      let x = 0;
      if (this.state.torches) { // uma tocha com o número ao lado (podem ser muitas)
        this.hud.tools.add(this.add.image(x, 0, 'tocha').setScale(1.5)); x += 22;
        if (this.state.torches > 1) { this.hud.tools.add(txt(this, x - 10, -12, '×' + this.state.torches, 22, '#ffffff')); x += 22; }
      }
      if (this.state.pickaxe) { this.hud.tools.add(this.add.image(x, 0, 'picareta').setScale(1.5)); x += 22; }
      if (this.state.compass) this.hud.tools.add(this.add.image(x, 0, 'bussola').setScale(1.5));
      this.hud.tools.x = HALF - 20 - Math.max(0, this.hud.tools.length - 1) * 22;
      this.hud.ring.x = Math.min(HALF - 150, this.hud.tools.x - 80);
      this.hud.count.x = this.hud.ring.x + 14;
    }

    // ------------------------------------------------------------ a noiva fala (botão X)
    brideSays() {
      // frases gerais do config.js + as dos maridos deste labirinto (frasesDaEsposa no arquivo de cada um)
      const mine = Match.mazes[this.team].grooms.flatMap((g) => CONFIG.noivos[g.idx].frasesDaEsposa || []);
      const list = (CONFIG.frasesDaNoiva || []).concat(mine).filter(Boolean);
      if (!list.length || this.mode === 'quiz') return; // o balão tapava a pergunta do mago
      if (!this.bag || !this.bag.length) { // sorteia sem repetir até passar por todas
        this.bag = Phaser.Utils.Array.Shuffle(list.map((_, i) => i));
        if (this.bag[0] === this.lastSaid && this.bag.length > 1) this.bag.push(this.bag.shift());
      }
      const i = this.bag.shift() % list.length;
      this.lastSaid = i;
      if (this.balloon) this.balloon.destroy();
      const w = HALF - 36, x = 18, cx = HALF / 2;
      const t = txt(this, cx, 0, list[i], 28, '#202030', { align: 'center', wordWrap: { width: w - 32 } }).setOrigin(0.5, 0);
      const h = t.height + 24;
      const bottom = H / 2 - 46; // logo acima da cabeça da noiva
      const y = bottom - h;
      t.y = y + 12;
      const g = this.add.graphics();
      g.fillStyle(0x202030, 1).fillRoundedRect(x - 3, y - 3, w + 6, h + 6, 16);
      g.fillTriangle(cx - 14, bottom, cx + 14, bottom, cx, bottom + 22);
      g.fillStyle(0xffffff, 1).fillRoundedRect(x, y, w, h, 13);
      g.fillTriangle(cx - 10, bottom - 3, cx + 10, bottom - 3, cx, bottom + 16);
      g.lineStyle(3, G.hexToInt(this.teamCfg.cor), 1).strokeRoundedRect(x + 5, y + 5, w - 10, h - 10, 9);
      const c = this.add.container(0, 0, [g, t]).setDepth(70).setAlpha(0);
      this.balloon = c;
      this.tweens.add({ targets: c, alpha: 1, y: { from: 10, to: 0 }, duration: 160, ease: 'Back.Out' });
      sfx(this, 'sfx_magia', 0.35);
      Input.rumble(this.team, 120, 0.5);
      this.tweens.add({ targets: c, alpha: 0, delay: Math.max(3500, list[i].length * 75), duration: 400,
        onComplete: () => { c.destroy(); if (this.balloon === c) this.balloon = null; } });
    }

    countdown() {
      const big = txt(this, HALF / 2, H / 2 - 40, '', 64, '#ffffff', { pixel: true, stroke: '#000', strokeThickness: 10 }).setOrigin(0.5).setDepth(80);
      const tick = () => {
        const left = Match.startAt - this.time.now;
        if (left > 0) {
          const n = Math.ceil(left / 1000);
          if (n !== this.lastTick) { this.lastTick = n; Input.buzz(this.team, 'tique'); }
          big.setText(String(n)); this.time.delayedCall(100, tick); return;
        }
        big.setText('JÁ!');
        Input.buzz(this.team, 'ja');
        this.mode = 'explore';
        this.tweens.add({ targets: big, alpha: 0, scale: 2, duration: 700, onComplete: () => big.destroy() });
      };
      tick();
    }

    update(time) {
      if (this.time.now >= Match.startAt && Match.winner == null && !this.state.finishedAt) {
        this.hud.time.setText(G.fmtTime(this.time.now - Match.startAt));
      }
      // pausa: Start (+) em qualquer controle ou Esc (uma das telas cuida disso)
      if (this.team === 0 && (Input.keyTapped('Escape') || Input.anyJustDown('start')) && Scenes.pause(this)) return;
      if (Match.winner != null) return; // fim de jogo: diálogos e lutas ficam parados
      this.checkHelp();
      if (this.inp.justDown('falar') && this.time.now >= Match.startAt) this.brideSays();
      // modo festa (surpresa): qualquer jogador (L1/R1, P, ou A+B no celular); só uma das telas cuida disso
      if (this.team === 0 && Input.anyJustDown('festa') && this.time.now >= Match.startAt && Match.winner == null) { Disco.toggle(this); return; }
      const showArrow = this.state.compass && this.mode === 'explore' && this.world && this.world.player;
      this.hud.arrow.setVisible(!!showArrow); this.hud.arrowBg.setVisible(!!showArrow);
      if (showArrow) {
        const o = this.world.objective(), w = this.world;
        this.hud.arrow.rotation = Math.atan2(o.y - w.py, o.x - w.px);
      }
      if (this.menu) this.updateMenu(time);
      else if (this.waiters.length && (this.inp.justDown('a') || this.inp.justDown('b'))) {
        const w = this.waiters; this.waiters = [];
        w.forEach((r) => r());
      }
    }

    // AJUDAS AUTOMÁTICAS (CONFIG.regras.ajudas, em minutos de partida): para a partida não passar
    // muito do tempo planejado. Só aparecem quando o time está andando (nunca no meio de uma aventura).
    checkHelp() {
      const A = CONFIG.regras.ajudas, st = this.state;
      // nem no meio de um passo: a ajuda abre um diálogo e o marido que visse a esposa ao fim do passo
      // ficava sem reagir
      if (!A || this.mode !== 'explore' || Match.winner != null || st.finishedAt || !this.world || this.world.moving || (window.Disco && Disco.on)) return;
      // os minutos de CONFIG.regras.ajudas valem para 3 maridos; com mais, cada ajuda espera mais.
      // Conta o time com mais maridos, igual para os dois (pelo próprio número, o time com mais
      // trabalho recebia as ajudas depois, o contrário do que o equilibra)
      const fator = Maze.fatorAjudas(Math.max(...Match.mazes.map((mz) => mz.grooms.length)));
      const min = (this.time.now - Match.startAt) / 60000 / fator + this.adianto;
      const due = (k) => A[k] != null && min >= A[k] && !st.ajudas.has(k);
      if (due('bussola')) {
        st.ajudas.add('bussola');
        if (st.compass) return;
        st.compass = true;
        this.refreshHud();
        Input.buzz(this.team, 'ajuda');
        this.say(['O tempo está passando! O Mago Cupido mandou uma BÚSSOLA: a seta no canto aponta para o próximo marido.']);
      } else if (due('visao')) {
        st.ajudas.add('visao');
        const max = CONFIG.regras.visao.length - 1;
        if (st.torches >= max) return;
        st.torches = max;
        this.world.setVision(max, true);
        this.refreshHud();
        Input.buzz(this.team, 'ajuda');
        this.say(['Acenderam todas as tochas do templo! Agora dá pra enxergar bem mais longe.']);
      } else if (due('maridos') && !this.naFrente()) { // quem está na frente espera o outro alcançar
        // a regra continua: só vence quem estiver com TODOS os maridos e chegar à saída.
        // A ajuda só traz os maridos que faltam até a esposa (cada um ainda faz a sua aventura).
        st.ajudas.add('maridos');
        st.maridosVem = true;
        st.pickaxe = true;
        this.world.dropPickaxeItem(); // a do chão não tem mais serventia
        st.compass = true;
        for (const ob of this.world.obstacles) this.world.clearObstacle(ob, true);
        this.refreshHud();
        Input.buzz(this.team, 'ajuda');
        const falta = needGrooms(this.team) - st.captured.length;
        this.say(falta > 0
          ? ['Faltam poucos minutos! Os maridos que faltam cansaram de esperar e vão vir atrás de vocês, um de cada vez.']
          : ['Faltam poucos minutos! A seta aponta para a saída. Corram!']);
      }
    }

    // este time está na frente do outro (maridos, obstáculos abertos e itens achados, em proporção)?
    // Quem está na frente não recebe a última ajuda (nem os maridos que vêm) enquanto estiver na frente
    naFrente() {
      if (G.SOLO || !Match.mazes[1 - this.team]) return false;
      const outra = this.scene.get('world' + (1 - this.team));
      if (Match.teams[1 - this.team].finishedAt || !outra || !this.world) return false;
      return Maze.naFrente(this.world.progresso(), outra.progresso());
    }

    // aviso rápido no alto da tela, que some sozinho (não para o jogo)
    toast(text) {
      const t = txt(this, HALF / 2, 64, text, 22, '#fff27a', { stroke: '#000', strokeThickness: 5, align: 'center', wordWrap: { width: HALF - 40 } })
        .setOrigin(0.5, 0).setDepth(60).setAlpha(0);
      this.tweens.add({ targets: t, alpha: 1, y: 58, duration: 200 });
      this.tweens.add({ targets: t, alpha: 0, delay: 1800, duration: 400, onComplete: () => t.destroy() });
    }

    pressA() { return new Promise((r) => this.waiters.push(r)); }

    // ------------------------------------------------------------ caixa de texto
    textBox() {
      if (this.tb) return this.tb;
      const c = this.add.container(0, 0).setDepth(40);
      c.add(box(this, 0, BOX_Y, HALF, BOX_H));
      const t = txt(this, 24, BOX_Y + 18, '', 30, '#202030', { wordWrap: { width: HALF - 48 }, lineSpacing: -4 });
      const arrow = txt(this, HALF - 36, H - 40, '▼', 22, '#c03050');
      this.tweens.add({ targets: arrow, y: arrow.y + 4, duration: 300, yoyo: true, repeat: -1 });
      c.add([t, arrow]);
      this.tb = { c, t, arrow };
      return this.tb;
    }
    closeTextBox() { if (this.tb) { this.tb.c.destroy(); this.tb = null; } }

    async type(line, autoMs) {
      const tb = this.textBox();
      tb.arrow.setVisible(false);
      tb.t.setText('');
      for (let i = 1; i <= line.length; i++) {
        tb.t.setText(line.slice(0, i));
        if (this.inp.isDown('a') && i > 3) { tb.t.setText(line); break; }
        await wait(this, 18);
      }
      if (autoMs === -1) return;
      if (autoMs) { await wait(this, autoMs); return; }
      tb.arrow.setVisible(true);
      await this.pressA();
    }

    async say(lines, keepMode) {
      const prev = this.mode;
      this.mode = 'dialog';
      for (const l of lines) await this.type(l);
      this.closeTextBox();
      if (!keepMode) this.mode = prev === 'dialog' ? 'explore' : prev;
    }

    // ------------------------------------------------------------ menus
    // items: [{text: GameObject}], cols: colunas; devolve índice escolhido ou -1 (voltar)
    choose(items, cols, cancelable) {
      return new Promise((resolve) => {
        const cursor = txt(this, 0, 0, '▶', 26, '#c03050').setDepth(60);
        this.menu = { items, cols, idx: 0, cursor, resolve, cancelable };
        this.placeCursor();
      });
    }
    placeCursor() {
      const m = this.menu, it = m.items[m.idx].text;
      m.cursor.setPosition(it.x - 24, it.y + it.height / 2 - 14);
    }
    updateMenu(time) {
      const m = this.menu, n = m.items.length, inp = this.inp;
      let i = m.idx;
      if (inp.menu('down', time)) i += m.cols;
      else if (inp.menu('up', time)) i -= m.cols;
      else if (inp.menu('right', time) && m.cols > 1) i += 1;
      else if (inp.menu('left', time) && m.cols > 1) i -= 1;
      if (i !== m.idx && i >= 0 && i < n) { m.idx = i; this.placeCursor(); }
      if (inp.justDown('a')) { this.finishMenu(m.idx); return; }
      if (m.cancelable && inp.justDown('b')) this.finishMenu(-1);
    }
    finishMenu(v) {
      const m = this.menu;
      this.menu = null;
      m.cursor.destroy();
      m.resolve(v);
    }

    // ------------------------------------------------------------ vitória
    // Chegar à saída. As cenas atualizam uma depois da outra: se os dois chegavam no mesmo quadro, levava
    // sempre o mesmo time. Agora a decisão fica para o fim do quadro e vence quem terminou o passo antes
    // (world.chegaEm, o instante exato; o resto do passo que sobrou no quadro desempata).
    win() {
      if (Match.winner != null || this.state.finishedAt) return;
      this.state.finishedAt = this.time.now; // para o relógio e as ajudas deste time
      const ch = this.world && this.world.chegaEm ? Math.min(this.world.chegaEm, this.time.now) : this.time.now;
      if (!chegadas) {
        chegadas = [];
        this.game.events.once('poststep', () => {
          const c = chegadas; chegadas = null;
          if (Match.winner != null) return;
          c.sort((a, b) => a.ch - b.ch);
          // empate exato (passos começados no mesmo quadro): sorteio, para o Time A não levar sempre
          const iguais = c.filter((x) => x.ch === c[0].ch);
          iguais[Math.floor(Math.random() * iguais.length)].ui.vencer();
        });
      }
      chegadas.push({ ui: this, ch });
    }

    vencer() {
      if (Match.winner != null) return;
      if (window.Disco && Disco.on) Disco.stop(this); // senão a tela final fica travada na festa
      Match.winner = this.team;
      // o ponto do torneio vale já (como nos outros modos): um F5 na tela final não perde a vitória
      if (window.Torneio) Torneio.vitoria('labirinto', this.team);
      this.mode = 'busy';
      Input.buzz(this.team, 'saida');
      if (!G.SOLO) Input.buzz(1 - this.team, 'perdeu');
      sfx(this, 'sfx_magia', 0.8);
      this.scene.launch('end');
      this.scene.bringToTop('end');
    }

    // ------------------------------------------------------------ BATALHA
    async startBattle(groomIdx, inAdventure) {
      if (this.mode !== 'explore' && !inAdventure) return;
      const prevMode = this.mode;
      this.mode = 'battle';
      this.state.inBattle = true;
      Music.refresh(this);
      const groom = CONFIG.noivos[groomIdx];
      const brideName = 'ESPOSA';

      // transição: piscadas + listras
      const flash = this.add.rectangle(HALF / 2, H / 2, HALF, H, 0x000000).setDepth(70).setAlpha(0);
      for (let i = 0; i < 3; i++) { flash.setAlpha(0.8); await wait(this, 90); flash.setAlpha(0); await wait(this, 90); }
      const bars = [];
      for (let i = 0; i < 10; i++) {
        const b = this.add.rectangle(i % 2 ? HALF : 0, i * 54 + 27, 0, 54, 0x101018).setOrigin(i % 2 ? 1 : 0, 0.5).setDepth(70);
        bars.push(b);
        this.tweens.add({ targets: b, width: HALF, duration: 350, delay: i * 25 });
      }
      await wait(this, 650);

      const c = this.add.container(0, 0).setDepth(30);
      this.battle = c;
      const bg = this.add.graphics();
      bg.fillStyle(0xfff4f0, 1).fillRect(0, 0, HALF, BOX_Y);
      bg.fillStyle(0xf8dce4, 1).fillRect(0, 230, HALF, BOX_Y - 230);
      bg.fillStyle(0xd8c0a0, 1).fillEllipse(350, 205, 220, 46);
      bg.fillStyle(0xc0a888, 1).fillEllipse(350, 210, 180, 30);
      bg.fillStyle(0xd8c0a0, 1).fillEllipse(130, 392, 260, 60);
      c.add(bg);

      // noivo (foto ou desenho)
      const look = G.groomLook(this, groomIdx);
      // com foto: o marido recortado e grande, apoiado no chão; sem foto: o desenho
      const corpo = look.desenhado ? look.portrait : 'noivocorpo_' + groomIdx;
      const temCorpo = this.textures.exists(corpo);
      const escala = temCorpo ? Math.min(180 / this.textures.get(corpo).getSourceImage().height, 220 / this.textures.get(corpo).getSourceImage().width) : look.scale + 0.1;
      const gs = this.add.image(HALF + 120, temCorpo ? 130 : 150, temCorpo ? corpo : look.portrait).setScale(escala).setData('scale', escala);
      const brideImg = this.add.image(-120, 330, 'noiva_costas_' + this.team).setScale(4.4);
      c.add([gs, brideImg]);

      // caixas de info
      c.add(box(this, 14, 52, 236, 74));
      const gName = txt(this, 30, 66, groom.nome.toUpperCase().slice(0, 14), 12, '#202030', { pixel: true });
      c.add(gName);
      const gBar = new Bar(this, 92, 104, 140, 'RES');
      c.add([gBar.g, gBar.label]);

      c.add(box(this, 226, 268, 238, 96));
      c.add(txt(this, 244, 282, this.teamCfg.nome.toUpperCase().slice(0, 13), 12, '#202030', { pixel: true }));
      const bBar = new Bar(this, 306, 318, 140, 'PAC');
      c.add([bBar.g, bBar.label]);
      const bNum = txt(this, 446, 326, '100/100', 22, '#202030').setOrigin(1, 0);
      c.add(bNum);
      for (const b of bars) b.destroy();
      flash.destroy();

      this.tweens.add({ targets: gs, x: 350, duration: 700, ease: 'Quad.easeOut' });
      this.tweens.add({ targets: brideImg, x: 120, duration: 700, ease: 'Quad.easeOut' });
      await wait(this, 750);

      let gHp = 100, bHp = 100;
      const setB = async (v) => { bHp = Math.max(0, v); bNum.setText(Math.round(bHp) + '/100'); await bBar.set(bHp / 100, true); };

      await this.type(inAdventure ? `${groom.nome} tá se fazendo demais, mostra pra ele quem que manda!` : `Um marido selvagem apareceu! É ${groom.nome}!`);
      let result = null; // 'captured' | 'fled' | 'lost'
      // efeitos que os golpes da esposa deixam no marido
      const limpo = () => ({ paranoia: false, certeza: false, parado: 0, motivo: '', confuso: 0 });
      let ef = limpo();
      const hurtGroom = async (dmg) => {
        sfx(this, 'sfx_golpe', 0.7);
        Input.buzz(this.team, 'acertou_golpe');
        await this.blink(gs);
        const before = gHp;
        gHp = Math.max(1, gHp - dmg);
        await gBar.set(gHp / 100, true);
        if (gHp === 1 && before > 1) await this.type(`${groom.nome} está rendido! Hora da ALIANÇA!`);
        else if (dmg >= 40) await this.type('Foi super efetivo!');
      };
      const applyEffect = async (move) => {
        if (move.efeito === 'paranoia') {
          ef.paranoia = true;
          await this.type(`${groom.nome} ficou com PARANOIA! Agora a decisão é toda dele...`);
        } else if (move.efeito === 'certeza') {
          ef.certeza = true;
          await this.type(`${groom.nome} começou a duvidar de si mesmo...`);
        } else if (move.efeito === 'gelo') {
          if (Math.random() < 0.8) {
            ef.parado = Math.max(ef.parado, 1); ef.motivo = 'CONGELADO';
            await this.type(`${groom.nome} CONGELOU! E perdeu o sono.`);
          }
        } else if (move.efeito === 'confusao') {
          ef.confuso = 3;
          await this.type(`${groom.nome} ficou CONFUSO! Onde vamos jantar?`);
        } else if (move.efeito === 'medo') {
          ef.parado = 2; ef.motivo = 'PARALISADO de medo';
          await this.type(`${groom.nome} ficou PARALISADO de medo!`);
        } else if (move.efeito === 'faxina') {
          await this.type('Sábado de manhã: ele carregou todos os móveis e limpou o teto. Sem ganhar XP.');
          await hurtGroom(100);
        }
      };
      const groomTurn = async () => {
        if (ef.confuso > 0) {
          ef.confuso--;
          await this.type(`${groom.nome} sugeriu um restaurante... não era esse! Se enrolou sozinho.`);
          await hurtGroom(Phaser.Math.Between(8, 12));
          if (!ef.confuso) await this.type('Enfim ele sugeriu o que ela já queria desde o início.');
          return;
        }
        if (ef.parado > 0) {
          ef.parado--;
          await this.type(`${groom.nome} está ${ef.motivo}! Não fez nada.`);
          return;
        }
        if (ef.paranoia) {
          ef.paranoia = false;
          if (Math.random() < 0.75) {
            await this.type(`${groom.nome} escolheu a opção ERRADA! Dano crítico de culpa!`);
            await hurtGroom(Phaser.Math.Between(35, 45));
            return;
          }
          await this.type(`Milagre! ${groom.nome} escolheu certo.`);
        }
        let atk = Phaser.Utils.Array.GetRandom((groom.desculpas && groom.desculpas.length) ? groom.desculpas : CONFIG.ataquesDosNoivos);
        let dano = Phaser.Math.Between(9, 20);
        if (ef.certeza) {
          ef.certeza = false;
          await this.type(`${groom.nome} ia usar "${atk}"... Tem certeza? Desistiu!`);
          const lista = (groom.desculpas && groom.desculpas.length) ? groom.desculpas : CONFIG.ataquesDosNoivos;
          atk = Phaser.Utils.Array.GetRandom(lista.filter((d) => d !== atk).concat(lista.length > 1 ? [] : lista));
          dano = Math.ceil(dano / 2);
        }
        await this.type(`${groom.nome} usou "${atk}"`, 2200); // tempo para dar para ler a desculpa
        sfx(this, 'sfx_golpe', 0.5);
        Input.buzz(this.team, 'golpe');
        this.tweens.add({ targets: gs, x: gs.x - 20, duration: 90, yoyo: true });
        await this.blink(brideImg);
        await setB(bHp - dano);
        if (bHp <= 0) {
          await this.type('A esposa perdeu a paciência!');
          if (inAdventure) {
            await this.type('Respira fundo... conta até dez... e tenta de novo!');
            await setB(100);
            gHp = 100; await gBar.set(1, true);
            ef = limpo();
          } else {
            await this.type(`${groom.nome} aproveitou e fugiu...`);
            result = 'lost';
          }
        }
      };

      while (!result) {
        const choice = await this.battleMenu(inAdventure);
        if (choice === 0) {
          const mv = await this.movesMenu();
          if (mv < 0) continue;
          const move = MOVES[mv];
          this.closeMenuBox();
          await this.type(`${brideName} usou ${move.golpe}! (tipo ${move.tipo})`, 1500);
          this.tweens.add({ targets: brideImg, x: brideImg.x + 24, duration: 100, yoyo: true });
          await this.hearts(brideImg, gs, move.dano ? 5 : 3);
          if (Math.random() > move.acerto) {
            await this.type(move.erro || 'Mas ele se fez de desentendido... errou!');
          } else {
            if (move.dano) await hurtGroom(Phaser.Math.Between(move.dano[0], move.dano[1]));
            await applyEffect(move);
          }
          await groomTurn();
        } else if (choice === 1) {
          this.closeMenuBox();
          await this.type(`${brideName} jogou a ALIANÇA!`, 250);
          const caught = await this.throwRing(gs, gHp);
          if (caught) {
            await this.type(`Isso! ${groom.nome} foi capturado!`);
            result = 'captured';
            Input.buzz(this.team, 'captura');
          } else {
            Input.buzz(this.team, 'escapou');
            await this.type(Phaser.Utils.Array.GetRandom(['Ah não! Ele escapou da aliança!', 'Quase! Ele ainda não está pronto!', 'Ele fugiu do compromisso... de novo!']));
            await groomTurn();
          }
        } else {
          this.closeMenuBox();
          sfx(this, 'sfx_fuga', 0.6);
          await this.type('A esposa deixou ele pensar um pouco... e saiu de fininho.');
          result = 'fled';
        }
      }

      if (result === 'captured' && !inAdventure) {
        this.state.captured.push(groomIdx);
        this.refreshHud();
        const need = CONFIG.regras.noivosParaSair;
        if (need && this.state.captured.length === need) {
          this.world.refreshExit();
          await this.type('Vocês têm maridos suficientes! A SAÍDA do templo se abriu!');
        } else if (need && this.state.captured.length < need) {
          await this.type(`Faltam ${need - this.state.captured.length} marido(s) para abrir a saída.`);
        }
      }

      this.closeTextBox();
      const cover = this.add.rectangle(HALF / 2, H / 2, HALF, H, 0x000000).setDepth(70).setAlpha(0);
      await new Promise((r) => this.tweens.add({ targets: cover, alpha: 1, duration: 250, onComplete: r }));
      c.destroy();
      gBar.destroy(); bBar.destroy();
      this.battle = null;
      this.state.inBattle = false;
      Music.refresh(this);
      await new Promise((r) => this.tweens.add({ targets: cover, alpha: 0, duration: 250, onComplete: r }));
      cover.destroy();
      this.mode = inAdventure ? prevMode : 'explore';
      return result;
    }

    async blink(obj) {
      for (let i = 0; i < 3; i++) { obj.setAlpha(0.15); await wait(this, 70); obj.setAlpha(1); await wait(this, 70); }
    }

    async hearts(from, to, n) {
      const ps = [];
      for (let i = 0; i < n; i++) {
        const h = this.add.image(from.x + 40, from.y - 40, 'coracao').setScale(2).setDepth(35);
        ps.push(new Promise((r) => this.tweens.add({
          targets: h, x: to.x + Phaser.Math.Between(-30, 30), y: to.y + Phaser.Math.Between(-30, 30),
          duration: 450, delay: i * 70, ease: 'Sine.easeIn', onComplete: () => { h.destroy(); r(); },
        })));
      }
      await Promise.all(ps);
    }

    async throwRing(gs, gHp) {
      const ring = this.add.image(110, 300, 'alianca').setScale(3).setDepth(35);
      // arco até o noivo
      await new Promise((r) => this.tweens.add({
        targets: ring, x: gs.x, duration: 500, onComplete: r,
      }));
      this.tweens.add({ targets: ring, y: { from: 300, to: 110 }, duration: 250, ease: 'Quad.easeOut', yoyo: false });
      this.tweens.add({ targets: ring, angle: 720, duration: 500 });
      await wait(this, 260);
      sfx(this, 'sfx_magia', 0.5);
      await new Promise((r) => this.tweens.add({ targets: gs, scale: 0.1, alpha: 0, duration: 300, onComplete: r }));
      await new Promise((r) => this.tweens.add({ targets: ring, y: 190, duration: 300, ease: 'Bounce.easeOut', onComplete: r }));

      const chance = 0.2 + 0.8 * Math.pow(1 - gHp / 100, 1.3);
      const caught = Math.random() < chance;
      const shakes = caught ? 3 : Phaser.Math.Between(0, 2);
      for (let i = 0; i < shakes; i++) {
        await wait(this, 350);
        Input.buzz(this.team, 'balanco');
        await new Promise((r) => this.tweens.add({ targets: ring, angle: { from: -25, to: 25 }, duration: 120, yoyo: true, onComplete: () => { ring.angle = 0; r(); } }));
      }
      await wait(this, 350);
      if (caught) {
        for (let i = 0; i < 8; i++) {
          const h = this.add.image(ring.x, ring.y, 'coracao').setScale(1.5).setDepth(36);
          const a = (i / 8) * Math.PI * 2;
          this.tweens.add({ targets: h, x: ring.x + Math.cos(a) * 70, y: ring.y + Math.sin(a) * 70, alpha: 0, duration: 700, onComplete: () => h.destroy() });
        }
        sfx(this, 'sfx_magia', 0.8);
        await wait(this, 400);
        ring.destroy();
        return true;
      }
      ring.destroy();
      const sc = gs.getData('scale');
      await new Promise((r) => this.tweens.add({ targets: gs, scale: sc, alpha: 1, duration: 250, onComplete: r }));
      return false;
    }

    menuBox(x, y, w, h) {
      this.closeMenuBox();
      const c = this.add.container(0, 0).setDepth(45);
      c.add(box(this, x, y, w, h));
      this.mb = c;
      return c;
    }
    closeMenuBox() { if (this.mb) { this.mb.destroy(); this.mb = null; } }

    async battleMenu(noFlee) {
      const tb = this.textBox();
      tb.arrow.setVisible(false);
      tb.t.setText('O que a\nesposa vai\nfazer?');
      const c = this.menuBox(226, BOX_Y, HALF - 226, BOX_H);
      const opts = (noFlee ? ['LUTAR', 'ALIANÇA'] : ['LUTAR', 'ALIANÇA', 'FUGIR']).map((s, i) => {
        const t = txt(this, 266, BOX_Y + 26 + i * 34, s, 14, '#202030', { pixel: true });
        c.add(t);
        return { text: t };
      });
      return this.choose(opts, 1, false);
    }

    async movesMenu() {
      const c = this.menuBox(0, BOX_Y, HALF, BOX_H);
      const opts = MOVES.map((m, i) => {
        const t = txt(this, 40 + (i % 2) * 222, BOX_Y + 14 + Math.floor(i / 2) * 34, m.nome, 26, '#202030');
        c.add(t);
        return { text: t };
      });
      c.add(txt(this, HALF - 20, H - 16, 'B = voltar', 18, '#7080a0').setOrigin(1, 0.5));
      const r = await this.choose(opts, 2, true);
      return r;
    }

    // ------------------------------------------------------------ QUIZ DOS MAGOS
    async startQuiz(wiz) {
      if (this.mode !== 'explore') return;
      this.mode = 'quiz';
      if (this.balloon) { this.balloon.destroy(); this.balloon = null; }
      const item = ITEM_NAMES[wiz.recompensa] || wiz.recompensa.toUpperCase();
      const st = this.state;
      if (st.wizardsDone.has(wiz.idx)) {
        await this.say([`${wiz.nome}: Já te dei minha ${item}. Agora corre que a saída te espera!`], true);
        this.mode = 'explore';
        return;
      }
      const cd = (this.cooldowns || (this.cooldowns = {}))[wiz.idx] || 0;
      const agora = this.time.now - Match.startAt; // a pausa anda Match.startAt: não conta na espera
      if (agora < cd) {
        const s = Math.ceil((cd - agora) / 1000);
        await this.say([`${wiz.nome}: Hmm... volte em ${s} segundo(s) para outra pergunta.`], true);
        this.mode = 'explore';
        return;
      }
      await this.say([`Eu sou o ${wiz.nome}! Acerte minha pergunta e ganhe uma ${item}!`], true);

      // escolhe pergunta ainda não usada por este time
      const all = CONFIG.perguntas.map((_, i) => i);
      let free = all.filter((i) => !st.usedQuestions.has(i));
      if (!free.length) { st.usedQuestions.clear(); free = all; }
      const qi = Phaser.Utils.Array.GetRandom(free);
      st.usedQuestions.add(qi);
      const q = CONFIG.perguntas[qi];

      // painel da pergunta
      const c = this.add.container(0, 0).setDepth(40);
      const shade = this.add.rectangle(HALF / 2, H / 2, HALF, H, 0x100818, 0.6);
      c.add(shade);
      c.add(box(this, 10, 50, HALF - 20, H - 60));
      const wsp = this.add.sprite(52, 100, 'personagens', 140).setScale(4).play('mago_idle');
      c.add(wsp);
      c.add(txt(this, 92, 70, wiz.nome.toUpperCase(), 12, '#5a3a9a', { pixel: true }));
      c.add(txt(this, 92, 92, `prêmio: ${item}`, 24, '#a05070'));
      const qt = txt(this, 30, 140, q.pergunta, 30, '#202030', { wordWrap: { width: HALF - 60 }, lineSpacing: -4 });
      c.add(qt);
      const top = Math.max(250, 140 + qt.height + 20);
      const opts = q.alternativas.map((a, i) => {
        const t = txt(this, 66, top + i * 52, `${'ABCD'[i]}) ${a}`, 30, '#202030', { wordWrap: { width: HALF - 110 } });
        c.add(t);
        return { text: t };
      });
      const ans = await this.choose(opts, 1, false);
      const right = ans === q.certa - 1;
      opts[q.certa - 1].text.setColor('#20a050');
      if (!right) opts[ans].text.setColor('#d03040');
      await wait(this, 700);
      c.destroy();

      if (right) {
        sfx(this, 'sfx_magia', 0.8);
        st.wizardsDone.add(wiz.idx);
        await this.say(['ACERTOU! Muito bem, esposa!'], true);
        await this.giveItem(wiz.recompensa);
      } else {
        this.cooldowns[wiz.idx] = this.time.now - Match.startAt + CONFIG.regras.esperaAoErrar * 1000;
        await this.say([`Errou! A certa era: ${q.alternativas[q.certa - 1]}.`, `Volte em ${CONFIG.regras.esperaAoErrar} segundos para outra pergunta.`], true);
      }
      this.mode = 'explore';
    }

    async giveItem(kind) {
      const known = { tocha: 'tocha', picareta: 'picareta', bussola: 'bussola' };
      const icon = this.add.image(HALF / 2, H / 2 - 30, known[kind] || 'coracao').setScale(1).setDepth(60);
      this.tweens.add({ targets: icon, scale: 6, duration: 500, ease: 'Back.easeOut' });
      sfx(this, 'sfx_magia', 0.7);
      Input.rumble(this.team, 400, 0.5);
      if (kind === 'tocha') {
        this.state.torches++;
        this.world.setVision(this.state.torches, true);
        this.refreshHud();
        await this.say(['Vocês ganharam uma TOCHA! Agora dá pra enxergar mais longe.'], true);
      } else if (kind === 'picareta') {
        this.state.pickaxe = true;
        this.refreshHud();
        await this.say(['Vocês ganharam a PICARETA! Fiquem de frente para uma pedra e apertem A para quebrar.'], true);
      } else if (kind === 'bussola') {
        this.state.compass = true;
        this.refreshHud();
        await this.say(['Vocês ganharam a BÚSSOLA! A seta no canto aponta para o próximo marido (ou para a saída).'], true);
      } else if (kind) {
        this.state.prizes.push(kind);
        await this.say(['PRÊMIO: ' + kind], true);
      }
      icon.destroy();
    }

    // ------------------------------------------------------------ AVENTURA DOS NOIVOS
    portrait(groomIdx) {
      const groom = CONFIG.noivos[groomIdx];
      const c = this.add.container(0, 0).setDepth(38);
      c.add(box(this, 16, 50, HALF - 32, 150));
      const look = G.groomLook(this, groomIdx);
      c.add(this.add.circle(96, 125, 58, 0xf8dce4));
      c.add(this.add.image(96, 125, look.portrait).setScale(look.scale));
      c.add(txt(this, 170, 76, groom.nome.toUpperCase().slice(0, 14), 14, '#202030', { pixel: true }));
      // conta na ordem em que o time encontra os maridos (a posição no caminho mostrava "2 de 3" no primeiro)
      const total = Match.mazes[this.team].grooms.length;
      const n = Math.min(total, this.state.captured.filter((k) => k !== groomIdx).length + 1);
      c.add(txt(this, 170, 104, `Aventura ${n} de ${total}`, 26, '#a05070'));
      c.add(txt(this, 170, 134, 'Prêmio: ???', 26, '#6878a8'));
      c.setAlpha(0);
      this.tweens.add({ targets: c, alpha: 1, duration: 250 });
      return c;
    }

    async askOptions(question, options) {
      await this.type(question, -1);
      const longest = Math.max(...options.map((o) => o.length));
      const w = Math.min(HALF - 20, Math.max(150, longest * 14 + 70));
      const h = options.length * 44 + 26;
      const c = this.menuBox(HALF - w - 6, BOX_Y - h - 4, w, h);
      const opts = options.map((o, i) => {
        const t = txt(this, HALF - w + 40, BOX_Y - h + 12 + i * 44, o, 30, '#202030');
        c.add(t);
        return { text: t };
      });
      const r = await this.choose(opts, 1, false);
      this.closeMenuBox();
      return r;
    }

    async startAdventure(groomIdx) {
      if (this.mode !== 'explore') return false;
      this.mode = 'adventure';
      const groom = CONFIG.noivos[groomIdx];
      const steps = groom.aventura || [];
      let card = this.portrait(groomIdx);
      const cheers = ['Isso aí!', 'Acertou!', 'Muito bem!', 'Essa esposa conhece o marido!'];
      for (const step of steps) {
        if (typeof step === 'string') { await this.type(`${groom.nome}: ${step}`); continue; }
        if (step.narrador) { await this.type(step.narrador); continue; }
        if (step.luta) {
          this.closeTextBox();
          card.destroy();
          await this.startBattle(groomIdx, true);
          card = this.portrait(groomIdx);
          continue;
        }
        if (step.pergunta) {
          const options = step.opcoes || ['SIM', 'NÃO'];
          for (;;) {
            const ans = await this.askOptions(step.pergunta, options);
            if (ans === step.certa - 1) {
              sfx(this, 'sfx_magia', 0.5);
              Input.buzz(this.team, 'acerto');
              await this.type(step.acertou ? `${groom.nome}: ${step.acertou}` : Phaser.Utils.Array.GetRandom(cheers));
              break;
            }
            sfx(this, 'sfx_fuga', 0.5);
            this.cameras.main.shake(200, 0.006);
            Input.rumble(this.team, 300, 1);
            await this.type(step.errou ? `${groom.nome}: ${step.errou}` : 'Hmm... não foi isso! Tenta de novo.');
            const secs = CONFIG.regras.esperaAoErrar || 0;
            for (let s = secs; s > 0; s--) { await this.type(`Esperem ${s}...`, 700); }
          }
        }
      }
      this.closeTextBox();
      card.destroy();
      this.state.captured.push(groomIdx);
      this.refreshHud();
      await this.giveItem(groom.premio);
      if (groom.premioReal) await this.giveItem(groom.premioReal);
      const need = needGrooms(this.team);
      const lines = [`${groom.nome} agora segue a esposa!`];
      if (!G.SOLO) Input.buzz(1 - this.team, 'rival');
      if (this.state.captured.length === need) Input.buzz(this.team, 'saida');
      if (this.state.captured.length === need) lines.push('Todos os maridos estão com vocês! A SAÍDA do templo se abriu!');
      else lines.push(`Faltam ${need - this.state.captured.length} marido(s) para abrir a saída.`);
      await this.say(lines, true);
      this.mode = 'explore';
      return true;
    }
  }

  window.UIScenes = [class extends UI { constructor() { super(0); } }, class extends UI { constructor() { super(1); } }];
})();
