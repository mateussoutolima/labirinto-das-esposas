// Cena do labirinto de um time (metade da tela).
(function () {
  const { HALF, GAP, H, ZOOM, TILE } = G;
  const T = Maze.T;
  const STEP_MS = 170;
  const V = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
  const SIGHT = 4; // quantos quadradinhos o noivo enxerga à frente

  function dirFromTo(a, b) {
    if (b.x > a.x) return 'right';
    if (b.x < a.x) return 'left';
    if (b.y > a.y) return 'down';
    return 'up';
  }

  window.needGrooms = (team) => {
    const r = CONFIG.regras.noivosParaSair, n = Match.mazes[team].grooms.length;
    return r === 'todos' || r == null ? n : Math.min(r, n);
  };

  class World extends Phaser.Scene {
    constructor(team) { super('world' + team); this.team = team; }

    create() {
      const team = this.team;
      this.input2 = Input.teams[team];
      this.state = Match.teams[team];
      this.ui = this.scene.get('ui' + team);
      const mz = Match.mazes[team];
      this.mz = mz;

      const cam = this.cameras.main;
      cam.setViewport(team * (HALF + GAP), 0, HALF, H);
      cam.setZoom(ZOOM);
      cam.setBackgroundColor('#000000');
      cam.setRoundPixels(true);

      this.tiles = mz.tiles.map((row) => row.slice());
      this.map = this.make.tilemap({ data: this.tiles, tileWidth: TILE, tileHeight: TILE });
      const ts = this.map.addTilesetImage('tileset', 'tileset', TILE, TILE, 0, 0);
      this.layer = this.map.createLayer(0, ts, 0, 0);

      // magos (becos sem saída)
      this.wizards = mz.wizards.map((m) => {
        const s = this.add.sprite(m.x * TILE + 8, m.y * TILE + 6, 'personagens', 140).setDepth(4);
        this.faceSprite(s, m.facing, 140);
        return { ...m, sprite: s, base: 140 };
      });

      // noivos (no caminho)
      this.grooms = mz.grooms.map((g) => {
        const look = G.groomLook(this, g.idx);
        const base = look.base;
        const s = this.add.sprite(g.x * TILE + 8, g.y * TILE + 6, look.walkTex, base).setDepth(4).setScale(look.esc);
        this.faceSprite(s, g.facing, base);
        return { ...g, sprite: s, base, done: false, busy: false };
      });

      // obstáculos (louça suja, toalha molhada...): só saem com o marido responsável junto
      this.obstacles = (mz.obstacles || []).map((o) => {
        const cfg = Match.obstaculos[o.idx];
        const tex = this.textures.exists(cfg.imagem) ? cfg.imagem : 'exclamacao';
        const s = this.add.image(o.x * TILE + 8, o.y * TILE + 8, tex).setDepth(4);
        return { ...o, cfg, sprite: s, done: false };
      });

      // tochas no chão: passar por cima pega (cada uma aumenta um pouco a visão)
      this.torchItems = (mz.torches || []).map((t) => {
        const s = this.add.image(t.x * TILE + 8, t.y * TILE + 8, 'tocha').setDepth(3);
        this.tweens.add({ targets: s, y: s.y - 2, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        return { ...t, sprite: s, taken: false };
      });

      // picareta no chão, perto da pedra do caminho: passar por cima pega
      this.pickaxeItem = mz.pickaxe && this.add.image(mz.pickaxe.x * TILE + 8, mz.pickaxe.y * TILE + 8, 'picareta').setDepth(3);
      if (this.pickaxeItem) this.tweens.add({ targets: this.pickaxeItem, y: this.pickaxeItem.y - 2, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

      // bichos perdidos (obstáculo com "buscar"): passar por cima pega
      this.bichos = (mz.bichos || []).map((b) => {
        const tex = this.textures.exists(b.imagem) ? b.imagem : 'coracao';
        const s = this.add.image(b.x * TILE + 8, b.y * TILE + 8, tex).setDepth(3);
        this.tweens.add({ targets: s, y: s.y - 1, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        return { ...b, sprite: s, taken: false };
      });

      // noiva
      this.px = mz.start.x; this.py = mz.start.y;
      this.facing = 'down';
      this.player = this.add.sprite(this.px * TILE + 8, this.py * TILE + 6, 'noivas', team * 10).setDepth(5);
      this.moving = false;
      this.trail = []; // casas por onde a noiva passou (para os noivos seguirem)
      this.followers = [];

      // escuridão que acompanha a noiva
      this.dark = this.add.image(this.player.x, this.player.y, 'escuro').setDepth(10);
      this.setVision(0, false);

      cam.startFollow(this.player, true);
      cam.setBounds(-200, -200, mz.w * TILE + 400, mz.h * TILE + 400);
      this.lastBlockMsg = 0;
      // a cena é reaproveitada na partida seguinte
      this.testGroom = null; this.testStarted = false;
      this.radarDist = undefined; this.nextBeat = this.lastWallBuzz = 0;
      // última ajuda: quando vem o próximo marido (ms de partida, contados de Match.startAt, para a
      // pausa não contar); null = o primeiro vem logo
      this.proxVinda = null;
      this.chegaEm = 0; // instante exato em que o passo atual termina (desempate na saída)

      // MODO TESTE (index.html?testar=Nome): a esposa já começa do lado desse marido e, depois
      // da aventura, é levada até o obstáculo dele. Serve para cada marido testar a sua jornada.
      const teste = window.TESTAR;
      if (teste) {
        this.testGroom = this.grooms.find((g) => CONFIG.noivos[g.idx].nome.trim().toLowerCase() === teste);
        if (this.testGroom) this.teleportNear(this.testGroom.x, this.testGroom.y);
      }

      this.events.once('shutdown', () => { this.tweens.killAll(); });
      // modo festa: todo mundo para e dança na batida
      const onBeat = (n) => this.danceBeat(n);
      const onDisco = (on) => this.setDisco(on);
      this.game.events.on('disco-beat', onBeat);
      this.game.events.on('disco', onDisco);
      this.events.once('shutdown', () => { this.game.events.off('disco-beat', onBeat); this.game.events.off('disco', onDisco); });
      this.refreshExit(); // um labirinto sem maridos para este time já começa com a saída aberta
    }

    dancers() {
      const list = [{ s: this.player, base: this.team * 10 }];
      for (const g of this.grooms) list.push({ s: g.sprite, base: g.base });
      for (const m of this.wizards) list.push({ s: m.sprite, base: 140 });
      return list;
    }

    setDisco(on) {
      // a escuridão continua igual: as luzes da festa só colorem, não revelam o mapa
      if (on) return;
      this.faceSprite(this.player, this.facing, this.team * 10);
      for (const g of this.grooms) if (!g.done) this.faceSprite(g.sprite, g.facing, g.base);
      for (const m of this.wizards) this.faceSprite(m.sprite, m.facing, 140);
    }

    danceBeat(n) {
      const moves = ['down', 'left', 'down', 'right', 'up', 'right', 'down', 'left'];
      this.dancers().forEach(({ s, base }, k) => {
        if (!s || !s.visible) return;
        this.faceSprite(s, moves[(n + k) % moves.length], base);
        if ((n + k) % 2 === 0) this.tweens.add({ targets: s, y: s.y - 4, duration: 110, yoyo: true, ease: 'Quad.Out' });
      });
    }

    faceSprite(s, dir, base) {
      s.setFlipX(dir === 'left');
      s.setFrame(base + (dir === 'down' ? 0 : dir === 'up' ? 1 : 2));
    }

    walkAnim(s, dir, base) {
      // anima trocando quadros (vale para noiva e noivos)
      s.setFlipX(dir === 'left');
      const frames = dir === 'down' ? [4, 0, 5, 0] : dir === 'up' ? [6, 1, 7, 1] : [8, 2, 9, 2];
      s.walkFrame = ((s.walkFrame || 0) + 1) % 4;
      s.setFrame(base + frames[s.walkFrame]);
      s.setData('stepTimer', this.time.delayedCall(STEP_MS / 2, () => {
        s.walkFrame = (s.walkFrame + 1) % 4; s.setFrame(base + frames[s.walkFrame]);
      }));
    }

    setVision(level, animate) {
      const r = CONFIG.regras.visao[Math.min(level, CONFIG.regras.visao.length - 1)];
      const scale = (r * TILE) / 32;
      if (!animate) { this.dark.setScale(scale); return; }
      this.tweens.add({ targets: this.dark, scale, duration: 1200, ease: 'Sine.easeOut' });
    }

    tileAt(x, y) {
      if (x < 0 || y < 0 || x >= this.mz.w || y >= this.mz.h) return T.WALL;
      return this.tiles[y][x];
    }
    wizardAt(x, y) { return this.wizards.find((m) => m.x === x && m.y === y); }
    groomAt(x, y) { return this.grooms.find((g) => !g.done && g.x === x && g.y === y); }
    obstacleAt(x, y) { return this.obstacles.find((o) => !o.done && o.x === x && o.y === y); }

    exitOpen() { return this.state.captured.length >= needGrooms(this.team); }

    // quanto o time já fez (Maze.progresso: maridos primeiro; depois obstáculos e itens que ele mesmo resolveu)
    progresso() {
      const feitos = this.obstacles.filter((o) => o.done && !o.porAjuda).length + this.bichos.filter((b) => b.taken && !b.porAjuda).length;
      return Maze.progresso(this.state.captured.length, needGrooms(this.team), feitos, this.obstacles.length + this.bichos.length);
    }

    refreshExit() {
      const e = this.mz.exit;
      const want = this.exitOpen() ? T.EXIT_OPEN : T.EXIT;
      if (this.tiles[e.y][e.x] !== want) {
        this.tiles[e.y][e.x] = want;
        this.map.putTileAt(want, e.x, e.y);
      }
    }

    passable(x, y) {
      const t = this.tileAt(x, y);
      if (t === T.WALL || t === T.ROCK || t === T.EXIT) return false;
      return !this.wizardAt(x, y) && !this.groomAt(x, y) && !this.obstacleAt(x, y);
    }

    front() {
      const d = V[this.facing];
      return { x: this.px + d[0], y: this.py + d[1] };
    }

    // próximo objetivo (para a bússola): noivo que falta, senão a saída
    objective() {
      // com o dono já junto, a bússola leva primeiro aos bichos que faltam
      const bicho = this.bichos.find((b) => !b.taken && this.state.captured.includes((this.obstacles.find((o) => !o.done && o.idx === b.ob) || {}).groomIdx));
      if (bicho) return { x: bicho.x, y: bicho.y };
      const g = this.grooms.find((gg) => !gg.done);
      if (g) return { x: g.x, y: g.y };
      return this.mz.exit;
    }

    update(time) {
      const ui = this.ui;
      this.dark.setPosition(this.player.x, this.player.y);
      if (window.Disco && Disco.on) return; // festa: ninguém anda
      if (!ui || ui.mode !== 'explore' || time < Match.startAt || Match.winner != null || ui.state.finishedAt) return; // chegou à saída: espera o fim do quadro decidir
      this.heartbeat(time);
      if (this.testGroom && !this.testStarted) { this.testStarted = true; this.challenge(this.testGroom); return; }
      // última ajuda: os maridos que faltam vêm até a esposa, um por vez, Maze.AJUDA.VINDA_S depois
      // de acabar a aventura do anterior. Todos de uma vez decidiam a partida no fim; assim a ajuda
      // serve para alcançar. Quem está na frente do outro time não recebe enquanto estiver na frente
      // (o de trás sempre recebe, então os dois acabam completos e a partida sempre termina).
      if (this.state.maridosVem && !this.moving && time - Match.startAt >= (this.proxVinda || 0) && !this.ui.naFrente()) {
        const g = this.grooms.find((gg) => !gg.done && !gg.busy);
        if (g && this.summon(g)) return;
      }
      if (this.moving) return;
      // entre um passo e outro: é a hora das ajudas por tempo. No update da UI, quem anda sem soltar a
      // tecla quase sempre está no meio de um passo, e a ajuda (que espera o passo acabar) atrasava
      ui.checkHelp();
      if (ui.mode !== 'explore') return;
      const inp = this.input2;

      if (inp.justDown('a')) { this.interact(); return; }

      const dir = inp.dir();
      if (!dir) { this.faceSprite(this.player, this.facing, this.team * 10); return; }
      this.facing = dir;
      const f = this.front();
      if (!this.passable(f.x, f.y)) {
        this.faceSprite(this.player, dir, this.team * 10);
        const t = this.tileAt(f.x, f.y);
        if (t === T.WALL && time - (this.lastWallBuzz || 0) > 450) { this.lastWallBuzz = time; Input.buzz(this.team, 'parede'); }
        if (t === T.ROCK && this.state.pickaxe) { // com a picareta, é preciso apertar A
          if (time - this.lastBlockMsg > 2500) { this.lastBlockMsg = time; this.ui.toast('Aperte A para usar a picareta!'); }
          return;
        }
        if ((t === T.EXIT || t === T.ROCK || this.groomAt(f.x, f.y) || this.obstacleAt(f.x, f.y)) && time - this.lastBlockMsg > 1500) { this.lastBlockMsg = time; this.interact(); }
        return;
      }
      this.trail.unshift({ x: this.px, y: this.py });
      this.trail.length = Math.min(this.trail.length, 12);
      this.moving = true;
      this.chegaEm = time + STEP_MS;
      this.px = f.x; this.py = f.y;
      this.walkAnim(this.player, dir, this.team * 10);
      this.tweens.add({
        targets: this.player, x: f.x * TILE + 8, y: f.y * TILE + 6, duration: STEP_MS,
        onComplete: () => { this.moving = false; this.arrived(); },
      });
      this.moveFollowers();
    }

    moveFollowers() {
      this.followers.forEach((g, k) => {
        const to = this.trail[k];
        if (!to || (to.x === g.fx && to.y === g.fy)) return;
        const dir = dirFromTo({ x: g.fx, y: g.fy }, to);
        g.fx = to.x; g.fy = to.y;
        this.walkAnim(g.sprite, dir, g.base);
        this.tweens.add({ targets: g.sprite, x: to.x * TILE + 8, y: to.y * TILE + 6, duration: STEP_MS });
      });
    }

    // um marido que faltava aparece do lado da esposa e começa a aventura dele
    summon(g) {
      // uma casa ao lado sem ninguém (nem quem já a segue); num beco, espera ela sair de lá (tenta de
      // novo a cada quadro), porque o marido anda em linha reta até ela e não pode vir de longe
      const spot = Object.values(V).map(([dx, dy]) => ({ x: this.px + dx, y: this.py + dy }))
        .find((p) => this.passable(p.x, p.y) && !this.followers.some((f) => f.fx === p.x && f.fy === p.y));
      if (!spot) return false;
      g.x = spot.x; g.y = spot.y;
      g.sprite.setPosition(spot.x * TILE + 8, spot.y * TILE + 6).setAlpha(0);
      this.tweens.add({ targets: g.sprite, alpha: 1, duration: 300 });
      this.faceSprite(g.sprite, dirFromTo(spot, { x: this.px, y: this.py }), g.base);
      // o intervalo conta do fim da aventura dele (a pausa anda Match.startAt, então não conta)
      this.proxVinda = Infinity;
      this.challenge(g).then(() => { this.proxVinda = this.time.now - Match.startAt + Maze.AJUDA.VINDA_S * 1000; });
      return true;
    }

    // leva a esposa (e quem a segue) para uma casa livre ao lado de (tx, ty), olhando para lá
    teleportNear(tx, ty) {
      const spot = Object.values(V).map(([dx, dy]) => ({ x: tx + dx, y: ty + dy })).find((p) => this.passable(p.x, p.y));
      if (!spot) return false;
      this.px = spot.x; this.py = spot.y;
      this.player.setPosition(spot.x * TILE + 8, spot.y * TILE + 6);
      this.facing = dirFromTo(spot, { x: tx, y: ty });
      this.faceSprite(this.player, this.facing, this.team * 10);
      this.trail = [];
      for (const g of this.followers) { g.fx = spot.x; g.fy = spot.y; g.sprite.setPosition(spot.x * TILE + 8, spot.y * TILE + 6); }
      this.radarDist = this.groomDistance();
      return true;
    }

    // RADAR DO CORAÇÃO: com um marido a até CONFIG.controle.radar casas (andando), o controle
    // pulsa como um coração, mais forte e mais rápido quanto mais perto ele estiver.
    groomDistance() {
      const max = (CONFIG.controle && CONFIG.controle.radar) || 0;
      if (!max) return null;
      const targets = new Set(this.grooms.filter((g) => !g.done && !g.busy).map((g) => g.x + ',' + g.y));
      if (!targets.size) return null;
      const seen = new Set([this.px + ',' + this.py]);
      let frontier = [[this.px, this.py]];
      for (let d = 1; d <= max && frontier.length; d++) {
        const next = [];
        for (const [x, y] of frontier) for (const [dx, dy] of Object.values(V)) {
          const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
          if (seen.has(k)) continue;
          seen.add(k);
          if (targets.has(k)) return d;
          const t = this.tileAt(nx, ny);
          if (t !== T.WALL && t !== T.ROCK && t !== T.EXIT) next.push([nx, ny]);
        }
        frontier = next;
      }
      return null;
    }

    heartbeat(time) {
      if (this.radarDist === undefined) this.radarDist = this.groomDistance();
      const d = this.radarDist, max = (CONFIG.controle && CONFIG.controle.radar) || 0;
      if (d == null || !max || time < (this.nextBeat || 0)) return;
      const k = 1 - (d - 1) / max; // 1 = colado, ~0 = no limite do radar
      Input.pattern(this.team, [[60, 0.25 + 0.6 * k, 110], [60, 0.15 + 0.45 * k]]);
      this.nextBeat = time + 450 + (1 - k) * 1300;
    }

    pickTorch() {
      const t = this.torchItems.find((it) => !it.taken && it.x === this.px && it.y === this.py);
      if (!t) return;
      t.taken = true;
      this.tweens.killTweensOf(t.sprite);
      this.tweens.add({ targets: t.sprite, y: t.sprite.y - 12, alpha: 0, scale: 1.6, duration: 450, onComplete: () => t.sprite.destroy() });
      this.state.torches++;
      this.setVision(this.state.torches, true);
      sfx(this, 'sfx_magia', 0.45);
      Input.buzz(this.team, 'acerto');
      this.ui.refreshHud();
      this.ui.toast('+1 TOCHA! Dá pra enxergar mais longe.');
    }

    pickPickaxe() {
      const s = this.pickaxeItem, p = this.mz.pickaxe;
      if (!s || this.px !== p.x || this.py !== p.y) return;
      if (this.state.pickaxe) { this.dropPickaxeItem(); return; } // já têm uma (mago ou ajuda)
      this.pickaxeItem = null;
      this.state.pickaxe = true;
      this.tweens.killTweensOf(s);
      this.tweens.add({ targets: s, y: s.y - 14, alpha: 0, scale: 1.8, duration: 600, onComplete: () => s.destroy() });
      sfx(this, 'sfx_magia', 0.6);
      Input.buzz(this.team, 'acerto');
      this.ui.refreshHud();
      this.ui.toast('Acharam uma PICARETA! Dá pra quebrar as pedras.');
    }

    // a picareta do chão some (o time ganhou outra): sem isso, pisar nela repetia o aviso
    dropPickaxeItem() {
      const s = this.pickaxeItem;
      if (!s) return;
      this.pickaxeItem = null;
      this.tweens.killTweensOf(s);
      this.tweens.add({ targets: s, alpha: 0, duration: 400, onComplete: () => s.destroy() });
    }

    pickBicho() {
      const b = this.bichos.find((it) => !it.taken && it.x === this.px && it.y === this.py);
      if (!b) return;
      b.taken = true;
      this.state.bichos.add(b.ob + ':' + b.k);
      this.tweens.killTweensOf(b.sprite);
      this.tweens.add({ targets: b.sprite, y: b.sprite.y - 14, alpha: 0, scale: 1.8, duration: 600, onComplete: () => b.sprite.destroy() });
      const todos = this.bichos.filter((it) => it.ob === b.ob);
      const achados = todos.filter((it) => it.taken).length;
      sfx(this, 'sfx_magia', 0.6);
      Input.buzz(this.team, 'acerto');
      this.ui.toast(`Acharam: ${b.nome}! (${achados} de ${todos.length})`);
    }

    arrived() {
      this.pickTorch();
      this.pickPickaxe();
      this.pickBicho();
      this.radarDist = this.groomDistance();
      const t = this.tileAt(this.px, this.py);
      if (t === T.FLOWERS) sfx(this, 'sfx_passo', 0.2);
      if (t === T.EXIT_OPEN) { this.ui.win(); return; }
      if (window.Disco && Disco.on) return; // durante a festa ninguém começa aventura
      const g = this.spotted();
      if (g) this.challenge(g);
    }

    // algum noivo viu a noiva? (na frente dele, até SIGHT casas, sem parede no meio; ou colado nela)
    spotted() {
      for (const g of this.grooms) {
        if (g.done || g.busy) continue;
        const dist = Math.abs(g.x - this.px) + Math.abs(g.y - this.py);
        if (dist === 1) return g;
        const [dx, dy] = V[g.facing];
        for (let k = 1; k <= SIGHT; k++) {
          const x = g.x + dx * k, y = g.y + dy * k;
          const tt = this.tileAt(x, y);
          if (x === this.px && y === this.py) return g;
          // obstáculo, mago e outro marido também tapam a visão (senão ele atravessava o obstáculo
          // fechado até a esposa e era pego sem que o obstáculo abrisse)
          if (tt === T.WALL || tt === T.ROCK || this.obstacleAt(x, y) || this.wizardAt(x, y) || this.groomAt(x, y)) break;
        }
      }
      return null;
    }

    async challenge(g) {
      if (this.ui.mode !== 'explore') return;
      g.busy = true;
      this.ui.mode = 'busy';
      // encontrou um noivo: música de batalha para os dois times
      this.ui.state.withGroom = true;
      Music.encounter(this);
      // "!" em cima do noivo
      const bang = this.add.image(g.sprite.x, g.sprite.y - 17, 'exclamacao').setDepth(12).setScale(0.55);
      sfx(this, 'sfx_magia', 0.4);
      Input.rumble(this.team, 250, 0.8);
      this.tweens.add({ targets: bang, y: bang.y - 3, duration: 120, yoyo: true, repeat: 2 });
      await G.wait(this, 800);
      bang.destroy();
      // noivo anda até ficar colado na noiva
      while (Math.abs(g.x - this.px) + Math.abs(g.y - this.py) > 1) {
        const dir = dirFromTo(g, { x: this.px, y: this.py });
        g.x += V[dir][0]; g.y += V[dir][1];
        this.walkAnim(g.sprite, dir, g.base);
        await new Promise((r) => this.tweens.add({ targets: g.sprite, x: g.x * TILE + 8, y: g.y * TILE + 6, duration: STEP_MS * 1.3, onComplete: r }));
      }
      this.faceSprite(g.sprite, dirFromTo(g, { x: this.px, y: this.py }), g.base);
      this.facing = dirFromTo({ x: this.px, y: this.py }, g);
      this.faceSprite(this.player, this.facing, this.team * 10);
      this.ui.mode = 'explore';
      const ok = await this.ui.startAdventure(g.idx);
      g.busy = false;
      this.ui.state.withGroom = false;
      Music.refresh(this);
      if (ok) this.join(g);
      if (ok && g === this.testGroom) {
        const ob = this.obstacles.find((o) => o.groomIdx === g.idx && !o.done);
        if (ob) this.teleportNear(ob.x, ob.y);
      }
    }

    join(g) {
      g.done = true;
      g.fx = g.x; g.fy = g.y;
      this.followers.push(g);
      g.sprite.setDepth(4.5 - this.followers.length * 0.01);
      this.refreshExit();
      this.radarDist = this.groomDistance();
    }

    async interact() {
      const f = this.front();
      const wiz = this.wizardAt(f.x, f.y);
      if (wiz) {
        this.faceSprite(wiz.sprite, OPP[this.facing], 140);
        await this.ui.startQuiz(wiz);
        this.faceSprite(wiz.sprite, wiz.facing, 140);
        return;
      }
      const g = this.groomAt(f.x, f.y);
      if (g && !g.busy) { this.challenge(g); return; }
      const ob = this.obstacleAt(f.x, f.y);
      if (ob) { await this.obstacle(ob); return; }
      const t = this.tileAt(f.x, f.y);
      // com a picareta, A sempre dá uma picaretada na frente; só a pedra quebra
      if (this.state.pickaxe && t !== T.EXIT) { await this.swingPickaxe(f); return; }
      if (t === T.ROCK) {
        await this.ui.say(['Uma pedra enorme bloqueia o caminho.', 'Com uma PICARETA dava pra quebrar... Deve ter uma aqui por perto!']);
      } else if (t === T.EXIT) {
        const need = needGrooms(this.team);
        await this.ui.say([`A SAÍDA está trancada!`, `Ela só abre quando ${need} maridos estiverem com vocês. Agora são ${this.state.captured.length}.`]);
      }
    }

    // obstáculo: com o marido responsável seguindo a esposa, ele resolve e o caminho abre
    async obstacle(ob) {
      const cfg = ob.cfg, groom = CONFIG.noivos[ob.groomIdx];
      const texto = (s) => (typeof s === 'string' ? s : s.narrador || '');
      if (!this.state.captured.includes(ob.groomIdx)) {
        Input.buzz(this.team, 'bloqueado');
        await this.ui.say((cfg.bloqueado || []).map(texto).concat(`Só o ${groom.nome} resolve isso. Encontrem ele e tragam até aqui!`));
        return;
      }
      const faltam = this.bichos.filter((b) => b.ob === ob.idx && !b.taken);
      if (faltam.length) {
        Input.buzz(this.team, 'bloqueado');
        await this.ui.say([`${groom.nome}: ${cfg.falta || 'Ainda falta gente pra achar!'}`, `Procurem pelo labirinto: ${faltam.map((b) => b.nome).join(', ')}.`]);
        return;
      }
      await this.ui.say((cfg.resolve || []).map((s) => (typeof s === 'string' ? `${groom.nome}: ${s}` : texto(s))));
      this.clearObstacle(ob);
    }

    // porAjuda: aberto pela ajuda de tempo. Isso não conta como progresso (World.progresso): senão o
    // time que recebeu a ajuda virava "na frente" na hora e o outro, que liderava, recebia logo depois
    clearObstacle(ob, porAjuda) {
      if (ob.done) return;
      ob.done = true;
      ob.porAjuda = !!porAjuda;
      // se o caminho abriu pela ajuda de tempo, os bichos dele somem junto
      for (const b of this.bichos) if (b.ob === ob.idx && !b.taken) { b.taken = true; b.porAjuda = !!porAjuda; this.tweens.killTweensOf(b.sprite); b.sprite.destroy(); }
      sfx(this, 'sfx_magia', 0.6);
      Input.buzz(this.team, 'resolvido');
      this.tweens.add({ targets: ob.sprite, alpha: 0, scale: 0.2, angle: 90, duration: 500, onComplete: () => ob.sprite.destroy() });
    }

    // a esposa levanta a picareta e golpeia a casa da frente
    async swingPickaxe(f) {
      this.ui.mode = 'busy';
      const [dx, dy] = V[this.facing];
      const lado = this.facing === 'left' ? -1 : 1;
      const base = this.team * 10;
      this.faceSprite(this.player, this.facing, base);
      const px = this.px * TILE + 8, py = this.py * TILE + 6;
      // cabo preso na mão: gira de trás (erguida) para a frente (golpe)
      const tool = this.add.image(px + dx * 4 + lado * 2, py + dy * 4 + 2, 'picareta')
        .setOrigin(0.15, 0.85).setFlipX(lado < 0).setDepth(this.facing === 'up' ? 3.9 : 6).setAngle(lado * -70);
      if (lado < 0) tool.setOrigin(0.85, 0.85);
      const tween = (cfg) => new Promise((r) => this.tweens.add({ ...cfg, onComplete: r }));
      await tween({ targets: tool, angle: lado * -95, duration: 120 });
      this.tweens.add({ targets: this.player, x: px + dx * 3, y: py + dy * 3, duration: 90, yoyo: true });
      await tween({ targets: tool, angle: lado * 55, x: tool.x + dx * 6, y: tool.y + dy * 6, duration: 110, ease: 'Quad.easeIn' });
      const acertou = this.tileAt(f.x, f.y) === T.ROCK;
      if (acertou) await this.breakRock(f.x, f.y);
      await G.wait(this, 90);
      tool.destroy();
      this.player.setPosition(px, py);
      if (this.ui.mode === 'busy') this.ui.mode = 'explore';
    }

    async breakRock(x, y) {
      this.ui.mode = 'busy';
      sfx(this, 'sfx_golpe', 0.8);
      this.cameras.main.shake(250, 0.01);
      for (let i = 0; i < 6; i++) {
        const b = this.add.rectangle(x * TILE + 8, y * TILE + 8, 3, 3, 0x9090a0).setDepth(6);
        this.tweens.add({ targets: b, x: b.x + Phaser.Math.Between(-14, 14), y: b.y + Phaser.Math.Between(-14, 10), alpha: 0, duration: 500, onComplete: () => b.destroy() });
      }
      this.tiles[y][x] = T.RUBBLE;
      this.map.putTileAt(T.RUBBLE, x, y);
      await G.wait(this, 300);
    }
  }

  window.WorldScenes = [class extends World { constructor() { super(0); } }, class extends World { constructor() { super(1); } }];
})();
