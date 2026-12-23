// Torneio: escolhem-se vários jogos (e quantas vezes cada um), jogam-se em sequência e cada vitória
// vale 1 ponto. Ganha o time que vencer mais partidas; se empatar, dá para jogar um desempate.
// Os modos só precisam chamar Torneio.vitoria(modo, time) quando alguém vence e, se Torneio.ativo,
// oferecer "Ver o placar do torneio", que vai à cena 'torneio-placar'. Voltar aos modos encerra o torneio.
// O torneio em andamento fica guardado no sessionStorage: recarregar a página (F5, aba que travou) não
// perde o placar, e a montagem oferece continuar.
(function () {
  const { W, H, txt } = G;
  const NOME = (t) => CONFIG.times[t].nome;
  const COR = (t) => CONFIG.times[t].cor;

  // sessionStorage vive enquanto a aba existir e sobrevive ao recarregar. Sem armazenamento (navegador
  // que bloqueia, file:// em alguns casos), tudo segue funcionando só na memória.
  const GUARDA = 'noivas-torneio';
  const guardar = (o) => { try { if (o) sessionStorage.setItem(GUARDA, JSON.stringify(o)); else sessionStorage.removeItem(GUARDA); } catch (e) { /* sem armazenamento */ } };
  const lerGuardado = () => {
    try {
      const o = JSON.parse(sessionStorage.getItem(GUARDA) || 'null');
      // só um torneio que faz sentido com esta versão do jogo: modos que existem e resultados 0 ou 1
      const ids = (window.Modos || []).filter((m) => m.pronto && m.id !== 'torneio').map((m) => m.id);
      if (o && Array.isArray(o.jogos) && Array.isArray(o.resultados) && o.jogos.length && o.jogos.every((j) => ids.includes(j))
        && o.resultados.length <= o.jogos.length && o.resultados.every((r) => r === 0 || r === 1)) return o;
    } catch (e) { /* guardado estragado ou sem armazenamento */ }
    return null;
  };
  // desempate curto e anunciado antes de começar (o Labirinto leva ~20 min): uma partida de Ringue, que
  // dura uns 3 min e tem os mesmos números para todos os lutadores
  const DESEMPATE = ['ringue', 'duelo', 'kite'];

  const Torneio = {
    ativo: false,
    jogos: [], // ids dos modos, na ordem em que serão jogados
    times: null, // a divisão dos maridos (ver comecar); null = cada modo deixa escolher qualquer um
    atual: 0, // índice do jogo em andamento (ou do próximo, depois de uma vitória)
    resultados: [], // time vencedor de cada jogo já jogado
    escolha: null, // quantas vezes cada modo, lembrada entre torneios
    vistos: [], // modos cujas instruções já apareceram neste torneio (da próxima vez, vai direto)
    // times: onde está cada marido até o fim do torneio (1, 2, null = os dois, 0 = coringa), da cena 'times'
    comecar(jogos, times) {
      this.ativo = true; this.times = times ? times.slice() : null; this.jogos = jogos.slice(); this.atual = 0; this.resultados = []; this.vistos = [];
      this.salvar();
    },
    // só apaga o guardado se o torneio estava ativo nesta página: logo depois de recarregar, a cena
    // 'modos' chama encerrar() e o torneio guardado tem de continuar lá, para a montagem oferecê-lo
    encerrar() { if (this.ativo) guardar(null); this.ativo = false; },
    // guarda também o lado dos controles: o Y fica bloqueado no torneio, e depois de um F5 cada controle
    // voltaria ao lado da ordem de conexão, com o nome e os pontos do outro grupo
    salvar() { if (this.ativo) guardar({ jogos: this.jogos, times: this.times, resultados: this.resultados, atual: this.atual, vistos: this.vistos, trocado: !!(window.Input && Input.swapped) }); },
    guardado() { return this.ativo ? null : lerGuardado(); },
    descartar() { guardar(null); },
    retomar() {
      const o = lerGuardado();
      if (!o) return false;
      const n = (CONFIG.noivos || []).length;
      this.times = Array.isArray(o.times) && o.times.length === n && o.times.every((v) => [0, 1, 2, null].includes(v)) && Times.fecham(o.times) ? o.times.slice() : null;
      this.ativo = true; this.jogos = o.jogos.slice(); this.resultados = o.resultados.slice();
      this.atual = Math.min(o.atual | 0, this.resultados.length); this.vistos = Array.isArray(o.vistos) ? o.vistos.slice() : [];
      if (window.Input && typeof o.trocado === 'boolean') Input.swapped = o.trocado;
      return true;
    },
    // quem o time t pode usar neste torneio: os seus maridos e o coringa; null = qualquer um
    maridos(t) {
      if (!this.ativo || !this.times) return null;
      const e = this.times;
      return e.map((v, k) => (v === t + 1 || v == null || v === 0 ? k : -1)).filter((k) => k >= 0);
    },
    visto(modo) { if (this.ativo && !this.vistos.includes(modo)) { this.vistos.push(modo); this.salvar(); } },
    // o jogo de desempate: o primeiro modo curto que estiver pronto
    desempate() {
      const prontos = (window.Modos || []).filter((m) => m.pronto && m.id !== 'torneio').map((m) => m.id);
      return DESEMPATE.find((id) => prontos.includes(id)) || prontos[0] || this.jogos[0];
    },
    // para onde vão o B/Esc e o "Voltar aos modos" de cada modo: no torneio, ao placar (um aperto
    // sem querer não acaba com o torneio; sair de verdade é no placar); fora dele, aos modos
    volta() { return this.ativo ? 'torneio-placar' : 'modos'; },
    rotulo() { return this.ativo ? 'Voltar ao placar do torneio' : 'Voltar aos modos'; },
    // um modo avisa quem venceu a partida em andamento (vale uma vez só por jogo)
    vitoria(modo, t) {
      if (!this.ativo || this.resultados.length > this.atual || this.jogos[this.atual] !== modo) return;
      this.resultados.push(t);
      this.salvar();
    },
    pontos() { return [0, 1].map((t) => this.resultados.filter((r) => r === t).length); },
    acabou() { return this.resultados.length >= this.jogos.length; },
    modo(id) { return (window.Modos || []).find((m) => m.id === id) || { id, nome: id }; },
    // vai para o próximo jogo, pela tela de comandos e objetivos dele. Um modo já visto neste torneio
    // vai direto (o placar oferece rever os comandos com o botão Falar)
    proximo(scene, verComandos) {
      this.atual = this.resultados.length;
      this.salvar();
      const m = this.modo(this.jogos[this.atual]);
      if (!verComandos && this.vistos.includes(m.id) && m.cena) scene.scene.start(m.cena);
      else scene.scene.start('instrucoes', { modo: m.id, cena: m.cena });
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
      this.oferta = null;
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
      // o total e o aviso dividem uma linha só (antes, o aviso caía em cima do total); a regra do
      // desempate fica escrita antes de começar, para um empate nunca ser surpresa
      const yTot = Math.min(160 + this.modos.length * 64 - 6, 470);
      this.total = txt(this, W / 2, yTot, '', 24, '#fff27a').setOrigin(0.5);
      this.regra = txt(this, W / 2, yTot + 28, `Empate no fim: uma partida de desempate de ${Torneio.modo(Torneio.desempate()).nome}`, 21, '#d0c8e8').setOrigin(0.5);
      txt(this, W / 2, 524, 'Cima/baixo: jogo  •  Esq./dir.: quantas vezes  •  A ou Start: formar os times  •  B: voltar', 21, '#8a80a8').setOrigin(0.5);
      this.since = this.time.now + 300;
      this.leaving = false;
      this.marcar();
      const g = Torneio.guardado();
      if (g) this.oferecer(g);
    }
    // recarregaram a página no meio de um torneio: oferece continuar de onde parou
    oferecer(g) {
      const pts = [0, 1].map((t) => g.resultados.filter((r) => r === t).length);
      const c = this.add.container(0, 0).setDepth(10);
      c.add(this.add.rectangle(W / 2, H / 2, W, H, 0x0a0612, 0.9));
      c.add(txt(this, W / 2, 150, 'TORNEIO GUARDADO', 20, '#ffd6e6', { pixel: true, stroke: '#702040', strokeThickness: 6 }).setOrigin(0.5));
      const fim = g.resultados.length >= g.jogos.length;
      c.add(txt(this, W / 2, 210, `${NOME(0)} ${pts[0]} x ${pts[1]} ${NOME(1)}   •   ${fim ? 'todas as partidas jogadas' : `partida ${g.resultados.length + 1} de ${g.jogos.length}`}`, 28, '#ffffff').setOrigin(0.5));
      const itens = ['Continuar o torneio', 'Montar um torneio novo'].map((s, i) => txt(this, W / 2 - 150, 280 + i * 56, s, 32, '#ffffff'));
      itens.forEach((t) => c.add(t));
      const cur = txt(this, 0, 0, '▶', 28, '#ff8fb8'); c.add(cur);
      c.add(txt(this, W / 2, 440, 'A: escolher   •   B: voltar aos modos (o torneio continua guardado)', 22, '#8a80a8').setOrigin(0.5));
      this.oferta = { c, itens, cur, idx: 0 };
      this.marcarOferta();
    }
    marcarOferta() {
      const o = this.oferta;
      o.itens.forEach((t, i) => t.setColor(i === o.idx ? '#fff27a' : '#ffffff'));
      o.cur.setPosition(o.itens[o.idx].x - 34, o.itens[o.idx].y + 2);
    }
    updateOferta(time) {
      const o = this.oferta;
      if (Input.anyJustDown('b') || Input.keyTapped('Escape')) { this.leaving = true; this.scene.start('modos'); return; }
      for (const inp of Input.teams) {
        if (inp.menu('up', time) && o.idx > 0) { o.idx--; this.marcarOferta(); }
        else if (inp.menu('down', time) && o.idx < 1) { o.idx++; this.marcarOferta(); }
      }
      if (Input.anyJustDown('a') || Input.anyJustDown('start') || Input.keyTapped('Enter')) {
        if (o.idx === 0 && Torneio.retomar()) { this.leaving = true; this.scene.start('torneio-placar'); return; }
        Torneio.descartar();
        o.c.destroy(); this.oferta = null;
        this.since = time + 250; // o mesmo A não começa um torneio
      }
    }
    marcar() {
      this.linhas.forEach(({ bg, n }, i) => {
        const on = i === this.idx;
        bg.setStrokeStyle(3, on ? 0xff8fb8 : 0x5a4a80).setFillStyle(on ? 0x3a2c58 : 0x2a2140);
        n.setText(on ? `◀ ${this.qtd[i]} ▶` : String(this.qtd[i])).setColor(this.qtd[i] ? '#ffffff' : '#6a6088');
      });
      const tot = this.qtd.reduce((a, b) => a + b, 0);
      // número par de partidas pode terminar empatado: sugere um ímpar
      const dica = tot >= 2 && tot % 2 === 0 ? '   •   número par pode empatar: melhor ímpar' : '';
      this.total.setText(`${tot} ${tot === 1 ? 'partida' : 'partidas'}${dica}`).setColor('#fff27a');
    }
    // a ordem intercala os jogos: um de cada, depois a segunda rodada de quem tem mais
    sequencia() {
      const seq = [];
      for (let r = 0; r < 5; r++) this.modos.forEach((m, i) => { if (this.qtd[i] > r) seq.push(m.id); });
      return seq;
    }
    update(time) {
      if (this.leaving || time < this.since) return;
      if (this.oferta) { this.updateOferta(time); return; }
      if (Input.anyJustDown('b') || Input.keyTapped('Escape')) { this.leaving = true; this.scene.start('modos'); return; }
      for (const inp of Input.teams) {
        if (inp.menu('up', time) && this.idx > 0) { this.idx--; this.marcar(); }
        else if (inp.menu('down', time) && this.idx < this.modos.length - 1) { this.idx++; this.marcar(); }
        else if (inp.menu('left', time) && this.qtd[this.idx] > 0) { this.qtd[this.idx]--; this.marcar(); }
        else if (inp.menu('right', time) && this.qtd[this.idx] < 5) { this.qtd[this.idx]++; this.marcar(); }
      }
      if (Input.anyJustDown('start') || Input.keyTapped('Enter') || Input.anyJustDown('a')) {
        const seq = this.sequencia();
        if (seq.length < 2) { this.total.setText('Escolham pelo menos 2 partidas!').setColor('#ffb04a'); return; }
        this.modos.forEach((m, i) => { Torneio.escolha[m.id] = this.qtd[i]; });
        this.leaving = true;
        this.scene.start('times', { torneio: seq }); // formam os times; de lá começa o torneio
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
      this.rever = false;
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
      if (Torneio.times) {
        [0, 1].forEach((t) => txt(this, t === 0 ? W * 0.27 : W * 0.73, 248, Torneio.times.map((v, k) => (v === t + 1 || v == null ? CONFIG.noivos[k].nome : '')).filter(Boolean).join(', '), 20, '#d0c8e8').setOrigin(0.5));
      }
      const coringas = Torneio.times ? Times.coringas(Torneio.times).map((k) => CONFIG.noivos[k].nome) : [];
      if (coringas.length) txt(this, W / 2, 248, `Coringa: ${coringas.join(', ')}`, 20, '#fff27a').setOrigin(0.5);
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
        const id = Torneio.jogos[Torneio.resultados.length], prox = Torneio.modo(id).nome;
        // modo já jogado neste torneio pula as instruções; quem quiser rever aperta Falar (X/Y, E/O)
        this.rever = Torneio.vistos.includes(id);
        this.rodape = txt(this, W / 2, 506, `A: jogar ${prox}${this.rever ? '   •   X ou E: ver os comandos' : ''}   •   B: sair do torneio`, this.rever ? 24 : 26, '#fff27a').setOrigin(0.5);
      } else if (lider != null) {
        this.campeao(lider);
        this.rodape = txt(this, W / 2, 506, 'A: ver os créditos   •   B: voltar aos modos', 26, '#fff27a').setOrigin(0.5);
      } else {
        txt(this, W / 2, 470, 'EMPATE!', 20, '#fff27a', { pixel: true, stroke: '#202030', strokeThickness: 6 }).setOrigin(0.5);
        this.rodape = txt(this, W / 2, 506, `A: desempate no ${Torneio.modo(Torneio.desempate()).nome}   •   B: terminar empatado`, 26, '#fff27a').setOrigin(0.5);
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
        const rever = this.rever && (Input.anyJustDown('falar') || Input.anyJustDown('y'));
        if (a || rever) { this.leaving = true; this.sound.stopAll(); Music.key = null; Torneio.proximo(this, rever); }
        else if (b && this.sairAte) { this.leaving = true; Torneio.encerrar(); this.scene.start('modos'); }
        else if (b) { this.sairAte = time + 3000; this.rodape.setText('Aperte B de novo para SAIR do torneio   •   A: continuar'); }
      } else if (this.lider == null && a) { // desempate: mais uma partida, de um jogo curto anunciado na montagem
        this.leaving = true;
        this.sound.stopAll(); Music.key = null;
        Torneio.jogos.push(Torneio.desempate());
        Torneio.proximo(this);
      } else if (this.lider != null && a && window.Scenes && Scenes.End) {
        // a campeã do torneio vê os créditos (surpresa do fim da festa, que o torneio pulava)
        this.leaving = true; Torneio.encerrar(); this.sound.stopAll(); Music.key = null;
        Scenes.End.creditosDe = this.lider;
        this.scene.start('end');
      } else if (a || b) { this.leaving = true; Torneio.encerrar(); this.sound.stopAll(); this.scene.start('modos'); }
    }
  }

  if (window.Modos && !Modos.find((x) => x.id === 'torneio')) {
    Modos.push({ id: 'torneio', nome: 'Torneio', desc: 'Vários jogos;\nquem vencer mais leva', icone: 'coracao', cena: 'torneio', pronto: true });
  }
  window.Torneio = Torneio;
  window.TorneioScenes = [Montar, Placar];
})();
