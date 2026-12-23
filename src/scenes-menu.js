// Carregamento, tela de título, tela final e música.
(function () {
  const { W, H, txt } = G;
  const A = (n) => window.ASSET(n);

  // ---------------------------------------------------------------- estado da partida
  window.Match = null;
  // escalacao: o time de cada marido nesta partida (1, 2, null = os dois, 0 = fora), da tela de escalação
  function newMatch(escalacao) {
    const R = CONFIG.regras;
    const seed = R.semente || Math.floor(Math.random() * 1e9);
    // um labirinto por time: mesma planta (mesma semente), cada um com os seus maridos e obstáculos
    const esc = escalacao || Escalacao.atual();
    const noivos = CONFIG.noivos.map((n, k) => Object.assign({}, n, { time: esc[k] })); // mesmos índices de CONFIG.noivos
    const obstaculos = Maze.obstaclesOf(CONFIG.noivos);
    const teams = G.SOLO ? [null, null] : [0, 1];
    // tamanhoLabirinto: 0 = automático pela escalação (Maze.tamanhoPara); outro número fixa o tamanho
    const tamanho = R.tamanhoLabirinto || Maze.tamanhoPara(noivos, teams);
    const mazes = Maze.generatePair(tamanho, seed, CONFIG.magos, noivos, obstaculos, teams, { tochas: R.tochasNoChao });
    window.Match = {
      seed, mazes, obstaculos, escalacao: esc,
      startAt: 0,
      winner: null,
      teams: [0, 1].map(() => ({ captured: [], prizes: [], torches: 0, pickaxe: false, compass: false, wizardsDone: new Set(), usedQuestions: new Set(), bichos: new Set(), finishedAt: null, inBattle: false, withGroom: false, ajudas: new Set(), maridosVem: false })),
    };
  }

  // ---------------------------------------------------------------- música
  // Uma música só para os dois times:
  //  - alguém encontrou um noivo (ou está lutando) -> música de batalha para os dois;
  //  - se o outro time encontra um noivo enquanto a batalha toca -> vinheta curta e a batalha continua;
  //  - ninguém mais com noivo -> volta a música do labirinto.
  window.Music = {
    current: null, key: null, jingle: null,
    want() {
      return Match && Match.teams.some((t) => t.inBattle || t.withGroom) ? 'musica_batalha' : 'musica_labirinto';
    },
    stopJingle() {
      if (this.jingle) { this.jingle.stop(); this.jingle.destroy(); this.jingle = null; }
    },
    play(scene, key) {
      this.stopJingle();
      if (this.key === key) { if (this.current && this.current.isPaused) this.current.resume(); return; }
      if (this.current) { this.current.stop(); this.current.destroy(); this.current = null; }
      this.key = key;
      if (!scene.cache.audio.exists(key)) return;
      this.current = scene.sound.add(key, { loop: true, volume: 0.5 });
      this.current.play();
    },
    // silêncio total (quando toca uma música escolhida pelo usuário)
    silence() {
      this.stopJingle();
      if (this.current) { this.current.stop(); this.current.destroy(); this.current = null; }
      this.key = null;
    },
    refresh(scene) {
      if (!Match || Match.winner != null || this.jingle || (window.Disco && Disco.on)) return; // durante a vinheta, quem decide é o fim dela; depois da vitória, vale a música dos créditos
      this.play(scene, this.want());
    },
    // um time acabou de encontrar um noivo
    encounter(scene) {
      if ((window.Disco && Disco.on) || (Match && Match.winner != null)) return;
      const battleOn = this.key === 'musica_batalha' && this.current && this.current.isPlaying;
      if (!battleOn || this.jingle || !scene.cache.audio.exists('jingle_encontro')) { this.refresh(scene); return; }
      this.current.pause();
      const j = scene.sound.add('jingle_encontro', { volume: 0.7 });
      this.jingle = j;
      j.once('complete', () => {
        if (this.jingle !== j) return;
        j.destroy();
        this.jingle = null;
        const k = this.want();
        if (k === this.key && this.current) this.current.resume();
        else this.play(scene, k);
      });
      j.play();
    },
  };
  window.sfx = (scene, key, vol) => { if (scene.cache.audio.exists(key) && G.somLivre(scene)) scene.sound.play(key, { volume: vol || 0.6 }); };

  // apaga o fundo liso de uma foto, a partir das bordas (a cor do canto de cima é o fundo)
  function semFundo(img) {
    const w = img.width, h = img.height;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, w, h), p = data.data;
    const bg = [p[0], p[1], p[2]];
    const seen = new Uint8Array(w * h), fila = [];
    for (let x = 0; x < w; x++) fila.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) fila.push(y * w, y * w + w - 1);
    while (fila.length) {
      const k = fila.pop();
      if (seen[k]) continue;
      seen[k] = 1;
      const j = k * 4;
      if (Math.abs(p[j] - bg[0]) + Math.abs(p[j + 1] - bg[1]) + Math.abs(p[j + 2] - bg[2]) > 18) continue;
      p[j + 3] = 0;
      if (k % w > 0) fila.push(k - 1);
      if (k % w < w - 1) fila.push(k + 1);
      if (k >= w) fila.push(k - w);
      if (k < w * (h - 1)) fila.push(k + w);
    }
    ctx.putImageData(data, 0, 0);
    return c;
  }

  // ---------------------------------------------------------------- boot
  class Boot extends Phaser.Scene {
    constructor() { super('boot'); }
    preload() {
      const t = txt(this, W / 2, H / 2, 'Carregando...', 32, '#ffffff').setOrigin(0.5);
      this.load.on('progress', (p) => t.setText('Carregando... ' + Math.round(p * 100) + '%'));
      this.load.spritesheet('noivas', A('noivas.png'), { frameWidth: 16, frameHeight: 16 });
      this.load.spritesheet('personagens', A('personagens.png'), { frameWidth: 16, frameHeight: 16 });
      this.load.spritesheet('noivos_mundo', A('noivos_mundo.png'), { frameWidth: 16, frameHeight: 16 });
      // bonecos dos maridos: visual: {...} é desenhado por peças no create (src/bonecos.js);
      // boneco: 'nome' -> assets/noivo_nome.png e noivo_nome_mundo.png (desenho feito à mão)
      // e desenhos dos obstáculos (imagem: 'nome' -> assets/nome.png): carregados pelo nome, sem mexer aqui
      const exists = (f) => !window.ASSET_DATA || !!window.ASSET_DATA[f];
      for (const b of new Set(CONFIG.noivos.filter((n) => !n.visual).map((n) => n.boneco).filter((b) => typeof b === 'string' && b))) {
        if (exists(`noivo_${b}_mundo.png`)) this.load.spritesheet(`noivo_${b}_mundo`, A(`noivo_${b}_mundo.png`), { frameWidth: 16, frameHeight: 16 });
        if (exists(`noivo_${b}.png`)) this.load.image(`noivo_${b}`, A(`noivo_${b}.png`));
      }
      // + os itens dos golpes do Duelo (src/duelo-regras.js)
      const duelo = window.DueloRegras ? Object.values(DueloRegras.GOLPES).concat([DueloRegras.GENERICOS]).flat().flatMap((g) => [g.item, ...(g.itens || [])]).concat(Object.values(DueloRegras.TROFEUS)) : [];
      // + os produtos do Mercado e os gatos do Jureg (src/mercado-regras.js)
      if (window.MercadoRegras) {
        for (const ps of Object.values(MercadoRegras.PRODUTOS)) for (const [id] of ps) duelo.push('merc_' + id);
        duelo.push('merc_lista', 'merc_celular', ...MercadoRegras.MANIAS.Jureg.gatos);
      }
      for (const im of new Set(Maze.obstaclesOf(CONFIG.noivos).flatMap((o) => [o.imagem, ...(o.buscar || []).map((b) => b.imagem)]).concat(duelo).filter(Boolean))) {
        if (exists(im + '.png')) this.load.image(im, A(im + '.png'));
      }
      this.load.spritesheet('tiles', A('tiles.png'), { frameWidth: 16, frameHeight: 16 });
      this.load.image('tileset', A('tiles.png'));
      for (const n of ['bussola', 'seta', 'exclamacao', 'alianca', 'tocha', 'picareta', 'coracao', 'noiva_costas_0', 'noiva_costas_1', 'noivo_0', 'noivo_1', 'noivo_2', 'noivo_3',
        'kite_agua_viva', 'kite_boia', 'kite_pipa', 'kite_palmeira', 'kite_pedra']) this.load.image(n, A(n + '.png'));
      for (const n of ['musica_titulo', 'musica_labirinto', 'musica_batalha', 'jingle_encontro', 'musica_festa', 'sfx_golpe', 'sfx_passo', 'sfx_magia', 'sfx_fuga']) this.load.audio(n, A(n + '.mp3'));
      // Ringue dos Maridos: cenários (320 x 180, aparecem 3x maiores), efeitos e sons (tools/luta_itens.py).
      // As folhas de quadros entram como imagem; src/modo-luta.js corta os quadros.
      for (const n of ['festa', 'praia', 'mercado', 'churrasco', 'cozinha', 'areia']) if (exists(`luta_cenario_${n}.png`)) this.load.image(`luta_cenario_${n}`, A(`luta_cenario_${n}.png`));
      for (const n of ['luta_cenarios_mini', 'luta_torcida', 'luta_faisca', 'luta_defesa', 'luta_poeira', 'luta_aura', 'luta_energia', 'luta_onda', 'luta_espuma']) if (exists(n + '.png')) this.load.image(n + '_img', A(n + '.png'));
      if (exists('luta_martelo.png')) this.load.image('luta_martelo', A('luta_martelo.png'));
      for (const n of ['sfx_soco', 'sfx_chute', 'sfx_defesa', 'sfx_whoosh', 'sfx_especial', 'sfx_ko', 'sfx_round']) if (exists(n + '.mp3')) this.load.audio(n, A(n + '.mp3'));
      CONFIG.noivos.forEach((n, i) => { if (n.foto) this.load.image('foto_' + i, window.PHOTO ? window.PHOTO(n.foto) : n.foto); });
      this.load.on('loaderror', (f) => console.warn('Não carregou:', f.key, f.url && String(f.url).slice(0, 80)));
    }
    create() {
      if (window.Bonecos) Bonecos.registrar(this); // bonecos por peças (visual: {...})
      // animações das noivas (time 0 = linha 0, time 1 = linha 1)
      for (const t of [0, 1]) {
        const b = t * 10;
        this.anims.create({ key: `b${t}_down`, frames: this.anims.generateFrameNumbers('noivas', { frames: [b + 4, b, b + 5, b] }), frameRate: 8, repeat: -1 });
        this.anims.create({ key: `b${t}_up`, frames: this.anims.generateFrameNumbers('noivas', { frames: [b + 6, b + 1, b + 7, b + 1] }), frameRate: 8, repeat: -1 });
        this.anims.create({ key: `b${t}_side`, frames: this.anims.generateFrameNumbers('noivas', { frames: [b + 8, b + 2, b + 9, b + 2] }), frameRate: 8, repeat: -1 });
      }
      this.anims.create({ key: 'mago_idle', frames: this.anims.generateFrameNumbers('personagens', { frames: [144, 140, 145, 140] }), frameRate: 3, repeat: -1 });
      // fotos dos noivos viram "pixel art" (48x48)
      CONFIG.noivos.forEach((n, i) => {
        const key = 'foto_' + i;
        if (!n.foto || !this.textures.exists(key)) return;
        const img = this.textures.get(key).getSourceImage();
        const s = Math.min(img.width, img.height);
        const c = document.createElement('canvas');
        c.width = c.height = 48;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2 * 0.6, s, s, 0, 0, 48, 48);
        this.textures.addCanvas('noivoimg_' + i, c);
        // na luta: a imagem inteira (qualquer proporção), sem o fundo liso
        this.textures.addCanvas('noivocorpo_' + i, semFundo(img));
      });
      // escuridão: quadrado preto com um buraco redondo no meio (raio base 32px)
      const D = 512, R0 = 32;
      const c = document.createElement('canvas');
      c.width = c.height = D;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, D, D);
      ctx.globalCompositeOperation = 'destination-out';
      const grad = ctx.createRadialGradient(D / 2, D / 2, R0 * 0.55, D / 2, D / 2, R0);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(0.6, 'rgba(0,0,0,0.75)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(D / 2, D / 2, R0, 0, Math.PI * 2); ctx.fill();
      this.textures.addCanvas('escuro', c);
      // o celular e o modo teste vão direto ao labirinto; na TV, primeiro se escolhe o modo
      this.scene.start(G.SOLO || window.TESTAR ? 'title' : 'modos');
    }
  }

  // ---------------------------------------------------------------- escolha do modo
  // Cada modo novo só acrescenta um item aqui (cena: a tela inicial do modo; pronto: false = "em breve").
  window.Modos = [
    { id: 'labirinto', nome: 'Labirinto', desc: 'Resgate os maridos\ne ache a saída', icone: 'tocha', cena: 'title', pronto: true },
    { id: 'duelo', nome: 'Duelo dos Maridos', desc: 'Monte seu time de maridos\ne lute contra o outro', icone: 'alianca', cena: 'duelo', pronto: false },
    { id: 'kite', nome: 'Corrida de Kite', desc: 'Contorne as boias\ne corte a linha da rival', icone: 'bussola', cena: 'kite', pronto: false },
  ];

  class Modes extends Phaser.Scene {
    constructor() { super('modos'); }
    create() {
      if (window.Torneio) Torneio.encerrar(); // voltar aos modos encerra o torneio
      this.cameras.main.setBackgroundColor('#1a1426');
      const g = this.add.graphics();
      for (let i = 0; i < 70; i++) {
        g.fillStyle(Phaser.Display.Color.GetColor(255, 200 + Math.random() * 55, 230), Math.random() * 0.6 + 0.2);
        g.fillRect(Math.random() * W, Math.random() * H, 2, 2);
      }
      txt(this, W / 2, 96, CONFIG.titulo.toUpperCase(), 30, '#ffd6e6', { pixel: true, stroke: '#702040', strokeThickness: 8, align: 'center' }).setOrigin(0.5);
      txt(this, W / 2, 150, 'Escolham o modo de jogo', 30, '#ffffff').setOrigin(0.5);

      const n = Modos.length, gap = 20, cw = Math.min(270, (W - 40) / n - gap), x0 = W / 2 - ((n - 1) * (cw + gap)) / 2;
      this.cards = Modos.map((m, i) => {
        const x = x0 + i * (cw + gap), y = 320;
        const c = this.add.container(x, y);
        const bg = this.add.rectangle(0, 0, cw, 280, 0x2a2140).setStrokeStyle(4, 0x5a4a80);
        c.add(bg);
        if (this.textures.exists(m.icone)) c.add(this.add.image(0, -70, m.icone).setScale(4));
        c.add(txt(this, 0, n > 5 ? 0 : 10, m.nome, n > 5 ? 11 : 14, m.pronto ? '#ffd6e6' : '#8a80a8', { pixel: true, align: 'center', lineSpacing: n > 5 ? 6 : 8, wordWrap: { width: cw - 16 } }).setOrigin(0.5, 0));
        c.add(txt(this, 0, n > 5 ? 62 : 70, m.pronto ? m.desc.replace(/\n/g, ' ') : 'em breve', n > 5 ? 18 : n > 4 ? 19 : 22, m.pronto ? '#d0c8e8' : '#8a80a8', { align: 'center', wordWrap: { width: cw - 20 } }).setOrigin(0.5, 0));
        if (!m.pronto) c.setAlpha(0.6);
        bg.setInteractive({ useHandCursor: true }).on('pointerdown', () => { this.idx = i; this.place(); this.choose(); });
        return { c, bg };
      });
      this.msg = txt(this, W / 2, 484, '', 26, '#fff27a').setOrigin(0.5);
      txt(this, W / 2, 524, 'Esquerda e direita: escolher   •   A ou Enter: entrar', 22, '#8a80a8').setOrigin(0.5);
      // atalho para a página dos maridos (editor/): só no jogo servido pela pasta, não no arquivo da festa
      this.temEditor = !window.ASSET_DATA && !G.SOLO;
      if (this.temEditor) {
        const b = txt(this, W - 16, 14, 'MARIDOS (M)', 11, '#ffd6e6', { pixel: true, backgroundColor: '#3a2c58', padding: { x: 10, y: 8 } }).setOrigin(1, 0);
        b.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.abrirMaridos())
          .on('pointerover', () => b.setBackgroundColor('#5a4a80')).on('pointerout', () => b.setBackgroundColor('#3a2c58'));
      }

      this.idx = Math.max(0, Modos.findIndex((m) => m.id === Modes.last));
      this.place();
      this.since = this.time.now + 300; // o aperto que trouxe até aqui não escolhe nada
      this.leaving = false;
      Music.play(this, 'musica_titulo');
    }
    place() {
      this.cards.forEach(({ c, bg }, i) => {
        const on = i === this.idx;
        bg.setStrokeStyle(4, on ? 0xff8fb8 : 0x5a4a80).setFillStyle(on ? 0x3a2c58 : 0x2a2140);
        c.setScale(on ? 1.06 : 1);
      });
      // recarregaram a página no meio de um torneio: ele está guardado e a montagem oferece continuar
      this.msg.setText(window.Torneio && Torneio.guardado() ? 'Há um torneio guardado: entrem em Torneio para continuar' : '');
    }
    abrirMaridos() { this.leaving = true; location.href = 'editor/'; }
    choose() {
      const m = Modos[this.idx];
      if (!m.pronto) { this.msg.setText(`${m.nome}: em breve!`); return; }
      this.leaving = true;
      Modes.last = m.id;
      this.scene.start('instrucoes', { modo: m.id, cena: m.cena }); // comandos e objetivos antes de cada modo
    }
    update(time) {
      if (this.leaving || time < this.since) return;
      if (Input.anyJustDown('select') || Input.keyTapped('KeyT')) { this.scene.start('controles', { volta: 'modos' }); return; }
      if (this.temEditor && Input.keyTapped('KeyM')) { this.abrirMaridos(); return; }
      for (const inp of Input.teams) {
        if (inp.menu('left', time) && this.idx > 0) { this.idx--; this.place(); }
        else if (inp.menu('right', time) && this.idx < Modos.length - 1) { this.idx++; this.place(); }
      }
      if (Input.anyJustDown('a') || Input.anyJustDown('start') || Input.keyTapped('Enter')) this.choose();
    }
  }
  Modes.last = 'labirinto';

  // ---------------------------------------------------------------- título
  class Title extends Phaser.Scene {
    constructor() { super('title'); }
    create() {
      this.cameras.main.setBackgroundColor('#1a1426');
      const g = this.add.graphics();
      for (let i = 0; i < 70; i++) {
        g.fillStyle(Phaser.Display.Color.GetColor(255, 200 + Math.random() * 55, 230), Math.random() * 0.6 + 0.2);
        g.fillRect(Math.random() * W, Math.random() * H, 2, 2);
      }
      // ferramentas e itens do jogo subindo devagar pelo fundo
      const itens = ['tocha', 'picareta', 'bussola', 'alianca', 'toalha', 'louca', 'geladeira', 'portao', 'toddynho',
        'shiva', 'buda', 'gato_preto', 'gato_laranja', 'gato_cinza'].filter((k) => this.textures.exists(k));
      for (let i = 0; i < 12; i++) {
        const h = this.add.image(Math.random() * W, H + 20 + Math.random() * 300, itens[i % itens.length] || 'coracao').setScale(2).setAlpha(0.5);
        this.tweens.add({ targets: h, y: -40, duration: 7000 + Math.random() * 6000, repeat: -1, delay: Math.random() * 5000 });
      }
      this.going = false; this.goTimer = null; // a cena é reaproveitada quando se volta ao título
      if (window.TESTAR) this.time.delayedCall(300, () => this.go()); // modo teste: começa sozinho
      if (G.SOLO) { this.createSolo(); return; }
      txt(this, W / 2, 110, CONFIG.titulo.toUpperCase(), 30, '#ffd6e6', { pixel: true, stroke: '#702040', strokeThickness: 8, align: 'center', wordWrap: { width: 900 } }).setOrigin(0.5);
      txt(this, W / 2, 166, 'Resgate os maridos, ache a saída!', 30, '#ffffff').setOrigin(0.5);
      txt(this, W / 2, 204, 'No jogo:  A fala e confirma   •   X frases de efeito   •   R um agito   •   Start pausa', 22, '#d0c8e8').setOrigin(0.5);

      this.brides = CONFIG.times.map((t, i) => {
        const x = i === 0 ? W * 0.27 : W * 0.73;
        const spr = this.add.sprite(x, 290, 'noivas', i * 10).setScale(6).play(`b${i}_down`);
        txt(this, x, 370, t.nome, 16, t.cor, { pixel: true, stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
        // no torneio, as esposas de cada time (fora dele, os times ainda vão ser formados)
        const esc = window.Torneio && Torneio.ativo && Torneio.times;
        const esposas = !esc ? [] : CONFIG.noivos.filter((n, k) => n.esposa && Maze.groomInTeam({ time: esc[k] }, i)).map((n) => n.esposa);
        txt(this, x, 400, esposas.join('  •  '), 32, '#ffffff', { align: 'center', wordWrap: { width: W / 2 - 30 }, stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
        this['padTxt' + i] = txt(this, x, 422, '', 24, '#d0c8e8', { align: 'center' }).setOrigin(0.5, 0);
        return spr;
      });
      this.add.image(W / 2, 290, 'alianca').setScale(5);
      this.startTxt = txt(this, W / 2, 492, '', 30, '#fff27a').setOrigin(0.5);
      this.tweens.add({ targets: this.startTxt, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 });
      this.testBtn = txt(this, W - 16, 16, 'Testar controles', 22, '#1a1426', { backgroundColor: '#ffd6e6', padding: { x: 10, y: 5 } }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
      const noTorneio = window.Torneio && Torneio.ativo; // no torneio, os lados não trocam (Input.swap)
      txt(this, W / 2, 524, noTorneio ? 'Lados fixos no torneio   •   B: placar do torneio   •   T: testar controles   •   Enter: começar'
        : 'Y: trocar os lados   •   B: outros modos   •   T: testar controles   •   Enter: começar', 22, '#8a80a8').setOrigin(0.5);

      this.ready = [false, false];
      this.input.on('pointerdown', (ptr, objs) => {
        if (objs.includes(this.testBtn)) this.scene.start('controles', { volta: 'title' });
        else this.go();
      });
      this.since = this.time.now + 400;
      Music.play(this, 'musica_titulo');
    }
    updateTeams(time) {
      if (time < this.since) return;
      if (Input.anyJustDown('select') || Input.keyTapped('KeyT')) { this.scene.start('controles', { volta: 'title' }); return; }
      if (Input.anyJustDown('b') || Input.keyTapped('Escape')) { this.scene.start(window.Torneio ? Torneio.volta() : 'modos'); return; } // volta à escolha do modo (no torneio, ao placar)
      if ((Input.anyJustDown('y') || Input.keyTapped('Tab')) && Input.swap()) this.ready = [false, false];
      if (Input.keyTapped('Enter') || Input.anyJustDown('start')) { this.go(); return; }
      const pads = [0, 1].map((i) => Input.padFor(i));
      for (const i of [0, 1]) {
        if (Input.teams[i].justDown('a') && !this.ready[i]) {
          this.ready[i] = true;
          Input.rumble(i, 250, 0.7);
          this.tweens.add({ targets: this.brides[i], y: 270, duration: 120, yoyo: true });
        }
        const t = this['padTxt' + i];
        if (this.ready[i]) t.setText('✔ Pronto!').setColor('#9ee6a0');
        else if (pads[i]) t.setText('Controle conectado\naperte A quando estiver pronto').setColor('#d0c8e8');
        else t.setText(i === 0 ? 'Sem controle\n(teclado: W A S D + F)' : 'Sem controle\n(teclado: setas + K)').setColor('#8a80a8');
      }
      const need = [0, 1].filter((i) => pads[i]);
      const allReady = need.length ? need.every((i) => this.ready[i]) : this.ready.some(Boolean);
      this.startTxt.setText(need.length > 1 ? 'Cada time aperta A no seu controle' : 'Aperte A para começar');
      if (allReady && !this.goTimer) this.goTimer = this.time.delayedCall(700, () => this.go());
    }
    createSolo() {
      txt(this, W / 2, 92, CONFIG.titulo.toUpperCase(), 24, '#ffd6e6', { pixel: true, stroke: '#702040', strokeThickness: 7, align: 'center', wordWrap: { width: W - 40 }, lineSpacing: 10 }).setOrigin(0.5);
      txt(this, W / 2, 168, 'Encontre os maridos e escapem do templo!', 28, '#ffffff', { align: 'center', wordWrap: { width: W - 40 } }).setOrigin(0.5);
      this.add.sprite(W / 2 - 50, 262, 'noivas', 0).setScale(6).play('b0_down');
      this.add.image(W / 2 + 60, 270, 'alianca').setScale(4.5);
      const help = [['Direcional', 'anda'], ['A', 'fala e confirma'], ['B', 'volta'], ['Balão', 'frases de efeito'], ['A + B', 'um agito']];
      help.forEach(([k, v], i) => {
        txt(this, W / 2 - 20, 334 + i * 30, k, 12, '#ffd6e6', { pixel: true }).setOrigin(1, 0);
        txt(this, W / 2, 324 + i * 30, v, 28, '#d0c8e8');
      });
      this.startTxt = txt(this, W / 2, 500, 'Toque em A para começar', 32, '#fff27a').setOrigin(0.5);
      this.tweens.add({ targets: this.startTxt, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 });
      this.input.on('pointerdown', () => this.go());
      this.ready = this.time.now + 400;
      Music.play(this, 'musica_titulo');
    }
    update(time) {
      if (G.SOLO) { if (time > this.ready && (Input.anyJustDown('a') || Input.anyJustDown('start'))) this.go(); return; }
      this.updateTeams(time);
    }
    go() {
      if (this.going) return;
      this.going = true;
      this.goTimer = null;
      // na TV, antes da partida formam-se os times (o celular e o teste pulam); no torneio, já estão formados
      if (window.Torneio && Torneio.ativo && Torneio.times) { startMatch(this, Torneio.times.slice()); return; }
      if (!G.SOLO && !window.TESTAR) { this.scene.start('times', {}); return; } // {}: sem os dados, o Phaser repetiria os do último torneio
      startMatch(this);
    }
  }

  // começa a partida a partir da cena atual (título ou escalação)
  function startMatch(scene, escalacao) {
    newMatch(escalacao);
    Match.startAt = scene.time.now + 3500;
    Music.play(scene, 'musica_labirinto');
    for (const t of G.SOLO ? [0] : [0, 1]) {
      scene.scene.launch('world' + t, { team: t });
      scene.scene.launch('ui' + t, { team: t });
    }
    scene.scene.stop();
  }

  // ---------------------------------------------------------------- fim
  class End extends Phaser.Scene {
    constructor() { super('end'); }
    create() {
      // a campeã do torneio vem direto para os créditos (End.creditosDe = time), sem placar do Labirinto.
      // Vale uma vez só: não vai por data, porque o Phaser guarda o data de um start para os launch
      // seguintes sem data (o da vitória do Labirinto)
      this.campea = End.creditosDe != null ? End.creditosDe : null;
      End.creditosDe = null;
      if (this.campea != null) { this.criarCreditosTorneio(); return; }
      const win = Match.winner;
      this.vencedora = win;
      const team = CONFIG.times[win];
      this.add.rectangle(W / 2, H / 2, W, H, 0x100818, 0.96);
      for (let i = 0; i < 40; i++) {
        const h = this.add.image(Math.random() * W, -20 - Math.random() * 400, 'coracao').setScale(2 + Math.random() * 2);
        this.tweens.add({ targets: h, y: H + 40, angle: 360, duration: 3000 + Math.random() * 3000, repeat: -1 });
      }
      if (G.SOLO) { this.createSolo(); return; }
      txt(this, W / 2, 80, team.nome.toUpperCase() + ' VENCEU!', 34, team.cor, { pixel: true, stroke: '#000', strokeThickness: 8 }).setOrigin(0.5);
      this.add.sprite(W / 2, 175, 'noivas', win * 10).setScale(6).play(`b${win}_down`);
      [0, 1].forEach((t) => {
        const st = Match.teams[t];
        const x = t === 0 ? W * 0.25 : W * 0.75;
        txt(this, x, 270, CONFIG.times[t].nome, 16, CONFIG.times[t].cor, { pixel: true }).setOrigin(0.5);
        const time = st.finishedAt ? G.fmtTime(st.finishedAt - Match.startAt) : 'ainda no labirinto';
        const names = st.captured.map((i) => CONFIG.noivos[i].nome).join(', ') || 'nenhum';
        const prizes = st.prizes.length ? '\nPrêmios: ' + st.prizes.join(' / ') : '';
        txt(this, x, 300, 'Tempo: ' + time + '\nMaridos resgatados: ' + st.captured.length + '\n' + names + prizes, 28, '#ffffff', { align: 'center', wordWrap: { width: 420 } }).setOrigin(0.5, 0);
      });
      // no torneio, nada de créditos nem da música deles (são surpresa do fim da festa): A vai ao placar
      const torneio = window.Torneio && Torneio.ativo;
      const t = txt(this, W / 2, 500, torneio ? 'Aperte A para ver o placar do torneio' : 'Aperte A para ver os créditos', 30, '#fff27a').setOrigin(0.5);
      this.tweens.add({ targets: t, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 });
      this.ready = this.time.now + 2500;
      this.rolling = false; this.done = false;
      if (torneio) { Music.silence(); Music.play(this, 'musica_titulo'); return; }
      this.startCreditsMusic();
      this.time.delayedCall(8000, () => this.rollCredits());
    }
    createSolo() {
      const st = Match.teams[0];
      txt(this, W / 2, 70, 'VOCÊ ESCAPOU\nDO TEMPLO!', 26, '#ff8fb8', { pixel: true, stroke: '#000', strokeThickness: 8, align: 'center', lineSpacing: 12 }).setOrigin(0.5);
      this.add.sprite(W / 2, 175, 'noivas', 0).setScale(6).play('b0_down');
      const names = st.captured.map((i) => CONFIG.noivos[i].nome).join(', ') || 'nenhum';
      const prizes = st.prizes.length ? '\nPrêmios: ' + st.prizes.join(' / ') : '';
      const placar = txt(this, W / 2, 235, 'Tempo: ' + G.fmtTime(st.finishedAt - Match.startAt) + '\nMaridos resgatados: ' + st.captured.length + '\n' + names + prizes, 30, '#ffffff', { align: 'center', wordWrap: { width: W - 40 } }).setOrigin(0.5, 0);
      for (let s = 28; s >= 18 && placar.height > 235; s -= 2) placar.setFontSize(s); // 6 maridos e prêmios cabem
      const t = txt(this, W / 2, 495, 'Toque em A para ver os créditos', 30, '#fff27a').setOrigin(0.5);
      this.tweens.add({ targets: t, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 });
      this.ready = this.time.now + 2500;
      this.rolling = false; this.done = false;
      this.startCreditsMusic();
      this.time.delayedCall(8000, () => this.rollCredits());
    }
    criarCreditosTorneio() {
      this.vencedora = this.campea;
      this.cameras.main.setBackgroundColor('#100818');
      this.ready = this.time.now + 1200;
      this.rolling = false; this.done = false;
      this.startCreditsMusic();
      this.rollCredits();
    }
    // a música dos créditos começa assim que o primeiro time vence e segue sem reiniciar
    startCreditsMusic() {
      Music.silence();
      if (!Songs.play('creditos', this, true)) Music.play(this, 'musica_titulo');
    }
    // CRÉDITOS: depois do placar, rolam os créditos
    rollCredits() {
      if (this.rolling) return;
      this.rolling = true;
      const cx = W / 2, wrap = { width: W - 60 };
      const cover = this.add.rectangle(cx, H / 2, W, H, 0x05020a, 1).setDepth(19).setAlpha(0);
      this.tweens.add({ targets: cover, alpha: 1, duration: 800 });
      const layer = this.add.container(0, 0).setDepth(20);
      let y = H + 30;
      const put = (o, gap) => { o.setY(y); layer.add(o); y += gap; return o; };
      const label = (s) => put(txt(this, cx, 0, s, 24, '#a8a0c8', { align: 'center' }).setOrigin(0.5, 0), 34);
      const big = (s, color, size, gap) => put(txt(this, cx, 0, s, size || 18, color || '#ffffff', { pixel: true, align: 'center', wordWrap: wrap, lineSpacing: 8 }).setOrigin(0.5, 0), gap || 44);
      const line = (s, gap) => put(txt(this, cx, 0, s, 30, '#ffffff', { align: 'center', wordWrap: wrap }).setOrigin(0.5, 0), gap || 40);
      big(CONFIG.titulo.toUpperCase(), '#ffd6e6', G.SOLO ? 18 : 24, 110);
      if (!G.SOLO && this.vencedora != null) { label(this.campea != null ? 'CAMPEÃS DO TORNEIO' : 'VENCEDORAS'); big(CONFIG.times[this.vencedora].nome, CONFIG.times[this.vencedora].cor, 20, 90); }
      label('ESTRELANDO');
      (G.SOLO ? [0] : [0, 1]).forEach((t) => {
        put(this.add.sprite(cx, 0, 'noivas', t * 10).setScale(4).setOrigin(0.5, 0).play(`b${t}_down`), 72);
        big(G.SOLO ? (CONFIG.nomeDaNoiva || 'A esposa') : 'As esposas do ' + CONFIG.times[t].nome, CONFIG.times[t].cor, 14, 60);
      });
      y += 20;
      label('E OS MARIDOS');
      CONFIG.noivos.forEach((n, i) => {
        const look = G.groomLook(this, i);
        put(this.add.image(cx, 0, look.portrait).setScale(look.scale * 0.8).setOrigin(0.5, 0), 108);
        big(n.nome, '#ffffff', 16, 30);
        line('como ele mesmo', 64);
      });
      if (CONFIG.magos && CONFIG.magos.length) {
        label('PARTICIPAÇÃO ESPECIAL');
        CONFIG.magos.forEach((m) => line(m.nome, 38));
        y += 30;
      }
      for (const l of (CONFIG.creditos && CONFIG.creditos.linhas) || []) {
        if (Array.isArray(l)) { label(l[0]); line(l[1], 60); } else line(l, 50);
      }
      y += 30;
      if (CONFIG.creditos && CONFIG.creditos.final) { big(CONFIG.creditos.final, '#ff8fb8', 16, 90); }
      const fim = big('FIM', '#fff27a', 34, 0);
      const dist = fim.y - (H / 2 - 30);
      this.creditTween = this.tweens.add({
        targets: layer, y: -dist, duration: (dist / 42) * 1000, delay: 600,
        onComplete: () => this.creditsDone(),
      });
    }

    creditsDone() {
      if (this.done) return;
      this.done = true;
      if (this.creditTween) this.creditTween.complete();
      const t = txt(this, W / 2, H - 50, G.SOLO ? 'Toque em A para jogar de novo' : 'Aperte A para jogar de novo', 30, '#fff27a').setOrigin(0.5).setDepth(30);
      this.tweens.add({ targets: t, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 });
      this.ready = this.time.now + 1200;
    }

    update(time) {
      if (time < this.ready) return;
      // só o time vencedor pula o placar e os créditos (o outro pode ainda estar apertando botões)
      const venc = Input.teams[this.vencedora || 0];
      if (!venc.justDown('a') && !venc.justDown('start')) return;
      if (this.campea != null) { if (!this.done) this.creditsDone(); else backToTitle(this, 'modos'); return; } // créditos do torneio
      if (window.Torneio && Torneio.ativo) { Torneio.vitoria('labirinto', Match.winner); backToTitle(this, 'torneio-placar'); return; } // no torneio, sem créditos
      if (!this.rolling) this.rollCredits();
      else if (!this.done) this.creditsDone();
      else backToTitle(this);
    }
  }

  // ---------------------------------------------------------------- pausa
  // Start (+) no controle, Esc no teclado ou o botão Início do celular. Congela os dois times
  // (relógio, ajudas, lutas e sons) e deixa escolher entre continuar e voltar ao início.
  const PARTIDA = ['world0', 'world1', 'ui0', 'ui1'];
  function podePausar(scene) {
    const m = scene.scene.manager;
    return !!window.Match && Match.winner == null && !(window.Disco && Disco.on) &&
      !m.isActive('pausa') && PARTIDA.some((k) => m.isActive(k));
  }
  function pause(scene) {
    if (!podePausar(scene)) return false;
    // quem pausou: o time cujo Start acabou de apertar (Esc do teclado e o botão do celular: ninguém em
    // particular, e aí os dois decidem). Vai por Pause.quem, não por data: o Phaser guarda o data de um
    // launch para os seguintes sem data
    const st = G.SOLO ? [] : [0, 1].filter((t) => Input.teams[t].justDown('start'));
    Pause.quem = st.length === 1 && !Input.keyTapped('Escape') ? st[0] : null;
    scene.scene.launch('pausa');
    scene.scene.bringToTop('pausa');
    return true;
  }

  class Pause extends Phaser.Scene {
    constructor() { super('pausa'); }
    create() {
      this.t0 = this.game.loop.time;
      // só o time que pausou escolhe (o outro, ainda apertando botões do jogo, fechava a pausa ou saía
      // sem querer). Para ninguém ficar trancado: Esc sempre vale, e se o controle de quem pausou sumir,
      // os dois voltam a decidir
      this.quem = Pause.quem; Pause.quem = null;
      this.comPad = this.quem != null && !!Input.padFor(this.quem);
      this.paused = PARTIDA.filter((k) => this.scene.isActive(k));
      for (const k of this.paused) this.scene.pause(k);
      this.sound.pauseAll();
      Input.releaseAll();
      this.add.rectangle(W / 2, H / 2, W, H, 0x0a0612, 0.82);
      const cx = W / 2, top = H / 2 - 120;
      txt(this, cx, top, 'PAUSA', G.SOLO ? 26 : 34, '#ffd6e6', { pixel: true, stroke: '#702040', strokeThickness: 8 }).setOrigin(0.5);
      this.items = ['Continuar', 'Voltar ao início'].map((s, i) =>
        ({ text: txt(this, cx - 110, top + 80 + i * 56, s, 36, '#ffffff') }));
      this.cursor = txt(this, 0, 0, '▶', 30, '#ff8fb8');
      txt(this, cx, top + 230, G.SOLO ? 'A: escolher   •   B: continuar' : 'A: escolher   •   B ou Start: continuar', 24, '#a8a0c8', { align: 'center' }).setOrigin(0.5);
      if (this.quem != null) txt(this, cx, top + 268, `Pausado pelo ${CONFIG.times[this.quem].nome}: só ele escolhe (Esc também vale)`, 22, CONFIG.times[this.quem].cor, { align: 'center' }).setOrigin(0.5);
      this.idx = 0;
      this.place();
      this.since = this.time.now + 250; // o mesmo aperto que pausou não pode escolher nada
      this.leaving = false;
    }
    place() {
      const it = this.items[this.idx].text;
      this.cursor.setPosition(it.x - 34, it.y + it.height / 2 - 16);
      this.items.forEach((x, i) => x.text.setColor(i === this.idx ? '#fff27a' : '#ffffff'));
    }
    update(time) {
      if (this.leaving || time < this.since) return;
      if (this.quem != null && this.comPad && !Input.padFor(this.quem)) this.quem = null; // o controle de quem pausou sumiu
      const times = this.quem == null ? Input.teams : [Input.teams[this.quem]];
      if (Input.keyTapped('Escape') || times.some((i) => i.justDown('start') || i.justDown('b'))) { this.resumeGame(); return; }
      for (const inp of times) {
        if (inp.menu('up', time) && this.idx > 0) { this.idx--; this.place(); }
        else if (inp.menu('down', time) && this.idx < this.items.length - 1) { this.idx++; this.place(); }
        if (inp.justDown('a')) { if (this.idx === 0) this.resumeGame(); else this.quit(); return; }
      }
    }
    resumeGame() {
      this.leaving = true;
      // o relógio da partida e as ajudas por tempo não contam o tempo de pausa
      if (window.Match && Match.startAt != null) Match.startAt += this.game.loop.time - this.t0;
      for (const k of this.paused) if (this.scene.isPaused(k)) this.scene.resume(k);
      this.sound.resumeAll();
      this.scene.stop();
    }
    quit() {
      this.leaving = true;
      this.sound.stopAll();
      Music.silence(); // destrói a música (só parar deixava um som sobrando a cada saída)
      backToTitle(this); // volta à tela de escolha dos lados
    }
  }

  function backToTitle(scene, destino) {
    if (window.Disco && Disco.on) Disco.stop(scene);
    if (scene.scene.isActive('disco')) scene.scene.stop('disco');
    if (window.Songs) Songs.stopAll();
    for (const k of ['world0', 'world1', 'ui0', 'ui1']) if (scene.scene.isActive(k) || scene.scene.isPaused(k)) scene.scene.stop(k);
    Music.key = null;
    if (scene.scene.key !== 'end') scene.scene.stop('end');
    if (scene.scene.key !== 'pausa' && scene.scene.isActive('pausa')) scene.scene.stop('pausa'); // a tela final não pode sobrar por cima
    scene.scene.start(destino || 'title');
  }

  window.Scenes = { Boot, Modes, Title, End, Pause, backToTitle, pause, startMatch };
})();
