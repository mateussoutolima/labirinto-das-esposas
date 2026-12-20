// Torneio: escolhem-se vários jogos (e quantas vezes cada um), jogam-se em sequência e cada vitória
// vale 1 ponto. Ganha o time que vencer mais partidas; se empatar, dá para jogar um desempate.
// Os modos só precisam chamar Torneio.vitoria(modo, time) quando alguém vence e, se Torneio.ativo,
// oferecer "Ver o placar do torneio", que vai à cena 'torneio-placar'. Voltar aos modos encerra o torneio.
(function () {
  const { W, H, txt } = G;
  const NOME = (t) => CONFIG.times[t].nome;
  const COR = (t) => CONFIG.times[t].cor;

  const Torneio = {
    ativo: false,
    jogos: [], // ids dos modos, na ordem em que serão jogados
    atual: 0, // índice do jogo em andamento (ou do próximo, depois de uma vitória)
    resultados: [], // time vencedor de cada jogo já jogado
    escolha: null, // quantas vezes cada modo, lembrada entre torneios
    comecar(jogos) {
      this.ativo = true; this.jogos = jogos.slice(); this.atual = 0; this.resultados = [];
    },
    encerrar() { this.ativo = false; },
    // para onde vão o B/Esc e o "Voltar aos modos" de cada modo: no torneio, ao placar (um aperto
    // sem querer não acaba com o torneio; sair de verdade é no placar); fora dele, aos modos
    volta() { return this.ativo ? 'torneio-placar' : 'modos'; },
    rotulo() { return this.ativo ? 'Voltar ao placar do torneio' : 'Voltar aos modos'; },
    // um modo avisa quem venceu a partida em andamento (vale uma vez só por jogo)
    vitoria(modo, t) {
      if (!this.ativo || this.resultados.length > this.atual || this.jogos[this.atual] !== modo) return;
      this.resultados.push(t);
    },
    pontos() { return [0, 1].map((t) => this.resultados.filter((r) => r === t).length); },
    acabou() { return this.resultados.length >= this.jogos.length; },
    modo(id) { return (window.Modos || []).find((m) => m.id === id) || { id, nome: id }; },
    // vai para o próximo jogo, pela tela de comandos e objetivos dele
    proximo(scene) {
      this.atual = this.resultados.length;
      const m = this.modo(this.jogos[this.atual]);
      scene.scene.start('instrucoes', { modo: m.id, cena: m.cena });
    },
  };

  const fundo = (scene, cor) => {
    scene.cameras.main.setBackgroundColor(cor || '#1a1426');
    const g = scene.add.graphics();
    for (let i = 0; i < 70; i++) { g.fillStyle(0xffffff, Math.random() * 0.5 + 0.2); g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
  };

  // ---------------------------------------------------------------- montar o torneio
  class Montar extends Phaser.Scene {
    constructor() { super('torneio'); }
    create() {
      fundo(this);
      Torneio.encerrar();
      this.modos = (window.Modos || []).filter((m) => m.pronto && m.id !== 'torneio');
      if (!Torneio.escolha) Torneio.escolha = Object.fromEntries(this.modos.map((m) => [m.id, 1]));
      this.qtd = this.modos.map((m) => Torneio.escolha[m.id] ?? 1);
      this.idx = 0;
      txt(this, W / 2, 50, 'TORNEIO', 30, '#ffd6e6', { pixel: true, stroke: '#702040', strokeThickness: 8 }).setOrigin(0.5);
      txt(this, W / 2, 100, 'Quantas partidas de cada jogo? Quem vencer mais partidas leva o torneio.', 26, '#ffffff').setOrigin(0.5);
      this.linhas = this.modos.map((m, i) => {
        const y = 160 + i * 64;
        const bg = this.add.rectangle(W / 2, y, 620, 54, 0x2a2140).setStrokeStyle(3, 0x5a4a80);
        if (this.textures.exists(m.icone)) this.add.image(W / 2 - 270, y, m.icone).setScale(2.2);
        txt(this, W / 2 - 230, y, m.nome, 14, '#ffd6e6', { pixel: true }).setOrigin(0, 0.5);
        const n = txt(this, W / 2 + 230, y, '', 30, '#ffffff').setOrigin(0.5);
        return { bg, n };
      });
      this.total = txt(this, W / 2, 160 + this.modos.length * 64 + 6, '', 26, '#fff27a').setOrigin(0.5);
      this.msg = txt(this, W / 2, 486, '', 24, '#ffb04a').setOrigin(0.5);
      txt(this, W / 2, 524, 'Cima/baixo: jogo  •  Esq./dir.: quantas vezes  •  Enter ou Start: começar  •  B: voltar', 21, '#8a80a8').setOrigin(0.5);
      this.since = this.time.now + 300;
      this.leaving = false;
      this.marcar();
    }
    marcar() {
      this.linhas.forEach(({ bg, n }, i) => {
        const on = i === this.idx;
        bg.setStrokeStyle(3, on ? 0xff8fb8 : 0x5a4a80).setFillStyle(on ? 0x3a2c58 : 0x2a2140);
        n.setText(on ? `◀ ${this.qtd[i]} ▶` : String(this.qtd[i])).setColor(this.qtd[i] ? '#ffffff' : '#6a6088');
      });
      const tot = this.qtd.reduce((a, b) => a + b, 0);
      this.total.setText(`${tot} ${tot === 1 ? 'partida' : 'partidas'}`);
    }
    // a ordem intercala os jogos: um de cada, depois a segunda rodada de quem tem mais
    sequencia() {
      const seq = [];
      for (let r = 0; r < 5; r++) this.modos.forEach((m, i) => { if (this.qtd[i] > r) seq.push(m.id); });
      return seq;
    }
    update(time) {
      if (this.leaving || time < this.since) return;
      if (Input.anyJustDown('b') || Input.keyTapped('Escape')) { this.leaving = true; this.scene.start('modos'); return; }
      for (const inp of Input.teams) {
        if (inp.menu('up', time) && this.idx > 0) { this.idx--; this.marcar(); }
        else if (inp.menu('down', time) && this.idx < this.modos.length - 1) { this.idx++; this.marcar(); }
        else if (inp.menu('left', time) && this.qtd[this.idx] > 0) { this.qtd[this.idx]--; this.marcar(); }
        else if (inp.menu('right', time) && this.qtd[this.idx] < 5) { this.qtd[this.idx]++; this.marcar(); }
      }
      if (Input.anyJustDown('start') || Input.keyTapped('Enter') || Input.anyJustDown('a')) {
        const seq = this.sequencia();
        if (seq.length < 2) { this.msg.setText('Escolham pelo menos 2 partidas!'); return; }
        this.modos.forEach((m, i) => { Torneio.escolha[m.id] = this.qtd[i]; });
        this.leaving = true;
        Torneio.comecar(seq);
        this.scene.start('torneio-placar');
      }
    }
  }

  // ---------------------------------------------------------------- placar entre as partidas
  class Placar extends Phaser.Scene {
    constructor() { super('torneio-placar'); }
    create() {
      fundo(this);
      this.leaving = false;
      this.menu = null;
      const pts = Torneio.pontos(), fim = Torneio.acabou();
      const lider = pts[0] === pts[1] ? null : pts[0] > pts[1] ? 0 : 1;
      txt(this, W / 2, 36, fim ? 'FIM DO TORNEIO' : 'TORNEIO', 26, '#ffd6e6', { pixel: true, stroke: '#702040', strokeThickness: 8 }).setOrigin(0.5);
      // o placar grande
      [0, 1].forEach((t) => {
        const x = t === 0 ? W * 0.27 : W * 0.73;
        this.add.sprite(x, 120, 'noivas', t * 10).setScale(4).play(`b${t}_down`);
        txt(this, x, 172, NOME(t), 16, COR(t), { pixel: true, stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
        const n = txt(this, x, 200, String(pts[t]), 30, t === lider ? '#fff27a' : '#ffffff', { pixel: true, stroke: '#202030', strokeThickness: 8 }).setOrigin(0.5, 0);
        if (Torneio.resultados.length && Torneio.resultados[Torneio.resultados.length - 1] === t && !fim) {
          n.setScale(1.8); this.tweens.add({ targets: n, scale: 1, duration: 500, ease: 'Back.easeOut' }); // o ponto que acabou de entrar
        }
      });
      txt(this, W / 2, 214, 'x', 30, '#8a80a8', { pixel: true }).setOrigin(0.5, 0);
      // a lista das partidas
      // até 5 partidas numa coluna; mais que isso, em 2 ou 3 colunas, para não invadir o "CAMPEÃ!"/"EMPATE!"
      const n = Torneio.jogos.length, cols = n <= 5 ? 1 : n <= 10 ? 2 : 3, linhas = Math.ceil(n / cols);
      const alt = Math.min(34, 168 / linhas), fs = alt >= 30 ? 24 : alt >= 24 ? 21 : 18;
      const larg = cols === 1 ? 500 : cols === 2 ? 420 : 290, gap = cols === 1 ? 0 : 30;
      const x0 = W / 2 - (cols * larg + (cols - 1) * gap) / 2;
      Torneio.jogos.forEach((id, i) => {
        const c = Math.floor(i / linhas), x = x0 + c * (larg + gap);
        const y = 270 + (i % linhas) * alt, r = Torneio.resultados[i];
        const atual = i === Torneio.resultados.length;
        txt(this, x, y, `${i + 1}. ${Torneio.modo(id).nome}`, fs, atual ? '#fff27a' : r != null ? '#ffffff' : '#8a80a8');
        txt(this, x + larg, y, r != null ? `✔ ${NOME(r)}` : atual ? '◀' + (cols === 1 ? ' próxima' : '') : '', fs, r != null ? COR(r) : '#fff27a').setOrigin(1, 0);
      });
      if (!fim) {
        const prox = Torneio.modo(Torneio.jogos[Torneio.resultados.length]).nome;
        this.rodape = txt(this, W / 2, 506, `A: jogar ${prox}   •   B: sair do torneio`, 26, '#fff27a').setOrigin(0.5);
      } else if (lider != null) {
        this.campeao(lider);
        this.rodape = txt(this, W / 2, 506, 'A: voltar aos modos', 26, '#fff27a').setOrigin(0.5);
      } else {
        txt(this, W / 2, 470, 'EMPATE!', 20, '#fff27a', { pixel: true, stroke: '#202030', strokeThickness: 6 }).setOrigin(0.5);
        this.rodape = txt(this, W / 2, 506, 'A: jogo de desempate (sorteado)   •   B: terminar empatado', 26, '#fff27a').setOrigin(0.5);
      }
      this.tweens.add({ targets: this.rodape, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
      this.fim = fim; this.lider = lider;
      this.rodapeTexto = this.rodape.text; this.sairAte = 0;
      this.since = this.time.now + 900; // o aperto que fechou a partida não pula o placar
      Music.play(this, 'musica_titulo');
    }
    campeao(t) {
      const b = txt(this, W / 2, 452, `${NOME(t).toUpperCase()} É CAMPEÃ!`, 22, COR(t), { pixel: true, stroke: '#202030', strokeThickness: 8 }).setOrigin(0.5).setScale(0);
      this.tweens.add({ targets: b, scale: 1, duration: 600, ease: 'Back.easeOut', delay: 300 });
      if (this.cache.audio.exists('jingle_encontro') && G.somLivre(this)) this.sound.play('jingle_encontro', { volume: 0.7 });
      Input.buzz(t, 'captura');
      const cor = Phaser.Display.Color.HexStringToColor(COR(t)).color;
      for (let i = 0; i < 60; i++) {
        const r = this.add.rectangle(Phaser.Math.Between(0, W), -20, 8, 14, Phaser.Math.RND.pick([cor, 0xfff27a, 0xffffff, 0x9ee6a0]));
        this.tweens.add({ targets: r, y: H + 20, angle: Phaser.Math.Between(-360, 360), duration: Phaser.Math.Between(2000, 3600), delay: Phaser.Math.Between(0, 2500), repeat: 2 });
      }
    }
    update(time) {
      if (this.leaving || time < this.since) return;
      const a = Input.anyJustDown('a') || Input.anyJustDown('start') || Input.keyTapped('Enter');
      const b = Input.anyJustDown('b') || Input.keyTapped('Escape');
      if (!this.fim) {
        // sair no meio do torneio pede confirmação: B é o "voltar" de todas as telas e todas levam a este
        // placar, então dois B sem querer acabavam com o torneio
        if (this.sairAte && time > this.sairAte) { this.sairAte = 0; this.rodape.setText(this.rodapeTexto); }
        if (a) { this.leaving = true; this.sound.stopAll(); Music.key = null; Torneio.proximo(this); }
        else if (b && this.sairAte) { this.leaving = true; Torneio.encerrar(); this.scene.start('modos'); }
        else if (b) { this.sairAte = time + 3000; this.rodape.setText('Aperte B de novo para SAIR do torneio   •   A: continuar'); }
      } else if (this.lider == null && a) { // desempate: mais uma partida, de um dos jogos do torneio
        this.leaving = true;
        this.sound.stopAll(); Music.key = null;
        Torneio.jogos.push(Phaser.Math.RND.pick([...new Set(Torneio.jogos)]));
        Torneio.proximo(this);
      } else if (a || b) { this.leaving = true; Torneio.encerrar(); this.sound.stopAll(); this.scene.start('modos'); }
    }
  }

  if (window.Modos && !Modos.find((x) => x.id === 'torneio')) {
    Modos.push({ id: 'torneio', nome: 'Torneio', desc: 'Vários jogos;\nquem vencer mais leva', icone: 'coracao', cena: 'torneio', pronto: true });
  }
  window.Torneio = Torneio;
  window.TorneioScenes = [Montar, Placar];
})();
