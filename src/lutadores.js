// Lutadores do Ringue: o mesmo visual de cada marido (visual: {...}, o de src/bonecos.js) desenhado
// de lado, como personagem de jogo de luta 16 bits, pixel a pixel, na hora.
//
// Cada quadro tem 64 x 80, o lutador olha para a direita (o jogo espelha), com os pés na última
// linha e o centro do corpo em x = 32 parado. São 37 quadros, da esquerda para a direita, na ordem
// de POSES. O corpo é um esqueleto (quadril, peito, mãos, pés; cotovelos e joelhos saem por
// cinemática inversa) vestido com tubos sombreados; a cabeça é um molde de pixels com cabelo, barba,
// óculos e chapéu do visual. Cada peça ganha contorno escuro próprio, para ler bem de longe.
//
// Funciona no navegador (window.Lutadores, depois de src/bonecos.js) e no node (require).
(function (root) {
  const B = root.Bonecos || (typeof require === 'function' ? (require('./bonecos.js'), root.Bonecos) : null);

  const QUADRO = { w: 64, h: 80 };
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
  const CONTORNO = (B && B.CONTORNO) || [24, 20, 36, 255];
  const BRANCO = [246, 244, 238, 255], OLHO = [30, 22, 34, 255], BOCA = [128, 44, 50, 255], BOCA_ABERTA = [70, 22, 34, 255];
  const CINTO = [72, 50, 38, 255];

  function normalizar(v) {
    if (B && B.normalizar) return B.normalizar(v);
    return Object.assign({ pele: '#f0c4a6', cabelo: 'curto', corCabelo: '#4a3426', barba: 'nenhuma', corBarba: '#4a3426', oculos: 'nenhum', chapeu: 'nenhum', corChapeu: '#d04848', roupa: 'camiseta', corRoupa: '#3a6ab0', corRoupa2: '#f4f0e8', corCalca: '#3e4a6c', corpo: 'normal', corrente: false, mecha: false }, v && typeof v === 'object' ? v : {});
  }

  function cores(v) {
    const pele = hex(v.pele);
    return {
      pele: tons(pele), cab: tons(hex(v.corCabelo)), bar: tons(hex(v.corBarba)), rou: tons(hex(v.corRoupa)),
      rou2: tons(hex(v.corRoupa2)), cal: tons(hex(v.corCalca)), cha: tons(hex(v.corChapeu)),
      sap: tons([52, 38, 32, 255]), bra: tons(BRANCO), ver: tons([170, 46, 54, 255]), cin: tons([184, 180, 176, 255]),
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
  function colar(q, c) {
    for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) {
      if (cheio(c, x, y)) continue;
      if (cheio(c, x + 1, y) || cheio(c, x - 1, y) || cheio(c, x, y + 1) || cheio(c, x, y - 1)) ponto(q, x, y, CONTORNO);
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
    if (inf.d > 0.72 && inf.e < 1.2 && inf.r >= 2.5) return T[0];
    if (inf.d > 0.35 && inf.e < 1.6) return T[1];
    if (inf.d < -0.6 && inf.e < 1.3) return T[4];
    if (inf.d < -0.12) return T[3];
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

  // carimba a cabeça na camada, com o centro em c e girada de ang (radianos)
  function carimbarCabeca(t, g, P, c, ang) {
    const cos = Math.cos(ang || 0), sin = Math.sin(ang || 0);
    if (!ang) {
      for (const [k, l] of g) { const [x, y] = k.split(',').map(Number); ponto(t, Math.round(c[0]) + x - CENTRO[0], Math.round(c[1]) + y - CENTRO[1], corCabeca(l, P)); }
      return;
    }
    const cx = Math.round(c[0]), cy = Math.round(c[1]);
    for (let y = cy - 16; y <= cy + 16; y++) for (let x = cx - 16; x <= cx + 16; x++) {
      const dx = x - cx, dy = y - cy;
      const lx = Math.round(dx * cos + dy * sin) + CENTRO[0], ly = Math.round(-dx * sin + dy * cos) + CENTRO[1];
      const l = g.get(lx + ',' + ly);
      if (l) ponto(t, x, y, corCabeca(l, P));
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
  const AGACHA = { q: [30, 58], p: [35, 37], mF: [49, 38], mT: [44, 32], pF: [46, 74], pT: [17, 74], kF: [1, -1], kT: [0.7, -1], eF: [0, 1], eT: [-0.2, 1] };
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
    { q: [31, 58], p: [37, 38], mF: [58, 39], mT: [45, 33], pF: [47, 74], pT: [17, 74], kF: [1, -1], kT: [0.7, -1], expr: 'grito' },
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
    { q: [28, 58], p: [24, 39], mF: [34, 46], mT: [16, 42], pF: [44, 74], pT: [16, 74], kF: [1, -1], kT: [0.7, -1], dc: [-2, 1], expr: 'dor' },
    { q: [38, 41], p: [20, 36], mF: [25, 22], mT: [12, 49], pF: [58, 27], pT: [57, 40], kF: [0, -1], kT: [0, -1], dF: [0.3, -1], dT: [0.6, -0.8], eF: [1, 0], ang: -1.25, expr: 'dor' },
    { q: [39, 71], p: [21, 71], mF: [35, 75], mT: [15, 77], pF: [59, 73], pT: [57, 76], kF: [0, -1], kT: [0, -1], dF: [0.3, -1], dT: [0.2, -1], eF: [0, 1], eT: [0, 1], ang: -Math.PI / 2, expr: 'dor' },
    { q: [30, 60], p: [33, 40], mF: [43, 56], mT: [27, 56], pF: [43, 74], pT: [9, 75], kF: [1, -1], kT: [0, 1], dT: [-1, 0.2], expr: 'cansado' },
    { q: [31, 45], p: [32, 22], mF: [23, 3], mT: [23, 38], pF: [39, 74], pT: [22, 74], eF: [-1, 0], eT: [-1, 0], expr: 'feliz' },
    { q: [31, 46], p: [32, 23], mF: [24, 10], mT: [23, 39], pF: [39, 74], pT: [22, 74], eF: [-1, 0.6], eT: [-1, 0], expr: 'feliz' },
    { q: [29, 64], p: [34, 46], mF: [43, 75], mT: [38, 74], pF: [18, 76], pT: [14, 76], kF: [1, 0.2], kT: [1, 0.2], dF: [-1, 0.3], dT: [-1, 0.3], aF: 'palma', aT: 'palma', dc: [3, 2], expr: 'cansado' },
  ];

  // ---------------------------------------------------------------- partes do corpo
  function desenhar(v, P, pose) {
    const largo = v.corpo === 'largo';
    const q = tela(QUADRO.w, QUADRO.h);
    const up = norm([pose.p[0] - pose.q[0], pose.p[1] - pose.q[1]]);
    const down = [-up[0], -up[1]], fwd = [-up[1], up[0]];
    const rc = largo ? 11 : 9.2, rw = largo ? 8.8 : 6.6;
    const ombroF = soma(soma(pose.p, down, 4), fwd, 0.5), ombroT = soma(soma(pose.p, down, 3.5), fwd, -2.5);
    const quadrilF = soma(pose.q, fwd, 2), quadrilT = soma(pose.q, fwd, -2.2);
    const cab = pose.c || soma(soma(soma(pose.p, up, 7.5), fwd, 1.5), pose.dc || [0, 0]);
    const ang = pose.ang || 0;

    const longa = ['camisa', 'terno', 'moletom'].includes(v.roupa), curta = ['camiseta', 'listrada'].includes(v.roupa);
    const listra = (s) => v.roupa === 'listrada' && Math.floor(s) % 5 < 2;
    const escurecer = (fundo, c) => (fundo ? sombra(c, 0.28) : c);

    function braco(ombro, mao, pref, tipo, fundo) {
      const l1 = 12, l2 = 11;
      const r = ik(ombro, mao, l1, l2, pref || [-0.2, 1]);
      const c = r.c;
      const k = largo ? 0.5 : 0;
      const segs = [
        { a: ombro, b: r.j, r0: 4.1 + k, r1: 3.1 + k, parte: 'sup' },
        { a: r.j, b: c, r0: 3 + k, r1: 2.6 + k, parte: 'ant' },
      ];
      const dir = norm([c[0] - r.j[0], c[1] - r.j[1]]);
      if (tipo === 'palma') segs.push({ a: soma(c, dir, 0.5), b: soma(c, dir, 2.5), r0: 2.8, r1: 2.3, parte: 'mao' });
      else segs.push({ a: soma(c, dir, 1.2), b: soma(c, dir, 1.6), r0: 3.5 + k * 0.6, r1: 3.5 + k * 0.6, parte: 'mao' });
      const cam = tela(q.w, q.h);
      tubos(cam, segs, (inf) => {
        let T = P.pele;
        const sp = inf.seg.parte;
        if (sp === 'sup' && (longa || (curta && inf.s < 7))) T = listra(inf.s + 3) ? P.rou2 : P.rou;
        if (sp === 'ant' && longa) {
          T = P.rou;
          if (inf.u > 0.78) T = v.roupa === 'terno' || v.roupa === 'camisa' ? P.bra : v.roupa === 'moletom' ? [P.rou[3], P.rou[3], P.rou[3], P.rou[4], P.rou[4]] : P.rou;
        }
        if (sp === 'sup' && curta && inf.s >= 6 && inf.s < 7) T = [P.rou[3], P.rou[3], P.rou[3], P.rou[4], P.rou[4]];
        let c2 = tom(T, inf);
        // dobra no cotovelo e nós dos dedos
        if (sp === 'mao' && tipo !== 'palma' && inf.e < 1.1 && inf.lat > 0.5 && inf.d < 0.3) c2 = P.pele[3];
        return escurecer(fundo, c2);
      });
      return cam;
    }

    function perna(quadril, pe, pref, dpe, fundo) {
      const l1 = 17, l2 = 16;
      const r = ik(quadril, pe, l1, l2, pref || [1, -0.15]);
      const c = r.c, k = largo ? 0.6 : 0;
      const d = norm(dpe || [1, 0]), baixo = [-d[1], d[0]];
      const sapA = soma(soma(c, d, -1), baixo, 2), sapB = soma(soma(c, d, 6), baixo, 2);
      const segs = [
        { a: quadril, b: r.j, r0: 4.8 + k, r1: 3.9 + k, parte: 'coxa' },
        { a: r.j, b: c, r0: 3.9 + k, r1: 3.1 + k, parte: 'canela' },
        { a: sapA, b: sapB, r0: 2.6, r1: 2.3, parte: 'sapato' },
      ];
      const cam = tela(q.w, q.h);
      tubos(cam, segs, (inf) => {
        const sp = inf.seg.parte;
        if (sp === 'sapato') {
          const lat = inf.lat; // + = para cima do pé
          if (lat > -0.6 && lat < 0.6 && inf.u > 0.35 && inf.u < 0.7) return escurecer(fundo, P.sap[1]);
          if (lat < -1.4) return escurecer(fundo, [30, 24, 26, 255]);
          return escurecer(fundo, tom(P.sap, inf));
        }
        let c2 = tom(P.cal, inf);
        if (sp === 'canela' && inf.u > 0.88) c2 = P.cal[3];
        if (sp === 'coxa' && inf.u > 0.86 && inf.d < 0.2) c2 = P.cal[4];
        if (sp === 'canela' && inf.u < 0.12 && inf.d < 0) c2 = P.cal[4];
        if (sp === 'coxa' && Math.abs(inf.u - 0.5) < 0.04 && inf.d < -0.1) c2 = P.cal[3];
        return escurecer(fundo, c2);
      });
      return cam;
    }

    function tronco() {
      const cam = tela(q.w, q.h);
      // capuz do moletom (atrás do pescoço)
      if (v.roupa === 'moletom') {
        tubos(cam, [{ a: soma(soma(pose.p, fwd, -4), up, 1), b: soma(soma(pose.p, fwd, -5), down, 5), r0: 3.6, r1: 3.2 }], (inf) => tom([P.rou[2], P.rou[3], P.rou[3], P.rou[4], P.rou[4]], inf));
      }
      // pescoço
      const base = soma(cab, [-Math.sin(ang) * -5, Math.cos(ang) * 5]);
      tubos(cam, [{ a: soma(base, [0, 0]), b: soma(pose.p, down, 2), r0: 3, r1: 3.3 }], (inf) => (inf.d > 0.3 ? P.pele[2] : inf.d < -0.4 ? P.pele[4] : P.pele[3]));
      const A = soma(pose.p, down, rc * 0.72), Bq = soma(pose.q, down, 1.5);
      const segs = [{ a: A, b: Bq, r0: rc, r1: rw }];
      const len = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]) + rw + rc * 0.9;
      tubos(cam, segs, (inf) => {
        // s: distância a partir do alto do tronco; lat > 0 = frente
        const s = (inf.x - A[0]) * down[0] + (inf.y - A[1]) * down[1] + rc * 0.9;
        const lat = (inf.x - A[0]) * fwd[0] + (inf.y - A[1]) * fwd[1];
        const sTopo = s;
        if (s > len - 2.5) return tom(P.cal, inf);
        if (s > len - 4) return Math.abs(lat - rw + 2.5) < 0.8 ? P.cor[1] : tom(P.cinto, inf);
        let T = P.rou;
        const meio = rc * 0.9;
        switch (v.roupa) {
          case 'listrada': if (Math.floor(s) % 5 < 2) T = P.rou2; break;
          case 'terno':
            if (lat > meio - 3.2 && s < len * 0.62) T = P.bra;
            if (lat > meio - 4.4 && lat <= meio - 3.2 && s < len * 0.7) return P.rou[4];
            if (s < 3.2 && lat > meio - 4.2) return tom(P.ver, inf);
            if (Math.abs(lat - (meio - 4.8)) < 0.7 && (Math.abs(s - len * 0.72) < 0.7 || Math.abs(s - len * 0.85) < 0.7)) return P.cor[2];
            break;
          case 'camisa':
            if (lat > meio - 3.4 && s < 3) T = P.bra;
            if (Math.abs(lat - (meio - 1.8)) < 0.6 && Math.floor(s) % 5 === 0 && s > 4) return P.rou[4];
            break;
          case 'moletom':
            if (s > len - 8) T = [P.rou[3], P.rou[3], P.rou[3], P.rou[4], P.rou[4]];
            else if (s > len * 0.55 && lat > 0 && (Math.abs(lat) < 0.7 || Math.abs(s - len * 0.55) < 0.7)) return P.rou[4];
            if (Math.abs(lat - (meio - 1.6)) < 0.6 && s > 1 && s < 8) return P.bra[1];
            break;
          case 'regata':
            if (s < 2.2 && lat < meio - 3.4) T = P.pele;
            if (s < 5 && lat < -1 && lat > -rc + 2.5) T = P.pele;
            break;
          default:
            if (s < 2.2 && lat > meio - 4.5) return P.rou[3];
        }
        let c2 = tom(T, inf);
        // dobras do pano
        if (T === P.rou && ((Math.abs(lat + 2) < 0.6 && s > len * 0.5 && s < len * 0.75) || (Math.abs(s - len * 0.72) < 0.5 && lat > -2 && lat < 3))) c2 = P.rou[3];
        return c2;
      });
      // corrente
      if (v.corrente) {
        for (let i = 0; i <= 10; i++) {
          const a = i / 10, x = pose.p[0] + fwd[0] * (-1 + a * 6.5) + down[0] * (1 + Math.sin(a * Math.PI) * 4 + a * 2), y = pose.p[1] + fwd[1] * (-1 + a * 6.5) + down[1] * (1 + Math.sin(a * Math.PI) * 4 + a * 2);
          ponto(cam, Math.round(x), Math.round(y), i % 3 === 0 ? [255, 255, 236, 255] : P.cor[1]);
        }
      }
      return cam;
    }

    function cabecaCam() {
      const cam = tela(q.w, q.h);
      carimbarCabeca(cam, cabeca(v, pose.expr || 'normal'), P, cab, ang);
      return cam;
    }

    colar(q, braco(ombroT, pose.mT, pose.eT, pose.aT, true));
    colar(q, perna(quadrilT, pose.pT, pose.kT, pose.dT, true));
    colar(q, tronco());
    colar(q, perna(quadrilF, pose.pF, pose.kF, pose.dF, false));
    if (pose.frenteAtras) { colar(q, braco(ombroF, pose.mF, pose.eF, pose.aF, false)); colar(q, cabecaCam()); }
    else { colar(q, cabecaCam()); colar(q, braco(ombroF, pose.mF, pose.eF, pose.aF, false)); }
    return q;
  }

  // ---------------------------------------------------------------- saída
  function folha(visual) {
    const v = normalizar(visual), P = cores(v);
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
    o.corChapeu = longe(ROUPAS, [v.corChapeu, o.corRoupa])[0];
    return o;
  }

  // cria a textura (spritesheet de 64 x 80) com o nome chave
  function registrar(scene, chave, visual) {
    const f = folha(visual);
    const cv = document.createElement('canvas');
    cv.width = f.w; cv.height = f.h;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(f.w, f.h);
    img.data.set(f.d);
    ctx.putImageData(img, 0, 0);
    if (scene.textures.exists(chave)) scene.textures.remove(chave);
    return scene.textures.addSpriteSheet(chave, cv, { frameWidth: QUADRO.w, frameHeight: QUADRO.h });
  }

  const Lutadores = { QUADRO, TOTAL, POSES, folha, trocarCor, registrar };
  root.Lutadores = Lutadores;
  if (typeof module !== 'undefined' && module.exports) module.exports = Lutadores;
})(typeof window !== 'undefined' ? window : globalThis);
