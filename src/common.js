// Coisas compartilhadas: tamanhos de tela, estilos de texto, caixas no estilo Game Boy Color.
(function () {
  // Modo solo (celular): uma noiva só, tela do tamanho de uma metade.
  const SOLO = !!window.SOLO;
  const HALF = 478;
  const GAP = SOLO ? 0 : 4;
  const W = SOLO ? HALF : 960, H = 540;
  const ZOOM = 3;
  const TILE = 16;

  const FONT_TITLE = '"Press Start 2P"';
  const FONT_TEXT = 'VT323';

  // efeito sonoro só toca com o som liberado: com o navegador bloqueando (antes do primeiro clique ou
  // tecla; botão de controle não conta) ou com a janela sem foco, o efeito ficaria preso e tocaria
  // junto com todos os outros quando o som voltasse
  function somLivre(scene) {
    const s = scene.sound;
    return !s.locked && (!s.context || s.context.state === 'running');
  }

  function txt(scene, x, y, s, size, color, opts) {
    const st = Object.assign({
      fontFamily: size === 'title' || (opts && opts.pixel) ? FONT_TITLE : FONT_TEXT,
      fontSize: (typeof size === 'number' ? size : 16) + 'px',
      color: color || '#202030',
      resolution: 2,
    }, opts || {});
    delete st.pixel;
    return scene.add.text(x, y, s, st);
  }

  // Caixa branca com borda dupla, como os diálogos dos jogos de Game Boy Color.
  function box(scene, x, y, w, h, fill) {
    const g = scene.add.graphics();
    g.fillStyle(0x202030, 1).fillRoundedRect(x, y, w, h, 8);
    g.fillStyle(fill == null ? 0xf8f8f0 : fill, 1).fillRoundedRect(x + 3, y + 3, w - 6, h - 6, 6);
    g.lineStyle(2, 0x6878a8, 1).strokeRoundedRect(x + 7, y + 7, w - 14, h - 14, 4);
    return g;
  }

  function hexToInt(hex) { return parseInt(hex.replace('#', ''), 16); }

  // Barra de vida (verde -> amarelo -> vermelho)
  class Bar {
    constructor(scene, x, y, w, label) {
      this.scene = scene; this.x = x; this.y = y; this.w = w; this.value = 1;
      this.g = scene.add.graphics();
      this.label = txt(scene, x - 4, y - 8, label, 9, '#f0a020', { pixel: true, stroke: '#202030', strokeThickness: 3 }).setOrigin(1, 0);
      this.draw();
    }
    draw() {
      const { g, x, y, w } = this;
      g.clear();
      g.fillStyle(0x202030, 1).fillRoundedRect(x - 2, y - 4, w + 4, 10, 4);
      g.fillStyle(0x505060, 1).fillRect(x, y - 2, w, 6);
      const v = Math.max(0, this.value);
      const color = v > 0.5 ? 0x40d060 : v > 0.2 ? 0xf0c020 : 0xe84050;
      g.fillStyle(color, 1).fillRect(x, y - 2, Math.round(w * v), 6);
    }
    set(v, animate) {
      if (!animate) { this.value = v; this.draw(); return Promise.resolve(); }
      return new Promise((res) => {
        this.scene.tweens.addCounter({
          from: this.value, to: v, duration: 600,
          onUpdate: (tw) => { this.value = tw.getValue(); this.draw(); },
          onComplete: () => res(),
        });
      });
    }
    destroy() { this.g.destroy(); this.label.destroy(); }
  }

  function wait(scene, ms) { return new Promise((r) => scene.time.delayedCall(ms, r)); }

  function fmtTime(ms) {
    const s = Math.floor(ms / 1000);
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  // Aparência de um noivo: boneco no labirinto + retrato na aventura/luta.
  // CONFIG.noivos[i].boneco: 'eu' (boneco personalizado) ou 1 a 6 (bonecos prontos).
  function groomLook(scene, idx) {
    const n = CONFIG.noivos[idx] || {};
    const b = n.boneco;
    let walkTex = 'noivos_mundo', base = (idx % 6) * 10, portrait = 'noivo_' + (idx % 4);
    if (typeof b === 'number') { base = ((b - 1) % 6) * 10; portrait = 'noivo_' + ((b - 1) % 4); }
    else if (b && scene.textures.exists('noivo_' + b + '_mundo')) { walkTex = 'noivo_' + b + '_mundo'; base = 0; portrait = 'noivo_' + b; }
    let scale = 3.4;
    if (scene.textures.exists(portrait)) scale = 3.4 * 32 / (scene.textures.get(portrait).getSourceImage().width || 32); // retratos maiores ficam do mesmo tamanho na tela
    if (scene.textures.exists('noivoimg_' + idx)) { portrait = 'noivoimg_' + idx; scale = 2.3; }
    // rosto desenhado: o retrato dele (64 x 64) vale mais que a foto reduzida
    const R = n.visual && window.Rostos && window.Rostos[n.visual.rosto];
    if (R) { portrait = 'noivo_' + b; scale = 2; }
    // esc: leva o boneco do mapa (16 ou 24 px por quadro) para o tamanho de um de 16
    const q = scene.textures.exists(walkTex) ? scene.textures.getFrame(walkTex, base) : null;
    return { walkTex, base, portrait, scale, desenhado: !!R, esc: 16 / ((q && q.width) || 16) };
  }

  // Quem pausou: o time cujo Start acabou de apertar. Esc do teclado, o botão do celular ou os dois
  // Start juntos: ninguém em particular (null), e aí os dois decidem. Só o time que pausou escolhe na
  // pausa: o outro, ainda apertando os botões do jogo, fechava a pausa ou saía sem querer.
  function quemPausou() {
    if (SOLO || Input.keyTapped('Escape')) return null;
    const st = [0, 1].filter((t) => Input.teams[t].justDown('start'));
    return st.length === 1 ? st[0] : null;
  }

  // Os times que leem um menu de quem (null = os dois). Se o controle de quem decide sumir, os dois
  // voltam a decidir, para ninguém ficar trancado (m.comPad: ele tinha controle ao abrir o menu)
  function timesDoMenu(m) {
    if (m.comPad === undefined) m.comPad = m.quem != null && !!Input.padFor(m.quem);
    if (m.quem != null && m.comPad && !Input.padFor(m.quem)) m.quem = null;
    return m.quem == null ? Input.teams : [Input.teams[m.quem]];
  }

  window.G = { SOLO, groomLook, W, H, GAP, HALF, ZOOM, TILE, FONT_TITLE, FONT_TEXT, txt, box, Bar, wait, fmtTime, hexToInt, somLivre, quemPausou, timesDoMenu };
})();
