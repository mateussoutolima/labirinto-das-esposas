// Escalação: antes da partida do Labirinto (na TV), os times decidem onde fica cada marido:
// no Time A, no Time B, nos dois labirintos ou fora. O padrão vem do arquivo de cada marido
// (time: 1, 2, sem time = os dois, 0 = fora). A escolha vale até mudar de novo (Escalacao.ultimo).
// O celular e o ?testar= pulam esta tela e usam Escalacao.atual().
(function () {
  const { W, txt } = G;
  const COR = (t) => CONFIG.times[t].cor;
  const NOME = (t) => CONFIG.times[t].nome;
  const ORDEM = [1, 2, null, 0]; // A troca nesta ordem: Time A, Time B, os dois, fora

  // valor do arquivo do marido: 1, 2, null (os dois) ou 0 (fora)
  const doArquivo = (n) => { const t = Maze.timeDe(n); return [0, 1, 2].includes(t) ? t : null; };

  window.Escalacao = {
    ultimo: null, // a última escolha (índices de CONFIG.noivos), lembrada entre as partidas
    padrao() { return CONFIG.noivos.map(doArquivo); },
    // a escalação que vale agora: a última escolhida ou a dos arquivos
    atual() {
      const u = this.ultimo;
      const e = u && u.length === CONFIG.noivos.length ? u.slice() : this.padrao();
      // ?testar=Nome: o marido testado entra mesmo se estiver fora
      const k = window.TESTAR ? CONFIG.noivos.findIndex((n) => n.nome.trim().toLowerCase() === window.TESTAR) : -1;
      if (k >= 0 && e[k] === 0) e[k] = null;
      return e;
    },
    // quantos maridos cada time tem nesta escalação
    contar(e) { return [0, 1].map((t) => e.filter((v) => v !== 0 && (v == null || v === t + 1)).length); },
    rotulo(v) { return v === 0 ? 'FORA' : v == null ? 'OS DOIS' : NOME(v - 1).toUpperCase(); },
    // trabalho estimado de cada time em segundos, sem ajudas (Maze.estimativa: conta de papel,
    // calibrada contra o tools/duracao.js, erro típico de ~15 s por time)
    trabalho(e) {
      const noivos = CONFIG.noivos.map((n, k) => Object.assign({}, n, { time: e[k] }));
      return Maze.estimativa(noivos, [0, 1], CONFIG.regras);
    },
    // chance de vitória do Time A (%) quando a medida das simulações diz que a divisão é desigual; senão, null
    desigual(e) {
      const v = window.Times ? Times.medida(e) : null;
      return v != null && Math.abs(v - 50) >= AVISO_CHANCE ? v : null;
    },
    // a troca entre um marido só do Time A e um só do Time B que mais aproxima o trabalho dos dois
    // (mantém o número de maridos); null se nenhuma ajuda de verdade
    sugestao(e) {
      const dif = (x) => { const t = this.trabalho(x); return Math.abs(t[0] - t[1]); };
      const longe = (x) => { const v = window.Times ? Times.medida(x) : null; return v == null ? -1 : Math.abs(v - 50); }; // -1: sem medida
      const v0 = longe(e) < 0 ? AVISO_CHANCE : longe(e);
      let melhor = null, d0 = dif(e);
      for (let i = 0; i < e.length; i++) for (let j = 0; j < e.length; j++) {
        if (e[i] !== 1 || e[j] !== 2) continue;
        const x = e.slice(); x[i] = 2; x[j] = 1;
        const d = dif(x);
        if (longe(x) > v0) continue; // igualar o tempo não pode afastar a chance de vitória de 50%
        if (d < d0 - 30) { d0 = d; melhor = [i, j]; }
      }
      return melhor;
    },
  };
  // diferença de trabalho (s) a partir da qual a tela avisa: o erro da estimativa na diferença
  // entre os times fica em ~35 s; sem o handicap das ajudas, 1,3 min a mais dava 77% x 23% no simulador
  const AVISO_S = 45;
  // e pontos de chance de vitória longe de 50% (o sorteio parelho usa divisões até 5; a medida erra uns 3)
  const AVISO_CHANCE = 10;

  // retrato em pixel art do marido (o boneco dele)
  function retrato(scene, idx, largura) {
    const b = (CONFIG.noivos[idx] || {}).boneco;
    let key = 'noivo_' + (idx % 4);
    if (typeof b === 'string' && scene.textures.exists('noivo_' + b)) key = 'noivo_' + b;
    else if (typeof b === 'number') key = 'noivo_' + ((b - 1) % 4);
    if (!scene.textures.exists(key)) key = 'noivo_0';
    const w = scene.textures.get(key).getSourceImage().width || 32;
    return { key, scale: largura / w };
  }

  Escalacao.retrato = retrato;

  class Escalar extends Phaser.Scene {
    constructor() { super('escalacao'); }
    // data.pronta: os times acabaram de ser sorteados ou escolhidos
    create(data) {
      // a cena é reaproveitada: todo o estado é refeito aqui
      this.cameras.main.setBackgroundColor('#1a1426');
      const g = this.add.graphics();
      for (let i = 0; i < 70; i++) {
        g.fillStyle(Phaser.Display.Color.GetColor(255, 200 + Math.random() * 55, 230), Math.random() * 0.6 + 0.2);
        g.fillRect(Math.random() * W, Math.random() * G.H, 2, 2);
      }
      this.esc = Escalacao.atual();
      this.leaving = false;
      const n = CONFIG.noivos.length;
      this.n = n;
      this.cols = Math.min(4, Math.max(1, n));
      this.cur = data && data.pronta ? [n, n] : [0, Math.min(n - 1, this.cols - 1)]; // n = no botão COMEÇAR!
      this.ultimaColuna = [null, null]; // coluna de onde cada cursor desceu até o botão

      txt(this, W / 2, 30, 'ESCALAÇÃO DOS MARIDOS', 20, '#ffd6e6', { pixel: true, stroke: '#702040', strokeThickness: 7 }).setOrigin(0.5);
      txt(this, W / 2, 64, data && data.pronta ? 'Times prontos! Para mudar, aperte A em cima de um marido' : 'Onde fica cada marido? Aperte A no marido para trocar o time dele', 26, '#ffffff').setOrigin(0.5);
      this.contagem = [0, 1].map((t) => txt(this, t === 0 ? W * 0.25 : W * 0.75, 98, '', 26, COR(t), { stroke: '#000', strokeThickness: 4 }).setOrigin(0.5));

      // cartões: até 4 por linha
      const cw = 200, ch = 140, gx = 14, gy = 14, rows = Math.ceil(n / this.cols);
      const x0 = W / 2 - ((this.cols - 1) * (cw + gx)) / 2;
      const y0 = rows > 2 ? 170 : 186;
      const passo = rows > 2 ? Math.floor((420 - y0) / (rows - 1)) : ch + gy;
      this.cards = CONFIG.noivos.map((noivo, i) => {
        const x = x0 + (i % this.cols) * (cw + gx), y = y0 + Math.floor(i / this.cols) * passo;
        const bg = this.add.rectangle(x, y, cw, rows > 2 ? passo - 8 : ch, 0x2a2140).setStrokeStyle(3, 0x5a4a80);
        const r = retrato(this, i, rows > 2 ? 40 : 64);
        const img = this.add.image(x - 52, y + 4, r.key).setScale(r.scale);
        const nome = txt(this, x + 30, y - 30, noivo.nome.toUpperCase(), 11, '#ffd6e6', { pixel: true }).setOrigin(0.5);
        const esposa = txt(this, x + 30, y - 8, noivo.esposa ? '♥ ' + noivo.esposa : '', 22, '#d0c8e8').setOrigin(0.5);
        for (const o of [nome, esposa]) if (o.width > 124) o.setScale(124 / o.width); // nome comprido cabe no cartão
        const tag = txt(this, x + 30, y + 26, '', 11, '#1a1426', { pixel: true, padding: { x: 6, y: 4 } }).setOrigin(0.5);
        bg.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.trocar(null, i));
        return { bg, img, nome, esposa, tag, x, y, w: cw, h: bg.height };
      });

      // botão de começar (o cursor chega nele descendo da última linha)
      this.btnY = Math.min(468, this.cards[n - 1].y + this.cards[n - 1].h / 2 + 34);
      this.btn = txt(this, W / 2, this.btnY, 'COMEÇAR!', 16, '#1a1426', { pixel: true, backgroundColor: '#9ee6a0', padding: { x: 16, y: 8 } }).setOrigin(0.5)
        .setInteractive({ useHandCursor: true }).on('pointerdown', () => this.confirmar());
      this.molduras = [0, 1].map((t) => this.add.rectangle(0, 0, 10, 10).setStrokeStyle(5, G.hexToInt(COR(t))).setFillStyle(0, 0));
      this.msg = txt(this, W / 2, 496, '', 24, '#fff27a').setOrigin(0.5);
      this.avisoEquilibrio = false;
      // aqui o Enter é o A do time da direita (troca o marido): a dica diz quais teclas começam
      txt(this, W / 2, 524, 'A: trocar  •  Y: sortear times parelhos  •  Start ou COMEÇAR!: começar  •  B: voltar', 22, '#8a80a8').setOrigin(0.5);
      this.since = this.time.now + (data && data.pronta ? 900 : 300); // times prontos: os cursores já estão no COMEÇAR!, dá tempo de ver
      this.atualizar();
      Music.play(this, 'musica_titulo');
    }

    // A no marido i: passa para o próximo destino (t = time que apertou, para vibrar)
    trocar(t, i) {
      if (this.leaving) return;
      const k = ORDEM.indexOf(this.esc[i]);
      this.esc[i] = ORDEM[(k + 1) % ORDEM.length];
      Escalacao.ultimo = this.esc.slice();
      if (t != null) Input.rumble(t, 80, 0.4);
      if (this.cache.audio.exists('sfx_magia') && G.somLivre(this)) this.sound.play('sfx_magia', { volume: 0.3 });
      const c = this.cards[i];
      this.tweens.killTweensOf(c.tag);
      c.tag.setScale(1);
      this.tweens.add({ targets: c.tag, scale: 1.2, duration: 90, yoyo: true });
      this.msg.setText('');
      this.atualizar();
    }

    confirmar() {
      if (this.leaving) return;
      const [a, b] = Escalacao.contar(this.esc);
      if (!a || !b) { this.msg.setText(`O ${NOME(a ? 1 : 0)} está sem maridos! Ponha pelo menos um.`); this.avisoEquilibrio = false; return; }
      this.leaving = true;
      Escalacao.ultimo = this.esc.slice();
      Scenes.startMatch(this, this.esc.slice());
    }

    voltar() {
      this.leaving = true;
      Escalacao.ultimo = this.esc.slice();
      this.scene.start('times', {}); // sem os dados, o Phaser repetiria os do último torneio
    }
    // Y: outra divisão parelha ao acaso
    sortear() {
      this.esc = Times.sortear(false, this.esc);
      Escalacao.ultimo = this.esc.slice();
      if (this.cache.audio.exists('sfx_magia') && G.somLivre(this)) this.sound.play('sfx_magia', { volume: 0.3 });
      this.msg.setText('');
      this.atualizar();
    }

    atualizar() {
      const [a, b] = Escalacao.contar(this.esc);
      const trab = Escalacao.trabalho(this.esc);
      const minutos = trab.map((s) => Math.round(s / 60)); // o aviso usa os mesmos números que a tela mostra
      [a, b].forEach((q, t) => this.contagem[t].setText(`${NOME(t)}: ${q} ${q === 1 ? 'marido' : 'maridos'}` + (q ? `, cerca de ${minutos[t]} min` : ''))
        .setColor(q ? COR(t) : '#ff6060'));
      // aviso de equilíbrio (some sozinho quando a escalação se equilibra; os outros avisos ficam)
      if (this.msg.text && !this.avisoEquilibrio) return this.desenhar();
      let aviso = '';
      if (a && b && Math.abs(a - b) > 1) aviso = 'Um time está com bem mais maridos: a partida dele fica mais longa.';
      // a chance medida já conta o tempo e as ajudas: vale antes do aviso de trabalho
      else if (Escalacao.desigual(this.esc) != null) {
        const v = Escalacao.desigual(this.esc), t = v > 50 ? 0 : 1;
        aviso = `Times desiguais: ${NOME(t)} venceria umas ${Math.round((t ? 100 - v : v) / 10)} em cada 10 partidas. Y: sortear times parelhos.`;
      }
      else if (a && b && Math.abs(trab[0] - trab[1]) >= AVISO_S) {
        const t = trab[0] > trab[1] ? 0 : 1, dif = Math.abs(minutos[0] - minutos[1]);
        const sug = Escalacao.sugestao(this.esc);
        aviso = `${NOME(t)}: ` + (dif ? `cerca de ${dif} min a mais de trabalho.` : 'um pouco mais de trabalho.') + (sug
          ? ` Para equilibrar: troquem ${CONFIG.noivos[sug[0]].nome} e ${CONFIG.noivos[sug[1]].nome}.`
          : Maze.AJUDA.ADIANTO > 0 ? ' As ajudas chegam antes para ele.' : '');
      }
      this.msg.setText(aviso);
      this.avisoEquilibrio = !!aviso;
      this.desenhar();
    }

    desenhar() {
      this.cards.forEach((c, i) => {
        const v = this.esc[i];
        const fora = v === 0;
        const cor = fora ? '#606070' : v == null ? '#ffd6e6' : COR(v - 1);
        c.bg.setFillStyle(fora ? 0x16111f : 0x2a2140).setStrokeStyle(3, G.hexToInt(cor));
        c.img.setAlpha(fora ? 0.35 : 1);
        c.nome.setAlpha(fora ? 0.5 : 1);
        c.esposa.setAlpha(fora ? 0.5 : 1);
        c.tag.setText(Escalacao.rotulo(v)).setBackgroundColor(cor);
      });
      this.molduras.forEach((m, t) => {
        const i = this.cur[t];
        if (i >= this.n) { m.setPosition(W / 2 + (t === 0 ? -3 : 3), this.btnY).setSize(this.btn.width + 16, this.btn.height + 12); return; }
        const c = this.cards[i];
        m.setPosition(c.x + (t === 0 ? -3 : 3), c.y).setSize(c.w + 10, c.h + 10);
      });
      // Phaser não recentraliza o contorno ao mudar o tamanho: refaz a origem
      this.molduras.forEach((m) => m.setOrigin(0.5).updateDisplayOrigin());
    }

    mover(t, dir) {
      const n = this.n, cols = this.cols;
      let i = this.cur[t];
      if (i >= n) { // no botão
        if (dir === 'up') i = this.ultimaColuna[t] != null ? this.ultimaColuna[t] : n - 1;
      } else if (dir === 'left') i = Math.max(0, i - 1);
      else if (dir === 'right') i = Math.min(n - 1, i + 1);
      else if (dir === 'up') i = i - cols >= 0 ? i - cols : i;
      else if (dir === 'down') {
        if (i + cols < n) i += cols;
        else if (Math.floor(i / cols) < Math.floor((n - 1) / cols)) i = n - 1; // linha de baixo incompleta
        else { this.ultimaColuna[t] = i; i = n; } // da última linha, desce para o botão
      }
      this.cur[t] = i;
      this.atualizar();
    }

    update(time) {
      if (this.leaving || time < this.since) return;
      if (Input.anyJustDown('b') || Input.keyTapped('Escape')) { this.voltar(); return; }
      if (Input.anyJustDown('start')) { this.confirmar(); return; }
      if (Input.anyJustDown('y') || Input.keyTapped('KeyY')) { this.sortear(); return; }
      for (const t of [0, 1]) {
        const inp = Input.teams[t];
        for (const d of ['up', 'down', 'left', 'right']) if (inp.menu(d, time)) this.mover(t, d);
        if (inp.justDown('a')) {
          if (this.cur[t] >= this.n) { this.confirmar(); return; }
          this.trocar(t, this.cur[t]);
        }
      }
    }
  }

  window.EscalacaoScene = Escalar;
})();
