// Lutadores do Ringue: o mesmo visual de cada marido (visual: {...}, o de src/bonecos.js) desenhado
// de lado, como personagem de jogo de luta 16 bits, pixel a pixel, na hora.
//
// Cada quadro tem 104 x 130 (aparece 2x maior), o lutador olha para a direita (o jogo espelha), com os
// pés na última linha e o centro do corpo em x = 52 parado. São 37 quadros, da esquerda para a direita,
// na ordem de POSES. O corpo é um esqueleto (quadril, peito, mãos, pés; cotovelos e joelhos saem por
// cinemática inversa) vestido com tubos sombreados e visto em três quartos, como a cabeça.
// A cabeça é o rosto desenhado do marido (visual.rosto, em src/rostos.js, com 5 expressões) ou, para
// quem não tem, um molde de pixels com cabelo, barba, óculos e chapéu do visual, no dobro do tamanho.
// Cada peça ganha contorno escuro próprio, para ler bem de longe.
//
// Funciona no navegador (window.Lutadores, depois de src/bonecos.js) e no node (require).
(function (root) {
  const B = root.Bonecos || (typeof require === 'function' ? (require('./rostos.js'), require('./bonecos-mundo.js'), require('./bonecos.js'), root.Bonecos) : null);

  const QUADRO = { w: 104, h: 130 };
  // as poses estão em 64 x 80: E as leva para o quadro (TOPO: folga em cima, para cabelo e pulo)
  const E = 1.5, TOPO = 10, LADO = (QUADRO.w - 64 * E) / 2; // LADO: folga dos lados, para o punho e o pé esticados
  const POSES = {
    parado: [0, 1, 2, 3], andar: [4, 5, 6, 7], agachado: 8, preparo: 9, subindo: 10, alto: 11, caindo: 12,
    defesa: 13, defesaBaixa: 14, socoPrep: 15, soco: 16, chutePrep: 17, chute: 18, socoBaixo: 19, rasteira: 20,
    socoAr: 21, chuteAr: 22, lancar: 23, subida: 24, investida: 25, super: 26, agarra: 27, joga: 28,
    atingido: 29, atingidoBaixo: 30, voando: 31, deitado: 32, levantando: 33, vitoria: [34, 35], derrota: 36,
  };
  const TOTAL = 37;

  // ---------------------------------------------------------------- cores
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
  const misturar = (c, alvo, t) => [0, 1, 2].map((i) => Math.round(c[i] + (alvo[i] - c[i]) * t)).concat(255);
  const SOMBRA = [40, 28, 64], LUZ = [255, 246, 222];
  const sombra = (c, t) => misturar(c, SOMBRA, t);
  const luz = (c, t) => misturar(c, LUZ, t);
  // 5 tons: brilho, claro, base, sombra, sombra funda
  const tons = (c) => [luz(c, 0.42), luz(c, 0.18), c, sombra(c, 0.3), sombra(c, 0.55)];
  // a pele escurece para o quente, como nos retratos (com a sombra azulada da roupa ela fica cinza)
  const vezes = (c, k) => [0, 1, 2].map((i) => Math.min(255, Math.round(c[i] * k[i]))).concat(255);
  const tonsPele = (c) => [luz(c, 0.45), luz(c, 0.2), c, vezes(c, [0.87, 0.74, 0.66]), vezes(c, [0.68, 0.5, 0.42])];
  const CONTORNO = (B && B.CONTORNO) || [24, 20, 36, 255];
  const BRANCO = [246, 244, 238, 255], OLHO = [30, 22, 34, 255], BOCA = [128, 44, 50, 255], BOCA_ABERTA = [70, 22, 34, 255];
  const CINTO = [72, 50, 38, 255];

  function normalizar(v) {
    if (B && B.normalizar) return B.normalizar(v);
    return Object.assign({ pele: '#f0c4a6', cabelo: 'curto', corCabelo: '#4a3426', barba: 'nenhuma', corBarba: '#4a3426', oculos: 'nenhum', chapeu: 'nenhum', corChapeu: '#d04848', roupa: 'camiseta', corRoupa: '#3a6ab0', corRoupa2: '#f4f0e8', corCalca: '#3e4a6c', corpo: 'normal', corrente: false, mecha: false, rosto: 'pecas', calca: 'comprida', pes: 'sapato', tatuagem: false }, v && typeof v === 'object' ? v : {});
  }

  function cores(v) {
    return {
      pele: tonsPele(hex(v.rosto !== 'pecas' && root.Rostos && root.Rostos[v.rosto] ? root.Rostos[v.rosto].pele : v.pele)), cab: tons(hex(v.corCabelo)), bar: tons(hex(v.corBarba)), rou: tons(hex(v.corRoupa)),
      rou2: tons(hex(v.corRoupa2)), cal: tons(hex(v.corCalca)), cha: tons(hex(v.corChapeu)),
      sap: tons([74, 50, 38, 255]), ten: tons([232, 230, 226, 255]), bra: tons(BRANCO), ver: tons([170, 46, 54, 255]), cin: tons([184, 180, 176, 255]),
      cor: tons([214, 196, 120, 255]), cinto: tons(CINTO),
    };
  }

  // ---------------------------------------------------------------- tela e vetores
  const tela = (w, h) => ({ w, h, d: new Uint8ClampedArray(w * h * 4) });
  function ponto(t, x, y, c) {
    if (x < 0 || y < 0 || x >= t.w || y >= t.h || !c) return;
    const i = (y * t.w + x) * 4;
    t.d[i] = c[0]; t.d[i + 1] = c[1]; t.d[i + 2] = c[2]; t.d[i + 3] = 255;
  }
  const cheio = (t, x, y) => x >= 0 && y >= 0 && x < t.w && y < t.h && t.d[(y * t.w + x) * 4 + 3] > 0;
  const soma = (a, b, k) => [a[0] + b[0] * (k == null ? 1 : k), a[1] + b[1] * (k == null ? 1 : k)];
  const norm = (a) => { const n = Math.hypot(a[0], a[1]) || 1; return [a[0] / n, a[1] / n]; };
  const L = norm([0.55, -0.85]); // luz: de cima e da frente

  // cola uma camada na outra: primeiro o contorno em volta da peça, depois a peça
  // (jaTem: o rosto desenhado já traz contorno em quase toda a volta; só completa onde falta)
  function colar(q, c, jaTem) {
    const vale = (x, y) => {
      if (!cheio(c, x, y)) return false;
      if (!jaTem) return true;
      const i = (y * c.w + x) * 4;
      return Math.max(c.d[i], c.d[i + 1], c.d[i + 2]) > 44;
    };
    for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) {
      if (cheio(c, x, y)) continue;
      if (vale(x + 1, y) || vale(x - 1, y) || vale(x, y + 1) || vale(x, y - 1)) ponto(q, x, y, CONTORNO);
    }
    for (let i = 0; i < c.d.length; i += 4) if (c.d[i + 3]) { q.d[i] = c.d[i]; q.d[i + 1] = c.d[i + 1]; q.d[i + 2] = c.d[i + 2]; q.d[i + 3] = 255; }
  }

  // tubos: segmentos com raio variável; cor(info) decide o pixel (info traz o segmento, a posição
  // ao longo dele, a borda e a direção da superfície em relação à luz)
  function tubos(t, segs, cor) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const s of segs) {
      const r = Math.max(s.r0, s.r1) + 1;
      x0 = Math.min(x0, s.a[0] - r, s.b[0] - r); x1 = Math.max(x1, s.a[0] + r, s.b[0] + r);
      y0 = Math.min(y0, s.a[1] - r, s.b[1] - r); y1 = Math.max(y1, s.a[1] + r, s.b[1] + r);
    }
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(t.h - 1, Math.ceil(y1)); y++) {
      for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(t.w - 1, Math.ceil(x1)); x++) {
        let melhor = null;
        segs.forEach((s, i) => {
          const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], len2 = dx * dx + dy * dy;
          let u = len2 ? ((x - s.a[0]) * dx + (y - s.a[1]) * dy) / len2 : 0;
          u = Math.max(0, Math.min(1, u));
          const cx = s.a[0] + dx * u, cy = s.a[1] + dy * u, px = x - cx, py = y - cy;
          const dist = Math.hypot(px, py), r = s.r0 + (s.r1 - s.r0) * u, e = r - dist;
          if (e < 0 || (melhor && e <= melhor.e)) return;
          const len = Math.sqrt(len2);
          const ax = len ? dx / len : 0, ay = len ? dy / len : 1;
          const n = dist > 0.01 ? [px / dist, py / dist] : [0, 0];
          melhor = { i, u, s: u * len, len, e, r, d: n[0] * L[0] + n[1] * L[1], lat: px * ay - py * ax, x, y, seg: s };
        });
        if (melhor) ponto(t, x, y, cor(melhor));
      }
    }
  }
  // tom de um tubo conforme a luz
  function tom(T, inf) {
    if (inf.d > 0.72 && inf.e < 1.4 && inf.r >= 4) return T[0];
    if (inf.d > 0.3 && inf.e < 2.6) return T[1];
    if (inf.d < -0.55 && inf.e < 1.9) return T[4];
    if (inf.d < -0.12 && inf.e < inf.r * 0.72) return T[3];
    return T[2];
  }

  // cinemática inversa: junta (cotovelo ou joelho) entre a e c, do lado de pref
  function ik(a, c, l1, l2, pref) {
    let dx = c[0] - a[0], dy = c[1] - a[1], d = Math.hypot(dx, dy);
    if (d < 0.01) { dx = 0; dy = 1; d = 0.01; }
    const max = l1 + l2 - 0.05, min = Math.abs(l1 - l2) + 1;
    if (d > max) { c = [a[0] + (dx / d) * max, a[1] + (dy / d) * max]; d = max; }
    if (d < min) { c = [a[0] + (dx / d) * min, a[1] + (dy / d) * min]; d = min; }
    const ang = Math.atan2(dy, dx), k = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    const j1 = [a[0] + l1 * Math.cos(ang + k), a[1] + l1 * Math.sin(ang + k)];
    const j2 = [a[0] + l1 * Math.cos(ang - k), a[1] + l1 * Math.sin(ang - k)];
    const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    const dot = (j) => (j[0] - m[0]) * pref[0] + (j[1] - m[1]) * pref[1];
    return { j: dot(j1) >= dot(j2) ? j1 : j2, c };
  }

  // ---------------------------------------------------------------- cabeça (molde de lado)
  // linhas do crânio: [y, x inicial, x final]; o rosto olha para a direita; centro em (10, 9)
  const CRANIO = [[3, 7, 11], [4, 5, 13], [5, 4, 14], [6, 4, 15], [7, 4, 15], [8, 4, 15], [9, 4, 16], [10, 4, 16],
    [11, 5, 15], [12, 5, 15], [13, 6, 15], [14, 7, 15], [15, 9, 14]];
  const CENTRO = [10, 9];
  const NA_CABECA = new Set();
  CRANIO.forEach(([y, a, b]) => { for (let x = a; x <= b; x++) NA_CABECA.add(x + ',' + y); });
  const M = (x, y) => NA_CABECA.has(x + ',' + y);

  function cabeca(v, expr) {
    const g = new Map(); // "x,y" -> letra
    const pos = (x, y, l) => g.set(x + ',' + y, l);
    const tem = (x, y) => g.has(x + ',' + y);
    // pele com luz na testa e sombra atrás e embaixo
    for (const k of NA_CABECA) {
      const [x, y] = k.split(',').map(Number);
      let l = 's';
      if ((x >= 12 && y >= 4 && y <= 6) || (x === 16 && y === 9)) l = 'L';
      if (x <= 5 || (y >= 13 && x <= 9) || y === 15 || (x === 6 && y >= 11)) l = 'S';
      if ((x === 4 && y >= 9) || (y === 14 && x <= 8) || (y === 15 && x <= 10)) l = 'X';
      pos(x, y, l);
    }
    pos(15, 11, 'S'); pos(14, 14, 'S'); pos(13, 15, 'S');
    // orelha
    pos(8, 8, 'S'); pos(8, 9, 'X'); pos(8, 10, 'S'); pos(9, 8, 's'); pos(9, 9, 'S'); pos(9, 10, 's'); pos(7, 9, 'S');

    // cabelo
    const cab = new Set();
    const ch = (x, y) => cab.add(x + ',' + y);
    const capa = (x, y) => M(x, y) && (y <= 4 || (x <= 11 && y <= 5) || (x <= 9 && y <= 7) || (x <= 7 && y <= 11) || (x <= 5 && y <= 12) || (x === 10 && y <= 7));
    const casca = (n, lim) => {
      for (let y = -4; y <= 16; y++) for (let x = -3; x <= 18; x++) {
        if (M(x, y) || !lim(x, y)) continue;
        let d = 99;
        for (const k of NA_CABECA) { const [a, b] = k.split(',').map(Number); d = Math.min(d, Math.max(Math.abs(a - x), Math.abs(b - y)) + (Math.abs(a - x) && Math.abs(b - y) ? 0.4 : 0)); }
        if (d <= n) ch(x, y);
      }
    };
    const todos = (f) => { for (let y = -2; y <= 9; y++) for (let x = 3; x <= 16; x++) if (f(x, y)) ch(x, y); };
    const cachos = (raio, r, a0, a1, passo) => {
      for (let a = a0; a <= a1; a += passo) {
        const cx = 9.6 + raio * Math.cos((a * Math.PI) / 180), cy = 7.5 + raio * Math.sin((a * Math.PI) / 180);
        for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
          if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r && !(x >= 12 && y >= 6) && !(x >= 7 && x <= 9 && y >= 8 && y <= 10)) ch(x, y);
        }
      }
    };
    const estilo = v.cabelo;
    if (estilo !== 'careca') todos(capa);
    if (estilo === 'curto') casca(1, (x, y) => (y <= 6 && x <= 14) || (x <= 5 && y <= 11));
    if (estilo === 'ondulado') {
      casca(1.5, (x, y) => (y <= 6 && x <= 15) || (x <= 5 && y <= 12));
      for (const [x, y] of [[13, 5], [14, 5], [12, 5]]) ch(x, y);
    }
    if (estilo === 'cacheado') { cachos(6.4, 2.3, 140, 330, 24); casca(1, (x, y) => y <= 6 || x <= 5); }
    if (estilo === 'volumoso') { cachos(7.4, 3.1, 130, 340, 21); casca(2, (x, y) => y <= 7 || x <= 6); }
    if (estilo === 'liso') {
      casca(1, (x, y) => (y <= 6 && x <= 15) || (x <= 5 && y <= 13));
      for (const [x, y] of [[11, 5], [12, 5], [13, 5], [14, 5], [15, 5], [12, 6], [13, 6], [15, 6], [16, 6], [5, 13], [4, 13]]) ch(x, y);
    }
    if (estilo === 'medio') {
      casca(1.4, (x, y) => (y <= 6 && x <= 15) || (x <= 6 && y <= 16));
      for (let y = 6; y <= 15; y++) for (let x = 3; x <= 7; x++) if (x >= 3 + (y > 13 ? 1 : 0)) ch(x, y);
      for (const [x, y] of [[12, 5], [13, 5], [14, 5], [15, 6], [14, 6]]) ch(x, y);
    }
    if (estilo === 'raspado') { cab.clear(); todos((x, y) => M(x, y) && (y <= 4 || (x <= 9 && y <= 6) || (x <= 6 && y <= 10))); }
    // luz e sombra do cabelo
    const eCab = (x, y) => cab.has(x + ',' + y);
    let xMax = -99;
    for (const k of cab) xMax = Math.max(xMax, +k.split(',')[0]);
    for (const k of cab) {
      const [x, y] = k.split(',').map(Number);
      let l = 'H';
      if (!eCab(x, y - 1) && x >= 6) l = 'k';
      else if (!eCab(x, y - 1) || (!eCab(x - 1, y - 1) && x >= 8 && y <= 2)) l = 'H';
      if (!eCab(x, y + 1) || x <= 3 || (!eCab(x - 1, y) && y >= 4)) l = 'h';
      if ((estilo === 'cacheado' || estilo === 'volumoso' || estilo === 'ondulado') && (x * 7 + y * 3) % 5 === 0 && l === 'H') l = 'h';
      if ((estilo === 'cacheado' || estilo === 'volumoso') && (x * 3 + y * 5) % 7 === 0 && l === 'H') l = 'k';
      if (estilo === 'raspado') l = (x + y) % 2 ? 'H' : 'h';
      if (estilo === 'liso' && l === 'H' && y <= 2 && x >= 6) l = 'k';
      if (v.mecha && x >= xMax - 3 && y <= 6 && (x - y) >= xMax - 7) l = 'g';
      pos(x, y, l);
    }
    if (estilo === 'careca') { pos(9, 4, 'W'); pos(10, 4, 'W'); pos(11, 5, 'L'); pos(8, 5, 'L'); }

    // barba
    const bb = (x, y) => pos(x, y, 'b');
    if (v.barba === 'bigode' || v.barba === 'cavanhaque') { for (let x = 12; x <= 15; x++) bb(x, 12); bb(15, 11); bb(12, 13); }
    if (v.barba === 'cavanhaque') { for (let y = 14; y <= 16; y++) for (let x = 11; x <= 14; x++) if (y < 16 || x <= 13) bb(x, y); }
    if (v.barba === 'curta' || v.barba === 'cheia') {
      for (const k of NA_CABECA) {
        const [x, y] = k.split(',').map(Number);
        if ((y >= 11 && x >= 8) || (x >= 9 && x <= 10 && y >= 7 && !(x === 9 && y <= 10)) || (x === 11 && y >= 10)) bb(x, y);
      }
      if (v.barba === 'cheia') {
        for (let x = 8; x <= 14; x++) bb(x, 16);
        for (let x = 9; x <= 13; x++) bb(x, 17);
        bb(7, 13); bb(7, 14); bb(8, 15); bb(10, 18); bb(11, 18);
      }
      bb(15, 11); bb(16, 11);
    }
    // sombra e brilho da barba
    for (const [k, l] of [...g]) {
      if (l !== 'b') continue;
      const [x, y] = k.split(',').map(Number);
      const abaixo = g.get(x + ',' + (y + 1));
      if (abaixo !== 'b' || x <= 9) pos(x, y, 'B');
      else if ((x * 3 + y * 2) % 7 === 0) pos(x, y, 'n');
    }
    // olho e sobrancelha
    const sob = v.cabelo === 'careca' || v.cabelo === 'raspado' ? 'B' : 'h';
    const brow = (pts) => pts.forEach(([x, y]) => pos(x, y, sob === 'B' && v.barba === 'nenhuma' ? 'h' : sob));
    if (expr === 'feliz') {
      brow([[12, 5], [13, 5], [14, 5]]);
      pos(13, 8, 'e'); pos(14, 7, 'e'); pos(15, 8, 'e');
    } else if (expr === 'dor') {
      brow([[12, 6], [13, 5], [14, 5], [15, 6]]);
      pos(14, 7, 'e'); pos(13, 8, 'e'); pos(14, 9, 'e');
    } else if (expr === 'cansado') {
      brow([[12, 5], [13, 5], [14, 6]]);
      pos(13, 8, 'e'); pos(14, 8, 'e'); pos(13, 7, 'S'); pos(14, 7, 'S');
    } else {
      brow(expr === 'grito' ? [[12, 5], [13, 5], [14, 6], [15, 6], [15, 7]] : [[12, 5], [13, 5], [14, 6], [15, 6]]);
      pos(13, 7, 'w'); pos(13, 8, 'w'); pos(14, 7, 'e'); pos(14, 8, 'e');
    }
    // boca
    if (expr === 'grito' || expr === 'dor') { pos(13, 13, 'm'); pos(14, 13, 'q'); pos(15, 13, 'q'); pos(14, 14, 'q'); pos(13, 14, 'm'); if (expr === 'grito') pos(15, 12, 'w'); }
    else if (expr === 'cansado') { pos(14, 13, 'q'); pos(14, 14, 'q'); }
    else if (expr === 'feliz') { pos(13, 13, 'q'); pos(14, 13, 'w'); pos(15, 13, 'w'); pos(15, 12, 'm'); }
    else { pos(14, 13, 'm'); pos(15, 13, 'm'); }

    // óculos
    if (v.oculos !== 'nenhum') {
      for (let x = 8; x <= 11; x++) pos(x, 7, 'o');
      if (v.oculos === 'quadrado') {
        for (let x = 12; x <= 16; x++) { pos(x, 6, 'o'); pos(x, 9, 'o'); }
        pos(12, 7, 'o'); pos(12, 8, 'o'); pos(16, 7, 'o'); pos(16, 8, 'o');
        pos(13, 7, 'l'); pos(15, 7, 'l'); pos(13, 8, 'l'); pos(15, 8, 'l');
      }
      if (v.oculos === 'redondo') {
        for (const [x, y] of [[13, 6], [14, 6], [12, 7], [15, 7], [16, 7], [12, 8], [15, 8], [16, 8], [13, 9], [14, 9]]) pos(x, y, 'o');
        pos(13, 7, 'l'); pos(13, 8, 'l');
      }
      if (v.oculos === 'escuro') {
        for (let x = 12; x <= 16; x++) { pos(x, 7, 'o'); pos(x, 8, 'o'); }
        pos(13, 9, 'o'); pos(14, 9, 'o'); pos(15, 9, 'o'); pos(14, 7, 'W'); pos(15, 7, 'l');
      }
    }

    // chapéu
    const cc = (x, y, l) => pos(x, y, l || 'c');
    const elip = (cx, cy, rx, ry, f) => {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) f(x, y);
      }
    };
    if (v.chapeu === 'bone') {
      elip(9.6, 4.6, 7, 5, (x, y) => { if (y <= 4) cc(x, y, y <= 0 && x <= 11 ? 'Q' : x <= 4 ? 'C' : 'c'); });
      for (let x = 3; x <= 15; x++) cc(x, 5, 'C');
      for (let x = 14; x <= 20; x++) cc(x, 5, x >= 19 ? 'C' : 'c');
      for (let x = 15; x <= 20; x++) cc(x, 6, 'C');
      cc(9, -1, 'C');
    }
    if (v.chapeu === 'gorro') {
      elip(9.6, 5, 7.4, 6.6, (x, y) => { if (y <= 5) cc(x, y, y >= 3 ? ((x % 2) ? 'C' : 'c') : (y <= -1 && x <= 11 ? 'Q' : x <= 4 ? 'C' : 'c')); });
      for (let x = 3; x <= 16; x++) cc(x, 6, x % 2 ? 'C' : 'c');
      elip(8, -3, 1.8, 1.6, (x, y) => cc(x, y, y <= -4 ? 'W' : 'w'));
    }
    if (v.chapeu === 'palha') {
      elip(9.6, 3, 5.6, 4.2, (x, y) => { if (y <= 3) cc(x, y, y <= 0 && x <= 10 ? 'Q' : 'c'); });
      for (let x = 4; x <= 15; x++) cc(x, 3, 'R');
      for (let x = 0; x <= 20; x++) cc(x, 4, x % 3 === 0 ? 'C' : 'c');
      for (let x = 1; x <= 19; x++) cc(x, 5, 'C');
    }
    if (v.chapeu === 'bandana') {
      for (let y = 3; y <= 5; y++) for (let x = 2; x <= 16; x++) if (tem(x, y) || M(x, y) || (y >= 4 && x >= 3)) { if (x <= 16 && (M(x, y) || tem(x, y))) cc(x, y, y === 5 ? 'C' : (y === 4 && x % 3 === 0 ? 'w' : 'c')); }
      for (const [x, y] of [[2, 5], [1, 6], [0, 7], [1, 7], [0, 8], [-1, 9], [2, 6], [1, 8], [3, 6]]) cc(x, y, 'C');
      cc(2, 4, 'c'); cc(3, 4, 'c');
    }
    return g;
  }

  function corCabeca(l, P) {
    switch (l) {
      case 's': return P.pele[2]; case 'L': return P.pele[1]; case 'S': return P.pele[3]; case 'X': return P.pele[4];
      case 'W': return P.pele[0];
      case 'H': return P.cab[2]; case 'k': return P.cab[1]; case 'h': return P.cab[3];
      case 'g': return P.cin[1];
      case 'b': return P.bar[2]; case 'B': return P.bar[3]; case 'n': return P.bar[1];
      case 'e': return OLHO; case 'w': return BRANCO; case 'm': return BOCA; case 'q': return BOCA_ABERTA;
      case 'o': return [24, 20, 28, 255]; case 'l': return [190, 224, 244, 255];
      case 'c': return P.cha[2]; case 'C': return P.cha[3]; case 'Q': return P.cha[1]; case 'R': return P.ver[2];
      default: return null;
    }
  }

  // a cabeça pronta para carimbar: cor(x, y) e o ponto que encaixa no pescoço
  const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  function cabecaDe(v, P, expr) {
    const R = v.rosto !== 'pecas' && root.Rostos && root.Rostos[v.rosto];
    if (R) {
      const linhas = (R.caras[expr] || R.caras.normal).split('/'), pal = R.cores.split(' ').map((c) => hex('#' + c));
      return { cor: (x, y) => (linhas[y] && linhas[y][x] && linhas[y][x] !== '.' ? pal[LETRAS.indexOf(linhas[y][x])] : null), nuca: R.nuca, raio: 40, pronto: true };
    }
    const g = cabeca(v, expr); // por peças: cada pixel do molde vira 2 x 2
    return { cor: (x, y) => { const l = g.get(Math.floor(x / 2) + ',' + Math.floor(y / 2)); return l ? corCabeca(l, P) : null; }, nuca: [CENTRO[0] * 2 - 2, CENTRO[1] * 2 + 11], raio: 44, pronto: false };
  }
  // carimba a cabeça na camada, com a nuca em c e girada de ang (radianos)
  function carimbarCabeca(t, k, c, ang) {
    const cos = Math.cos(ang || 0), sin = Math.sin(ang || 0), cx = Math.round(c[0]), cy = Math.round(c[1]);
    for (let y = Math.max(0, cy - k.raio); y <= Math.min(t.h - 1, cy + k.raio); y++) for (let x = Math.max(0, cx - k.raio); x <= Math.min(t.w - 1, cx + k.raio); x++) {
      const dx = x - cx, dy = y - cy;
      ponto(t, x, y, k.cor(Math.round(dx * cos + dy * sin) + k.nuca[0], Math.round(-dx * sin + dy * cos) + k.nuca[1]));
    }
  }

  // ---------------------------------------------------------------- poses
  // q quadril, p base do pescoço, mF/mT mãos da frente e de trás, pF/pT tornozelos (o sapato fica
  // embaixo e à frente). Opcionais: eF/eT e kF/kT (para onde dobram cotovelos e joelhos), dF/dT
  // (direção do pé), aF/aT ('palma'), c (centro da cabeça), dc (ajuste da cabeça), ang (giro da
  // cabeça), expr (normal, grito, dor, feliz, cansado).
  const GUARDA = { q: [31, 46], p: [33, 23], mF: [50, 28], mT: [46, 23], pF: [44, 74], pT: [19, 74], eF: [-0.3, 1], eT: [-0.2, 1] };
  const mover = (o, dx, dy) => [o[0] + dx, o[1] + dy];
  function respira(k) {
    const dy = [0, 1, 2, 1][k];
    return Object.assign({}, GUARDA, { q: mover(GUARDA.q, 0, dy * 0.5), p: mover(GUARDA.p, 0, dy), mF: mover(GUARDA.mF, 0, dy), mT: mover(GUARDA.mT, 0, dy) });
  }
  function anda(k) {
    const pe = [[[44, 74], [19, 74], 0], [[42, 70], [22, 74], -1], [[39, 74], [26, 71], 0], [[43, 74], [23, 72], -1]][k];
    return Object.assign({}, GUARDA, { pF: pe[0], pT: pe[1], q: mover(GUARDA.q, k === 2 ? 1 : 0, pe[2]), p: mover(GUARDA.p, k === 2 ? 1 : 0, pe[2]), mF: mover(GUARDA.mF, 0, pe[2]), mT: mover(GUARDA.mT, 0, pe[2]) });
  }
  const AGACHA = { q: [29, 58], p: [35, 37], mF: [49, 38], mT: [44, 32], pF: [43, 74], pT: [21, 74], kF: [1, -1], kT: [1, -0.4], eF: [0, 1], eT: [-0.2, 1] };
  const POSE = [
    respira(0), respira(1), respira(2), respira(3),
    anda(0), anda(1), anda(2), anda(3),
    AGACHA,
    { q: [31, 54], p: [35, 32], mF: [46, 37], mT: [41, 33], pF: [43, 74], pT: [20, 74], kF: [1, -1], kT: [1, -0.6] },
    { q: [31, 38], p: [33, 15], mF: [49, 13], mT: [40, 20], pF: [38, 60], pT: [26, 70], kF: [1, -0.6], kT: [0.4, -0.2], dT: [0.6, 0.8], eF: [0.6, 1] },
    { q: [32, 38], p: [35, 18], mF: [45, 36], mT: [41, 33], pF: [40, 50], pT: [33, 52], kF: [1, -1], kT: [1, -1], dF: [0.8, 0.6], dT: [0.8, 0.6] },
    { q: [31, 40], p: [32, 18], mF: [46, 13], mT: [17, 18], pF: [39, 68], pT: [23, 66], kF: [1, -0.4], kT: [1, -0.4], eT: [-0.3, -1], eF: [0.3, 1] },
    { q: [30, 46], p: [31, 23], mF: [42, 12], mT: [44, 19], pF: [42, 74], pT: [18, 74], eF: [1, 0.5], eT: [1, 0.5], dc: [-1, 1] },
    Object.assign({}, AGACHA, { q: [29, 58], p: [33, 38], mF: [43, 27], mT: [45, 32], eF: [1, 0.4], eT: [1, 0.4], dc: [-1, 1] }),
    { q: [30, 46], p: [31, 24], mF: [36, 31], mT: [43, 20], pF: [43, 74], pT: [19, 74], eF: [-1, 0.6], eT: [-0.2, 1] },
    { q: [34, 46], p: [39, 24], mF: [59, 26], mT: [46, 22], pF: [48, 74], pT: [20, 74], eT: [-0.2, 1], eF: [0, 1], expr: 'grito' },
    { q: [30, 46], p: [29, 23], mF: [41, 24], mT: [37, 19], pF: [38, 60], pT: [27, 74], kF: [1, -1], dF: [0.6, 0.8] },
    { q: [27, 45], p: [21, 25], mF: [32, 24], mT: [12, 31], pF: [55, 37], pT: [25, 74], kF: [0, -1], dF: [0.95, -0.3], eT: [0, 1], expr: 'grito' },
    { q: [30, 58], p: [37, 38], mF: [58, 39], mT: [45, 33], pF: [44, 74], pT: [20, 74], kF: [1, -1], kT: [1, -0.4], expr: 'grito' },
    { q: [24, 65], p: [30, 47], mF: [42, 47], mT: [42, 75], pF: [55, 75], pT: [17, 74], kF: [0, -1], kT: [0.5, -1], eT: [1, 0], aT: 'palma', expr: 'grito' },
    { q: [30, 40], p: [34, 18], mF: [55, 37], mT: [39, 13], pF: [38, 58], pT: [24, 62], kF: [1, -0.6], kT: [1, -0.3], dF: [0.7, 0.7], dT: [0.5, 0.9], expr: 'grito' },
    { q: [28, 38], p: [21, 19], mF: [31, 18], mT: [11, 24], pF: [52, 57], pT: [24, 56], kF: [0, -1], kT: [1, -0.3], dF: [0.9, 0.45], dT: [0.6, 0.8], eT: [0, 1], expr: 'grito' },
    { q: [31, 47], p: [37, 25], mF: [56, 30], mT: [55, 25], pF: [45, 74], pT: [17, 74], aF: 'palma', aT: 'palma', expr: 'grito' },
    { q: [33, 40], p: [32, 19], dc: [-2, 0], mF: [48, 3], mT: [25, 33], pF: [40, 60], pT: [28, 72], kF: [1, -0.6], kT: [0.3, -0.1], dT: [0.5, 0.9], dF: [0.7, 0.7], eF: [1, 0], eT: [-1, 0.5], expr: 'grito' },
    { q: [27, 48], p: [40, 32], mF: [47, 39], mT: [33, 41], pF: [42, 74], pT: [11, 74], eF: [1, 0.5], eT: [1, 0.5], kT: [1, 0], dc: [1, 1], expr: 'grito' },
    { q: [31, 50], p: [32, 27], dc: [0, -1], mF: [45, 41], mT: [18, 41], pF: [47, 74], pT: [15, 74], eF: [1, -0.6], eT: [-1, -0.6], expr: 'grito' },
    { q: [32, 46], p: [37, 24], mF: [53, 28], mT: [50, 23], pF: [44, 74], pT: [20, 74], aF: 'palma', aT: 'palma' },
    { frenteAtras: true, q: [30, 46], p: [27, 24], mF: [24, 5], mT: [19, 8], pF: [43, 74], pT: [19, 74], eF: [1, -0.3], eT: [1, -0.3], dc: [-1, 1], expr: 'grito' },
    { q: [29, 46], p: [24, 25], mF: [35, 35], mT: [13, 28], pF: [41, 74], pT: [20, 74], dc: [-3, 1], expr: 'dor' },
    { q: [28, 58], p: [24, 39], mF: [34, 46], mT: [16, 42], pF: [42, 74], pT: [20, 74], kF: [1, -1], kT: [1, -0.4], dc: [-2, 1], expr: 'dor' },
    { q: [38, 41], p: [20, 36], mF: [25, 22], mT: [12, 49], pF: [58, 27], pT: [57, 40], kF: [0, -1], kT: [0, -1], dF: [0.3, -1], dT: [0.6, -0.8], eF: [1, 0], ang: -1.25, expr: 'dor' },
    { q: [39, 69], p: [21, 68], mF: [36, 71], mT: [16, 73], pF: [58, 71], pT: [55, 73], kF: [0, -1], kT: [0, -1], dF: [0.3, -1], dT: [0.2, -1], eF: [0, 1], eT: [0, 1], ang: -Math.PI / 2, expr: 'dor' },
    { q: [30, 60], p: [33, 40], mF: [43, 56], mT: [27, 56], pF: [43, 74], pT: [10, 72.5], kF: [1, -1], kT: [0, 1], dT: [-1, 0.2], expr: 'cansado' },
    { q: [31, 45], p: [32, 22], mF: [23, 3], mT: [23, 38], pF: [39, 74], pT: [22, 74], eF: [-1, 0], eT: [-1, 0], expr: 'feliz' },
    { q: [31, 46], p: [32, 23], mF: [24, 10], mT: [23, 39], pF: [39, 74], pT: [22, 74], eF: [-1, 0.6], eT: [-1, 0], expr: 'feliz' },
    { q: [29, 58], p: [34, 40], mF: [43, 72], mT: [39, 71], pF: [18, 73], pT: [14, 73], kF: [1, 0.2], kT: [1, 0.2], dF: [-1, 0.3], dT: [-1, 0.3], aF: 'palma', aT: 'palma', dc: [3, 2], expr: 'cansado' },
  ];

  // ---------------------------------------------------------------- partes do corpo
  const PORTE = { magro: { rc: 10.2, rw: 7.8, b: -0.6, l: -0.5 }, normal: { rc: 11.6, rw: 8.8, b: 0, l: 0 }, largo: { rc: 13, rw: 11.8, b: 0.6, l: 0.7 } };
  function desenhar(v, P, pose) {
    const q = tela(QUADRO.w, QUADRO.h);
    const pt = (a) => [a[0] * E + LADO, a[1] * E + TOPO];
    const M = PORTE[v.corpo] || PORTE.normal, rc = M.rc, rw = M.rw;
    const quadril = pt(pose.q), peito = pt(pose.p);
    const up = norm([peito[0] - quadril[0], peito[1] - quadril[1]]);
    const down = [-up[0], -up[1]], fwd = [-up[1], up[0]];
    // três quartos: o ombro de perto fica um pouco atrás e o de longe aparece na frente do peito
    const ombroF = soma(soma(peito, down, 7), fwd, -2.5), ombroT = soma(soma(peito, down, 6), fwd, 6);
    const quadrilF = soma(quadril, fwd, 1.5), quadrilT = soma(quadril, fwd, -1);
    const ang = pose.ang || 0;
    const nuca = soma(soma(soma(peito, up, 1.5), fwd, 0.5), pose.dc || [0, 0], E);

    const nua = v.roupa === 'semcamisa', sunga = v.calca === 'sunga', bermuda = v.calca === 'bermuda' || sunga;
    const barra = sunga ? 6.5 : 19; // até onde a bermuda ou a sunga desce na coxa
    const longa = ['camisa', 'terno', 'moletom'].includes(v.roupa), curta = ['camiseta', 'listrada'].includes(v.roupa);
    const listra = (s) => v.roupa === 'listrada' && ((Math.floor(s) % 5) + 5) % 5 < 1;
    const escurecer = (fundo, c) => (fundo ? vezes(c, [0.82, 0.76, 0.82]) : c);
    const escura = (T) => [T[3], T[3], T[3], T[4], T[4]];

    function braco(ombro, mao, pref, tipo, fundo) {
      const r = ik(ombro, mao, 18, 16.5, pref || [-0.2, 1]);
      const c = r.c, k = M.b;
      const dir = norm([c[0] - r.j[0], c[1] - r.j[1]]), lado = [-dir[1], dir[0]];
      const segs = [
        { a: ombro, b: r.j, r0: 6.2 + k, r1: 4.5 + k, parte: 'sup' },
        { a: r.j, b: soma(r.j, dir, 7), r0: 4.7 + k, r1: 4.7 + k, parte: 'ant', de: 0 },
        { a: soma(r.j, dir, 7), b: c, r0: 4.7 + k, r1: 3.3 + k * 0.6, parte: 'ant', de: 7 },
      ];
      if (tipo === 'palma') segs.push({ a: soma(c, dir, 1), b: soma(c, dir, 4), r0: 4, r1: 3.6, parte: 'mao' }, { a: soma(c, dir, 4), b: soma(c, dir, 8), r0: 3.2, r1: 2, parte: 'mao' }, { a: soma(c, dir, 2), b: soma(soma(c, dir, 4), lado, -5), r0: 2, r1: 1.5, parte: 'mao' });
      else segs.push({ a: soma(c, dir, 1.6), b: soma(c, dir, 3), r0: 4.9, r1: 4.7, parte: 'mao' });
      const cam = tela(q.w, q.h);
      tubos(cam, segs, (inf) => {
        const sp = inf.seg.parte, s = sp === 'ant' ? inf.seg.de + inf.s : inf.s;
        let T = P.pele;
        if (sp === 'sup' && (longa || (curta && s < 11))) T = listra(s + 2) ? P.rou2 : P.rou;
        if (sp === 'sup' && curta && s >= 10 && s < 11) T = escura(P.rou);
        if (sp === 'ant' && longa) {
          T = P.rou;
          if (v.roupa === 'camisa') T = s < 3 ? escura(P.rou) : s < 6 ? P.rou : P.pele; // manga dobrada no cotovelo
          else if (s > 13) T = v.roupa === 'terno' ? P.bra : escura(P.rou);
        }
        let c2 = tom(T, inf);
        if (T === P.pele) {
          // músculo do ombro e do antebraço; nós dos dedos
          if (sp === 'sup' && Math.abs(s - 9) < 0.7 && inf.d < 0.25 && inf.lat < 1) c2 = P.pele[3];
          if (sp === 'ant' && Math.abs(inf.lat - 1) < 0.6 && s > 2 && s < 9) c2 = P.pele[3];
          if (sp === 'mao' && tipo !== 'palma') {
            const a1 = (inf.x - c[0]) * dir[0] + (inf.y - c[1]) * dir[1], l1 = (inf.x - c[0]) * lado[0] + (inf.y - c[1]) * lado[1];
            if (a1 > 3.2 && Math.abs(((l1 + 20) % 3) - 1.5) < 0.55) c2 = P.pele[3]; // dedos fechados
            if (Math.abs(a1 - 2.8) < 0.5 && l1 < 1) c2 = P.pele[3];
          }
          if (v.tatuagem && !fundo && sp === 'ant' && s > 1 && s < 13) { // desenhos no antebraço
            const m = Math.sin(s * 1.5 + inf.lat * 0.9) + Math.sin(inf.lat * 1.8 - s * 0.6);
            if (m > 0.55) c2 = misturar(c2, [44, 50, 62], 0.62);
          }
          if (v.corrente && !fundo && sp === 'ant' && s > 14) c2 = inf.lat > 0 ? P.cin[1] : P.cin[3]; // relógio
        }
        return escurecer(fundo, c2);
      });
      return cam;
    }

    function perna(anca, pe, pref, dpe, fundo) {
      const r = ik(anca, pe, 25.5, 24, pref || [1, -0.15]);
      const c = r.c, k = M.l;
      const d = norm(dpe || [1, 0]), baixo = [-d[1], d[0]];
      const dirC = norm([c[0] - r.j[0], c[1] - r.j[1]]), nuaP = bermuda;
      const descalco = v.pes === 'descalco';
      const segs = [
        { a: anca, b: r.j, r0: 7.4 + k, r1: (nuaP ? 5.2 : 5.7) + k, parte: 'coxa' },
        { a: r.j, b: soma(r.j, dirC, 9), r0: (nuaP ? 5 : 5.6) + k, r1: (nuaP ? 5.2 : 5.4) + k, parte: 'canela', de: 0 },
        { a: soma(r.j, dirC, 9), b: c, r0: (nuaP ? 5.2 : 5.4) + k, r1: (nuaP ? 3.2 : 4.6) + k * 0.6, parte: 'canela', de: 9 },
      ];
      if (descalco) segs.push({ a: soma(soma(c, d, -1), baixo, 2.6), b: soma(soma(c, d, 9), baixo, 3.8), r0: 3.3, r1: 2, parte: 'pe' });
      else segs.push({ a: soma(soma(c, d, -1.5), baixo, 2.4), b: soma(soma(c, d, 9), baixo, 3), r0: 3.9, r1: 3, parte: 'pe' });
      const cam = tela(q.w, q.h);
      const Tp = v.pes === 'tenis' ? P.ten : P.sap;
      tubos(cam, segs, (inf) => {
        const sp = inf.seg.parte;
        if (sp === 'pe') {
          const f = (inf.x - c[0]) * d[0] + (inf.y - c[1]) * d[1], b = (inf.x - c[0]) * baixo[0] + (inf.y - c[1]) * baixo[1];
          if (descalco) {
            if (f > 7.5 && Math.floor(f) % 2 === 0 && b > 3) return escurecer(fundo, P.pele[4]); // dedos
            return escurecer(fundo, b > 4.6 ? P.pele[3] : tom(P.pele, inf));
          }
          if (b > 4.4) return escurecer(fundo, v.pes === 'tenis' ? [250, 250, 250, 255] : [30, 24, 26, 255]); // sola
          if (f > 1.5 && f < 7 && b < 2.4 && Math.floor(f) % 2 === 0) return escurecer(fundo, v.pes === 'tenis' ? P.cal[2] : P.sap[4]); // cadarço
          if (v.pes === 'tenis' && Math.abs(f - b * 0.8 - 1) < 0.8) return escurecer(fundo, P.cal[2]); // risca do tênis
          return escurecer(fundo, tom(Tp, inf));
        }
        const s = sp === 'canela' ? inf.seg.de + inf.s : inf.s;
        if (nuaP && (sp === 'canela' || s > barra)) { // perna de fora
          if (sp === 'canela' && v.pes === 'tenis' && s > 18) return escurecer(fundo, s < 19 ? P.rou2[2] : tom(P.bra, inf)); // meia
          let c1 = tom(P.pele, inf);
          if (sp === 'canela' && Math.hypot(inf.x - r.j[0] - dirC[0] * 1.5, inf.y - r.j[1] - dirC[1] * 1.5) < 5 && Math.abs(s - 4) < 0.6) c1 = P.pele[3]; // joelho
          if (sp === 'canela' && s > 6 && s < 16 && Math.abs(inf.lat + 1) < 0.6) c1 = P.pele[3]; // panturrilha
          return escurecer(fundo, c1);
        }
        let c2 = tom(P.cal, inf);
        if (nuaP) {
          if (s > barra - (sunga ? 1 : 1.5)) c2 = P.rou2[fundo ? 3 : 2]; // barra da bermuda
          else if (Math.abs(inf.lat) < 1.1) c2 = P.rou2[2]; // faixa do lado
          return escurecer(fundo, c2);
        }
        if (sp === 'canela' && s > 21.5) c2 = P.cal[3]; // bainha
        if (sp === 'coxa' && s > 21 && inf.d < 0.1 && Math.floor(s) % 2) c2 = P.cal[4]; // dobras atrás do joelho
        if (sp === 'canela' && s < 3 && inf.d < 0) c2 = P.cal[4];
        if (sp === 'coxa' && Math.abs(s - 9) < 0.6 && inf.d < -0.1) c2 = P.cal[3];
        if (Math.abs(inf.lat) < 0.5 && inf.e > 2) c2 = P.cal[3]; // costura
        if (sp === 'canela' && Math.abs(s - 15) < 0.6 && inf.lat > 0) c2 = P.cal[3];
        return escurecer(fundo, c2);
      });
      return cam;
    }

    function tronco() {
      const cam = tela(q.w, q.h);
      if (v.roupa === 'moletom') { // capuz atrás do pescoço
        tubos(cam, [{ a: soma(soma(peito, fwd, -6), up, 1.5), b: soma(soma(peito, fwd, -7.5), down, 7.5), r0: 5.4, r1: 4.8 }], (inf) => tom(escura(P.rou), inf));
      }
      // pescoço
      tubos(cam, [{ a: soma(nuca, [Math.sin(ang) * 4, -Math.cos(ang) * 4]), b: soma(soma(peito, down, 4), fwd, 1), r0: 5, r1: 5.8 }], (inf) => (inf.d > 0.45 && inf.e < 3 ? P.pele[2] : inf.d < -0.4 ? P.pele[4] : P.pele[3]));
      const A = soma(soma(peito, down, rc * 0.8), fwd, 1), Bq = soma(quadril, down, 2.2);
      const topo = rc * 0.92;
      const len = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]) + rw + topo;
      // ombro de longe: alarga o peito para a frente (três quartos)
      const segs = [{ a: A, b: Bq, r0: rc, r1: rw }, { a: soma(A, fwd, 0), b: soma(soma(A, fwd, 4), up, rc * 0.25), r0: rc * 0.8, r1: rc * 0.62 }];
      const cx = 4.5; // o meio do peito aparece deslocado para a frente
      tubos(cam, segs, (inf) => {
        const s = (inf.x - A[0]) * down[0] + (inf.y - A[1]) * down[1] + topo; // a partir do alto do tronco
        const lat = (inf.x - A[0]) * fwd[0] + (inf.y - A[1]) * fwd[1]; // + = frente
        const m = lat - cx * (1 - Math.max(0, s - len * 0.4) / len); // distância do meio do corpo
        const sem = nua ? 1.5 : 0;
        if (s > len - 4 - sem) return Math.abs(m) < 1 && bermuda ? P.rou2[1] : tom(P.cal, inf);
        if (s > len - 6 - sem) return bermuda ? P.rou2[2] : Math.abs(m) < 1.8 ? P.cor[1] : tom(P.cinto, inf);
        let T = P.rou, c2 = null;
        const gola = Math.hypot(m * 0.85, s + 0.5); // decote redondo
        switch (v.roupa) {
          case 'semcamisa': {
            T = P.pele; c2 = tom(T, inf);
            const yp = len * 0.4; // linha de baixo do peitoral
            if (Math.abs(m) < 0.55 && s > 6 && s < len - 9) c2 = P.pele[3]; // meio do peito e da barriga
            if (Math.abs(s - yp + Math.abs(Math.abs(m) - 5) * 0.28) < 0.65 && Math.abs(m) > 1 && lat > -9) c2 = P.pele[3];
            if (Math.abs(s - yp + 3.2) < 0.7 && (Math.abs(m + 6) < 0.8 || Math.abs(m - 5) < 0.6)) c2 = P.pele[4];
            if (Math.abs(s - 4.5 - Math.abs(m) * 0.12) < 0.55 && Math.abs(m) > 2 && Math.abs(m) < 9) c2 = P.pele[3]; // clavícula
            if (s > yp + 3 && s < len - 8 && Math.abs(m) < 5 && Math.abs(((s - yp) % 4.6) - 3.6) < 0.5) c2 = P.pele[3]; // abdômen
            if (s > yp + 2 && s < len - 8 && Math.abs(m + 5.6) < 0.55) c2 = P.pele[3];
            if (Math.abs(m) < 0.8 && Math.abs(s - len + 11) < 0.8) c2 = P.pele[4]; // umbigo
            return c2;
          }
          case 'listrada': if (listra(s - Math.abs(m) * 0.06)) T = P.rou2; if (gola < 5.4) return P.rou[4]; break;
          case 'terno':
            if (Math.abs(m) < 4.2 - s * 0.1 && s < len * 0.62) T = P.bra;
            else if (Math.abs(m) < 5.8 - s * 0.1 && s < len * 0.7) return P.rou[4];
            if (s < 5.5 && s > 1 && Math.abs(m) < 4.4 && Math.abs(m) > (Math.abs(s - 3) > 1.5 ? 2 : -1)) return tom(P.ver, inf);
            if (Math.abs(m + 1.5) < 0.9 && (Math.abs(s - len * 0.7) < 0.9 || Math.abs(s - len * 0.8) < 0.9)) return P.cor[2];
            break;
          case 'camisa':
            if (s < 7 && Math.abs(m) < 2.4 - s * 0.36) return P.pele[s < 3 ? 3 : 2]; // aberta no alto
            if (s < 6.5 && Math.abs(m) < 6 - s * 0.35) return s > 5 || Math.abs(m) > 5.2 - s * 0.35 ? P.rou[4] : P.bra[Math.abs(m) < 3.6 - s * 0.3 ? 2 : 1]; // colarinho
            if (Math.abs(m - 1.2) < 0.5 && s >= 6.5) return P.rou[3]; // vista dos botões
            if (Math.abs(m) < 0.8 && Math.floor(s) % 7 === 3) return P.rou[4];
            if (Math.abs(s - len * 0.42) < 0.5 && m < -4 && m > -10) return P.rou[3]; // bolso
            if (s > len * 0.42 && s < len * 0.6 && (Math.abs(m + 4) < 0.5 || Math.abs(m + 10) < 0.5)) return P.rou[3];
            break;
          case 'moletom':
            if (s > len - 11) T = escura(P.rou);
            else if (s > len * 0.55 && Math.abs(m) < 7 && (Math.abs(m) > 6 || Math.abs(s - len * 0.55) < 0.9)) return P.rou[4];
            if (Math.abs(Math.abs(m) - 2.2) < 0.6 && s > 2 && s < 12) return P.bra[1];
            break;
          case 'regata': {
            const decote = gola < 9.5, cava = s < 14 && m < -8.4 + Math.max(0, s - 8) * 0.5;
            if (decote || cava) T = P.pele;
            else if (gola < 11.3 || (s < 15.5 && m < -6.8 + Math.max(0, s - 8) * 0.5)) T = P.rou2; // viés
            if (T === P.pele && Math.abs(s - 4.5) < 0.6 && Math.abs(m) > 1.5) return P.pele[3];
            break;
          }
          default: if (gola < 5.4) return P.rou[4];
        }
        c2 = tom(T, inf);
        if (T === P.rou) { // dobras do pano, que saem da axila e da cintura
          const dobra = (a, b, h) => Math.abs(s - a - (lat - b) * h) < 0.62;
          if ((dobra(len * 0.42, -6, 0.5) && lat > -9 && lat < -2) || (dobra(len * 0.62, 2, -0.45) && lat > 0 && lat < 8) || (dobra(len * 0.74, -4, 0.4) && lat > -7 && lat < 3)) c2 = P.rou[3];
          if (dobra(len * 0.42 + 1.2, -6, 0.5) && lat > -8 && lat < -4 && c2 !== P.rou[3]) c2 = P.rou[1];
        }
        return c2;
      });
      if (v.corrente) { // corrente prateada
        for (let i = 0; i <= 18; i++) {
          const a = i / 18, m = -5 + a * 12, h = 2.5 + Math.sin(a * Math.PI) * 6;
          const o = soma(soma(peito, fwd, m), down, h);
          ponto(cam, Math.round(o[0]), Math.round(o[1]), i % 2 ? [250, 252, 255, 255] : [150, 158, 174, 255]);
        }
      }
      return cam;
    }

    const cab = cabecaDe(v, P, pose.expr || 'normal');
    const porCabeca = () => { const cam = tela(q.w, q.h); carimbarCabeca(cam, cab, nuca, ang); colar(q, cam, cab.pronto); };
    const mF = pt(pose.mF), mT = pt(pose.mT);
    colar(q, braco(ombroT, mT, pose.eT, pose.aT, true));
    colar(q, perna(quadrilT, pt(pose.pT), pose.kT, pose.dT, true));
    colar(q, tronco());
    colar(q, perna(quadrilF, pt(pose.pF), pose.kF, pose.dF, false));
    if (pose.frenteAtras) { colar(q, braco(ombroF, mF, pose.eF, pose.aF, false)); porCabeca(); }
    else { porCabeca(); colar(q, braco(ombroF, mF, pose.eF, pose.aF, false)); }
    return q;
  }

  // ---------------------------------------------------------------- saída
  // opts.sunga: { cor, risca } (luta na praia): só a sunga, descalço
  function folha(visual, opts) {
    const v = normalizar(visual), sunga = opts && opts.sunga;
    if (sunga) Object.assign(v, { roupa: 'semcamisa', calca: 'sunga', pes: 'descalco', corCalca: sunga.cor, corRoupa2: sunga.risca });
    const P = cores(v);
    const W = QUADRO.w * TOTAL, H = QUADRO.h;
    const d = new Uint8ClampedArray(W * H * 4);
    POSE.forEach((pose, k) => {
      const q = desenhar(v, P, pose);
      for (let y = 0; y < H; y++) d.set(q.d.subarray(y * QUADRO.w * 4, (y + 1) * QUADRO.w * 4), (y * W + k * QUADRO.w) * 4);
    });
    return { w: W, h: H, d };
  }

  // espelho: o mesmo marido dos dois lados ganha outra roupa
  const ROUPAS = ['#c83c3c', '#3a6ab0', '#e0b020', '#3a9a50', '#8a4ab0', '#e07020', '#2aa0a0', '#e8e4dc', '#d04c98'];
  const CALCAS = ['#2a2a34', '#6a4a30', '#c8c0b0', '#3e64a8', '#56663a', '#7a2a30'];
  const dist = (a, b) => { const x = hex(a), y = hex(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  const longe = (lista, de) => lista.slice().sort((a, b) => Math.min(...de.map((c) => dist(b, c))) - Math.min(...de.map((c) => dist(a, c))));
  function trocarCor(visual) {
    const v = normalizar(visual);
    const roupa = longe(ROUPAS, [v.corRoupa, v.corCalca]);
    const o = Object.assign({}, v);
    o.corRoupa = roupa[0];
    o.corCalca = longe(CALCAS, [v.corCalca, o.corRoupa])[0];
    const c = hex(o.corRoupa);
    o.corRoupa2 = '#' + misturar(c, [255, 255, 255], 0.65).slice(0, 3).map((n) => n.toString(16).padStart(2, '0')).join('');
    if (v.roupa === 'semcamisa') o.roupa = 'regata'; // sem camisa, só a bermuda mudaria
    o.corChapeu = longe(ROUPAS, [v.corChapeu, o.corRoupa])[0];
    return o;
  }

  // a sunga de cada marido (cor e risca); outra: a de quem enfrenta a si mesmo
  const SUNGAS = {
    nego: ['#0b9c8e', '#fbefe4'], bruno: ['#d03a3c', '#ffe9c8'], jureg: ['#2c50b0', '#cfe0ff'], castelo: ['#2c2838', '#f0b82c'],
    kitcao: ['#a8dc2c', '#22305c'], sulei: ['#ea7a1e', '#2a2430'], braulio: ['#7c3ca4', '#f0dcb0'],
  };
  function sungaDe(visual, i, outra) {
    const todas = Object.values(SUNGAS), v = normalizar(visual);
    const minha = SUNGAS[v.rosto] || todas[(i || 0) % todas.length];
    if (!outra) return { cor: minha[0], risca: minha[1] };
    const cor = longe(todas.map((s) => s[0]), [minha[0]])[0];
    return { cor, risca: todas.find((s) => s[0] === cor)[1] };
  }

  // cria a textura (spritesheet, um quadro por pose) com o nome chave
  function registrar(scene, chave, visual, opts) {
    const f = folha(visual, opts);
    const cv = document.createElement('canvas');
    cv.width = f.w; cv.height = f.h;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(f.w, f.h);
    img.data.set(f.d);
    ctx.putImageData(img, 0, 0);
    if (scene.textures.exists(chave)) scene.textures.remove(chave);
    return scene.textures.addSpriteSheet(chave, cv, { frameWidth: QUADRO.w, frameHeight: QUADRO.h });
  }

  const Lutadores = { QUADRO, TOTAL, POSES, folha, trocarCor, sungaDe, registrar };
  root.Lutadores = Lutadores;
  if (typeof module !== 'undefined' && module.exports) module.exports = Lutadores;
})(typeof window !== 'undefined' ? window : globalThis);
