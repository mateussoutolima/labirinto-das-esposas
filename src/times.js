// Formação dos times: antes do Labirinto e do Torneio (na TV), a tela 'times' oferece três jeitos:
//  - sorteio: o jogo escolhe ao acaso entre as divisões mais parelhas (Times.sortear);
//  - escolha: cada time pega um marido por vez, começando por um time sorteado;
//  - à mão (Labirinto: a tela de escalação) ou os times da festa (Torneio: o time do arquivo de cada um).
// Com número ímpar de maridos sobra um: ele fica fora do Labirinto e, no Torneio, é o coringa, que os
// dois times podem usar nos outros jogos. O Labirinto segue para a escalação (dá para ajustar); o
// Torneio mostra os times e os guarda até o fim (Torneio.times).
(function () {
  const { W, H, txt } = G;
  const COR = (t) => CONFIG.times[t].cor;
  const NOME = (t) => CONFIG.times[t].nome;
  const corInt = (t) => G.hexToInt(COR(t));

  // força de cada marido no Duelo: pontos acima de 50% na média do 1 contra 1 do simulador
  // (node tools/duelo.js 4000). Ao mexer nos golpes, atualize; quem não está aqui vale 0
  const FORCA_DUELO = { Nego: -1.8, Bruno: 1.2, Jureg: 0.2, Castelo: -1, Kitcao: 1.2, Sulei: 0.3, Braulio: 1.2 };
  // a nota de uma divisão é em pontos de vitória. A mania do Mercado pesa pouco (o time escolhe quem faz
  // as compras) e a força no Duelo, pela metade (vale para um jogo só)
  const PESO = { mania: 2, duelo: 0.5 };
  const SEG_POR_PONTO = 9; // sem a medida: segundos de trabalho a mais que valem um ponto
  // o sorteio usa as divisões com nota até LIMITE e diferença de trabalho até SEGUNDOS (a partir daí a
  // escalação avisa que os times estão desiguais); se forem poucas, os MINIMO melhores
  // agrupamentos (cada um vale para os dois lados), para os sorteios seguidos não darem sempre no mesmo
  const LIMITE = 5, SEGUNDOS = 45, MINIMO = 5;

  const Times = {
    porTime() { return Math.floor(CONFIG.noivos.length / 2); },
    vazia() { return CONFIG.noivos.map(() => 0); },
    deTime(e, t) { return e.map((v, k) => (v === t + 1 || v == null ? k : -1)).filter((k) => k >= 0); },
    coringas(e) { return e.map((v, k) => (v === 0 ? k : -1)).filter((k) => k >= 0); },
    espelho(e) { return e.map((x) => (x === 1 ? 2 : x === 2 ? 1 : x)); }, // os mesmos times, trocados de lado
    // os times servem para o Torneio? O Duelo pede um trio de cada um, sem contar com quem os dois podem usar
    fecham(e) { const m = Math.min(3, this.porTime()); return [1, 2].every((t) => e.filter((v) => v === t).length >= m); },
    // vitórias do Time A (%) nesta divisão, no Labirinto simulado (tools/forca.js); null = não medida.
    // Só o tempo das jornadas não basta: divisões com o mesmo trabalho iam de 39% a 61%
    medida(e) {
      const M = window.TimesMedida;
      if (!M || M.nomes.join() !== CONFIG.noivos.map((n) => n.nome).join()) return null;
      const v = M.vitorias[e.join('')], w = M.vitorias[this.espelho(e).join('')];
      return v != null ? v : w != null ? 100 - w : null;
    },
    trabalhoAMais(e) { const t = Escalacao.trabalho(e); return Math.abs(t[0] - t[1]); },
    // quanto a divisão é desigual, em pontos de vitória (0 = parelha). No Labirinto conta o resultado
    // medido; no Torneio entram também as manias do Mercado e a força no Duelo
    nota(e, torneio) {
      const v = this.medida(e);
      let n = v != null ? Math.abs(v - 50) : this.trabalhoAMais(e) / SEG_POR_PONTO;
      if (torneio) {
        const soma = (t, f) => this.deTime(e, t).reduce((a, k) => a + f(CONFIG.noivos[k].nome), 0);
        const mania = (nome) => (window.MercadoRegras && MercadoRegras.maniaDe(nome) ? 1 : 0), duelo = (nome) => FORCA_DUELO[nome] || 0;
        n += PESO.mania * Math.abs(soma(0, mania) - soma(1, mania)) + PESO.duelo * Math.abs(soma(0, duelo) - soma(1, duelo));
      }
      return n;
    },
    // todas as divisões com o mesmo número de maridos em cada time
    divisoes() {
      const n = CONFIG.noivos.length, k = this.porTime(), saida = [], e = this.vazia();
      const monta = (i, a, b) => {
        if (a > k || b > k || (n - i) < (k - a) + (k - b)) return;
        if (i === n) { saida.push(e.slice()); return; }
        for (const v of [1, 2, 0]) { e[i] = v; monta(i + 1, a + (v === 1), b + (v === 2)); }
        e[i] = 0;
      };
      monta(0, 0, 0);
      return saida;
    },
    // uma divisão ao acaso entre as mais parelhas; evita repetir a que já está valendo (atual)
    sortear(torneio, atual, rng) {
      // com diferença de trabalho grande, a nota piora: só entra se faltarem opções
      const notas = this.divisoes().map((e) => ({ e, n: this.nota(e, torneio) + (this.trabalhoAMais(e) >= SEGUNDOS ? 100 : 0) })).sort((a, b) => a.n - b.n);
      let boas = notas.filter((x) => x.n <= LIMITE);
      if (boas.length < MINIMO * 2) boas = notas.slice(0, MINIMO * 2);
      // nem a mesma divisão, nem os mesmos trios só trocados de lado
      const outras = atual ? boas.filter((x) => x.e.join() !== atual.join() && x.e.join() !== this.espelho(atual).join()) : boas;
      const lista = outras.length ? outras : boas;
      return lista[Math.floor((rng || Math.random)() * lista.length)].e.slice();
    },
  };

  class Formar extends Phaser.Scene {
    constructor() { super('times'); }
    // data.torneio: a sequência de jogos do torneio que vai começar; sem ela, é o Labirinto
    create(data) {
      this.seq = data && Array.isArray(data.torneio) ? data.torneio.slice() : null;
      this.leaving = false;
      this.tela = null; // 'menu', 'escolha' ou 'pronto'
      this.idx = 0;
      this.e = null;
      this.picks = [[], []];
      this.cur = [0, 0];
      this.cards = [];
      this.camada = null;
      this.cameras.main.setBackgroundColor('#1a1426');
      const g = this.add.graphics();
      for (let i = 0; i < 70; i++) { g.fillStyle(0xffffff, Math.random() * 0.5 + 0.2); g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
      txt(this, W / 2, 30, this.seq ? 'TIMES DO TORNEIO' : 'FORMAR OS TIMES', 20, '#ffd6e6', { pixel: true, stroke: '#702040', strokeThickness: 7 }).setOrigin(0.5);
      this.menu();
      Music.play(this, 'musica_titulo');
    }
    limpar(tela) {
      if (this.camada) this.camada.destroy();
      this.camada = this.add.container(0, 0);
      this.cards = [];
      this.tela = tela;
      this.since = this.time.now + 250; // o aperto que trouxe até aqui não vale de novo
    }
    por(o) { this.camada.add(o); return o; }
    som(k) { if (this.cache.audio.exists(k) && G.somLivre(this)) this.sound.play(k, { volume: 0.4 }); }

    // ---------------------------------------------------------------- menu
    menu() {
      this.limpar('menu');
      const sobra = CONFIG.noivos.length % 2;
      this.por(txt(this, W / 2, 74, 'Como vocês querem dividir os maridos?', 28, '#ffffff').setOrigin(0.5));
      const itens = [
        ['SORTEIO PARELHO', 'O jogo sorteia, com os dois times bem equilibrados', () => this.sorteio()],
        ['UM POR VEZ', 'Cada time escolhe um marido, na sua vez', () => this.comecarEscolha()],
        this.seq ? ['TIMES DA FESTA', 'Os times que já estão combinados', () => this.pronto(Escalacao.padrao())]
          : ['ARRUMAR À MÃO', 'Vocês põem cada marido onde quiserem', () => this.escalacao(null)],
      ];
      this.itens = itens.map(([nome, desc, faz], i) => {
        const y = 160 + i * 100;
        const bg = this.por(this.add.rectangle(W / 2, y, 640, 84, 0x2a2140).setStrokeStyle(3, 0x5a4a80));
        this.por(txt(this, W / 2, y - 16, nome, 16, '#ffd6e6', { pixel: true }).setOrigin(0.5));
        this.por(txt(this, W / 2, y + 18, desc, 26, '#d0c8e8').setOrigin(0.5));
        bg.setInteractive({ useHandCursor: true }).on('pointerdown', () => { if (!this.leaving && this.time.now >= this.since) { this.idx = i; faz(); } });
        return { bg, faz };
      });
      if (sobra) {
        this.por(txt(this, W / 2, 446, this.seq ? 'Sobra um marido: ele vira o coringa, e os dois times podem usá-lo.' : 'Sobra um marido, que fica fora desta partida.', 24, '#fff27a').setOrigin(0.5));
      }
      this.por(txt(this, W / 2, 520, 'Cima/baixo: opção   •   A: escolher   •   B: voltar', 22, '#8a80a8').setOrigin(0.5));
      this.marcar();
    }
    marcar() {
      this.itens.forEach(({ bg }, i) => bg.setStrokeStyle(i === this.idx ? 5 : 3, i === this.idx ? 0xff8fb8 : 0x5a4a80).setFillStyle(i === this.idx ? 0x3a2c58 : 0x2a2140));
    }
    voltar() { this.leaving = true; this.scene.start(this.seq ? 'torneio' : 'title'); }

    // ---------------------------------------------------------------- sorteio
    sorteio() {
      const e = Times.sortear(!!this.seq, this.e || (this.seq ? null : Escalacao.ultimo));
      this.som('sfx_magia');
      if (this.seq) this.pronto(e, true); else this.escalacao(e);
    }
    // Labirinto: a escalação mostra a divisão e deixa ajustar
    escalacao(e) {
      this.leaving = true;
      if (e) Escalacao.ultimo = e.slice();
      this.scene.start('escalacao', { pronta: !!e }); // já dividida: o A começa a partida, em vez de trocar um marido
    }

    // ---------------------------------------------------------------- um por vez
    comecarEscolha() {
      this.primeiro = Math.random() < 0.5 ? 0 : 1;
      this.picks = [[], []];
      this.historico = [];
      this.cur = [0, 0];
      this.telaEscolha();
      this.msg.setText(`Sorteio: ${NOME(this.primeiro)} começa!`);
      this.atualizar();
    }
    telaEscolha() {
      this.limpar('escolha');
      this.banner = this.por(txt(this, W / 2, 72, '', 30, '#ffffff').setOrigin(0.5));
      const n = CONFIG.noivos.length, cols = Math.min(n > 6 ? 4 : 3, n), cw = 166, ch = 176, gx = 12, gy = 14;
      this.colunas = cols;
      const x0 = W / 2 - ((cols - 1) * (cw + gx)) / 2, y0 = 192;
      this.cards = CONFIG.noivos.map((noivo, i) => {
        const x = x0 + (i % cols) * (cw + gx), y = y0 + Math.floor(i / cols) * (ch + gy);
        const bg = this.por(this.add.rectangle(x, y, cw, ch, 0x2a2140).setStrokeStyle(3, 0x5a4a80));
        const r = Escalacao.retrato(this, i, 96);
        const img = this.por(this.add.image(x, y - 24, r.key).setScale(r.scale));
        const nome = this.por(txt(this, x, y + 44, noivo.nome.toUpperCase(), 12, '#ffd6e6', { pixel: true }).setOrigin(0.5));
        const esposa = this.por(txt(this, x, y + 68, noivo.esposa ? '♥ ' + noivo.esposa : '', 22, '#d0c8e8').setOrigin(0.5));
        const tag = this.por(txt(this, x, y - ch / 2 + 6, '', 11, '#1a1426', { pixel: true, padding: { x: 6, y: 3 } }).setOrigin(0.5, 0));
        bg.setInteractive({ useHandCursor: true }).on('pointerdown', () => { const t = this.vez(); if (!this.leaving && t != null && this.time.now >= this.since) { this.cur[t] = i; this.escolher(t); } });
        return { x, y, w: cw, h: ch, bg, img, nome, esposa, tag };
      });
      this.moldura = this.por(this.add.rectangle(0, 0, cw + 10, ch + 10).setFillStyle(0, 0));
      this.lados = [0, 1].map((t) => {
        const x = t === 0 ? 66 : W - 66;
        this.por(txt(this, x, 118, NOME(t).toUpperCase(), 12, COR(t), { pixel: true }).setOrigin(0.5));
        return { x, objs: [] };
      });
      this.msg = this.por(txt(this, W / 2, 494, '', 24, '#fff27a').setOrigin(0.5));
      this.por(txt(this, W / 2, 522, 'Direcional: marido   •   A: escolher   •   B: desfazer a sua última escolha', 22, '#8a80a8').setOrigin(0.5));
    }
    // de quem é a vez (null = acabou): um marido por vez, alternando desde o time sorteado
    vez() {
      const k = this.picks[0].length + this.picks[1].length;
      return k < Times.porTime() * 2 ? (this.primeiro + k) % 2 : null;
    }
    dono(i) { return this.picks[0].includes(i) ? 0 : this.picks[1].includes(i) ? 1 : -1; }
    escolher(t) {
      const i = this.cur[t], d = this.dono(i);
      if (d >= 0) { this.msg.setText(`${CONFIG.noivos[i].nome} já está no ${NOME(d)}!`); return; }
      this.picks[t].push(i);
      this.historico.push(t);
      Input.rumble(t, 120, 0.5);
      this.som('sfx_magia');
      this.msg.setText('');
      if (this.vez() == null) {
        const e = Times.vazia();
        this.picks.forEach((p, tt) => p.forEach((k) => { e[k] = tt + 1; }));
        if (this.seq) { this.pronto(e); this.daEscolha = true; } else this.escalacao(e);
        return;
      }
      // o cursor que ficou em cima de alguém já escolhido vai para o próximo livre
      const livre = this.cards.findIndex((_, k) => this.dono(k) < 0);
      for (const tt of [0, 1]) if (this.dono(this.cur[tt]) >= 0) this.cur[tt] = livre;
      this.atualizar();
    }
    // B do time t: cada um só desfaz a sua última escolha, e só enquanto o outro não escolheu depois
    desfazer(t) {
      const ult = this.historico[this.historico.length - 1];
      if (ult == null) { this.menu(); return; }
      if (ult !== t) { this.msg.setText(`A última escolha foi do ${NOME(ult)}: só ele pode desfazer.`); return; }
      this.historico.pop();
      this.cur[t] = this.picks[t].pop();
      this.msg.setText('');
      this.atualizar();
    }
    atualizar() {
      const t = this.vez();
      this.cards.forEach((c, i) => {
        const d = this.dono(i);
        c.bg.setFillStyle(d >= 0 ? 0x16111f : 0x2a2140).setStrokeStyle(3, d >= 0 ? corInt(d) : 0x5a4a80);
        for (const o of [c.img, c.nome, c.esposa]) o.setAlpha(d >= 0 ? 0.4 : 1);
        c.tag.setText(d >= 0 ? NOME(d).toUpperCase() : '').setBackgroundColor(d >= 0 ? COR(d) : '#00000000');
      });
      const c = this.cards[this.cur[t]];
      this.moldura.setPosition(c.x, c.y).setStrokeStyle(6, corInt(t));
      this.lados.forEach((L, tt) => {
        L.objs.forEach((o) => o.destroy());
        L.objs = this.picks[tt].flatMap((i, k) => {
          const r = Escalacao.retrato(this, i, 64), y = 160 + k * 84;
          return [this.por(this.add.image(L.x, y, r.key).setScale(r.scale)), this.por(txt(this, L.x, y + 42, CONFIG.noivos[i].nome, 22, '#ffffff').setOrigin(0.5))];
        });
      });
      this.banner.setText(`${NOME(t)}: escolha o ${this.picks[t].length + 1}º marido`).setColor(COR(t));
    }

    // ---------------------------------------------------------------- times prontos (só no torneio)
    pronto(e, sorteado, aviso) {
      if (!Times.fecham(e)) { this.pronto(Times.sortear(true, null), true, 'Os times da festa não dão um trio para cada lado: sorteamos outros.'); return; }
      this.daEscolha = false;
      this.e = e.slice();
      this.sorteado = !!sorteado;
      this.limpar('pronto');
      this.por(txt(this, W / 2, 72, aviso || 'Os times valem até o fim do torneio', 28, aviso ? '#fff27a' : '#ffffff').setOrigin(0.5));
      [0, 1].forEach((t) => {
        const x = t === 0 ? W * 0.25 : W * 0.75, meus = Times.deTime(e, t), passo = Math.min(92, 290 / meus.length);
        this.por(this.add.rectangle(x, 262, 400, 330, 0x2a2140).setStrokeStyle(4, corInt(t)));
        this.por(txt(this, x, 116, NOME(t).toUpperCase(), 18, COR(t), { pixel: true, stroke: '#000', strokeThickness: 4 }).setOrigin(0.5));
        meus.forEach((i, k) => {
          const y = 140 + passo * (k + 0.5), r = Escalacao.retrato(this, i, passo > 70 ? 64 : 48);
          this.por(this.add.image(x - 120, y, r.key).setScale(r.scale * Math.min(1, passo / 50)));
          this.por(txt(this, x - 60, y, CONFIG.noivos[i].nome.toUpperCase(), 14, '#ffffff', { pixel: true }).setOrigin(0, 0.5));
        });
      });
      const cor = Times.coringas(e).map((k) => CONFIG.noivos[k].nome);
      if (cor.length) this.por(txt(this, W / 2, 456, `${cor.length > 1 ? 'Coringas' : 'Coringa'}: ${cor.join(', ')}   •   os dois times podem usar (menos no Labirinto)`, 24, '#fff27a').setOrigin(0.5));
      this.por(txt(this, W / 2, 510, 'A: começar o torneio' + (sorteado ? '   •   Y: sortear de novo' : '') + '   •   B: mudar os times', 26, '#9ee6a0').setOrigin(0.5));
    }

    // ---------------------------------------------------------------- entrada
    update(time) {
      if (this.leaving || time < this.since) return;
      const A = Input.anyJustDown('a') || Input.anyJustDown('start') || Input.keyTapped('Enter');
      const B = Input.anyJustDown('b') || Input.keyTapped('Escape');
      if (this.tela === 'menu') {
        if (B) { this.voltar(); return; }
        for (const inp of Input.teams) {
          if (inp.menu('up', time) && this.idx > 0) { this.idx--; this.marcar(); }
          else if (inp.menu('down', time) && this.idx < this.itens.length - 1) { this.idx++; this.marcar(); }
        }
        if (A) this.itens[this.idx].faz();
        return;
      }
      if (this.tela === 'pronto') {
        if (B && this.daEscolha) { this.telaEscolha(); this.desfazer(this.historico[this.historico.length - 1]); return; } // só a última escolha, não tudo
        if (B) { this.menu(); return; }
        if (this.sorteado && (Input.anyJustDown('y') || Input.keyTapped('KeyY'))) { this.sorteio(); return; }
        if (A) { this.leaving = true; Torneio.comecar(this.seq, this.e); this.scene.start('torneio-placar'); }
        return;
      }
      // escolha: só mexe quem está na vez
      if (Input.keyTapped('Escape')) { this.menu(); return; }
      const t = this.vez(), inp = Input.teams[t], n = this.cards.length, cols = this.colunas;
      for (const tt of [t, 1 - t]) if (Input.teams[tt].justDown('b')) { this.desfazer(tt); return; }
      let i = this.cur[t];
      if (inp.menu('left', time) && i % cols > 0) i--;
      else if (inp.menu('right', time) && i % cols < cols - 1 && i + 1 < n) i++;
      else if (inp.menu('up', time) && i - cols >= 0) i -= cols;
      else if (inp.menu('down', time)) { if (i + cols < n) i += cols; else if (Math.floor(i / cols) < Math.floor((n - 1) / cols)) i = n - 1; }
      if (i !== this.cur[t]) { this.cur[t] = i; this.msg.setText(''); this.atualizar(); }
      if (inp.justDown('a')) this.escolher(t);
    }
  }

  window.Times = Times;
  window.TimesScene = Formar;
})();
