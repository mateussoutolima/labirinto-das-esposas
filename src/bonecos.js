// Bonecos por peças: o visual de cada marido (visual: {...} no arquivo dele em maridos/) vira o
// boneco andando (160 x 16, 10 quadros) e o retrato (48 x 48), desenhados na hora, pixel a pixel.
// Com visual.rosto, os dois vêm prontos: o retrato de src/rostos.js (64 x 64) e o boneco de
// src/bonecos-mundo.js (24 x 24); cabelo, barba, óculos e chapéu do visual não mudam o rosto.
// Usado pelo jogo (Bonecos.registrar, no Boot) e pela página de edição (editor/index.html).
//
// Quadros do boneco andando: 0 frente, 1 costas, 2 lado, 3 frente, 4-5 andando de frente,
// 6-7 andando de costas, 8-9 andando de lado (o lado olha para a direita; o jogo espelha).
(function (root) {
  // ---------------------------------------------------------------- opções (a página usa os nomes)
  // rosto desenhado a partir do retrato (src/rostos.js); 'pecas' monta com cabelo, barba, óculos e chapéu
  const NOMES_ROSTO = { nego: 'Nego', bruno: 'Bruno', jureg: 'Jureg', castelo: 'Castelo', kitcao: 'Kitcao', sulei: 'Sulei', braulio: 'Braulio' };
  const OPCOES = {
    rosto: Object.assign({ pecas: 'Montado por peças' }, ...Object.keys(root.Rostos || {}).map((k) => ({ [k]: 'Desenhado: ' + (NOMES_ROSTO[k] || k) }))),
    cabelo: { curto: 'Curto', ondulado: 'Ondulado', cacheado: 'Cacheado', volumoso: 'Volumoso', liso: 'Liso com franja', medio: 'Médio (até o queixo)', raspado: 'Raspado', careca: 'Careca' },
    barba: { nenhuma: 'Sem barba', bigode: 'Bigode', cavanhaque: 'Cavanhaque', curta: 'Barba curta', cheia: 'Barba cheia' },
    oculos: { nenhum: 'Sem óculos', quadrado: 'Quadrado', redondo: 'Redondo', escuro: 'Óculos escuros' },
    chapeu: { nenhum: 'Sem chapéu', bone: 'Boné', gorro: 'Gorro', palha: 'Chapéu de palha', bandana: 'Bandana' },
    roupa: { camiseta: 'Camiseta', listrada: 'Camiseta listrada', camisa: 'Camisa social', terno: 'Terno e gravata-borboleta', moletom: 'Moletom', regata: 'Regata', semcamisa: 'Sem camisa' },
    calca: { comprida: 'Calça comprida', bermuda: 'Bermuda' },
    pes: { sapato: 'Sapato', tenis: 'Tênis', descalco: 'Descalço' },
    corpo: { magro: 'Magro', normal: 'Normal', largo: 'Largo' },
  };
  const PELES = ['#fbe0c8', '#f0c4a6', '#e2aa82', '#c68c62', '#9a6440', '#6e4428'];
  const PADRAO = {
    pele: '#f0c4a6', cabelo: 'curto', corCabelo: '#4a3426', barba: 'nenhuma', corBarba: '#4a3426',
    oculos: 'nenhum', chapeu: 'nenhum', corChapeu: '#d04848', roupa: 'camiseta', corRoupa: '#3a6ab0',
    corRoupa2: '#f4f0e8', corCalca: '#3e4a6c', corpo: 'normal', corrente: false, mecha: false, tatuagem: false, rosto: 'pecas', calca: 'comprida', pes: 'sapato',
  };
  const CORES = ['pele', 'corCabelo', 'corBarba', 'corChapeu', 'corRoupa', 'corRoupa2', 'corCalca'];

  // visual completo e seguro (o que não vier, ou vier errado, fica no padrão)
  function normalizar(v) {
    const o = Object.assign({}, PADRAO);
    if (!v || typeof v !== 'object') return o;
    for (const k of CORES) if (typeof v[k] === 'string' && /^#[0-9a-f]{6}$/i.test(v[k])) o[k] = v[k].toLowerCase();
    for (const k of Object.keys(OPCOES)) if (Object.prototype.hasOwnProperty.call(OPCOES[k], v[k])) o[k] = v[k];
    for (const k of ['corrente', 'mecha', 'tatuagem']) if (typeof v[k] === 'boolean') o[k] = v[k];
    return o;
  }

  // ---------------------------------------------------------------- cores
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
  const mix = (c, alvo, t) => [0, 1, 2].map((i) => Math.round(c[i] + (alvo - c[i]) * t)).concat(255);
  const escuro = (c, t) => mix(c, 0, t || 0.22);
  const claro = (c, t) => mix(c, 255, t || 0.28);
  const CONTORNO = [24, 20, 36, 255];

  function paleta(v) {
    const pele = hex(v.pele), cab = hex(v.corCabelo), bar = hex(v.corBarba), rou = v.roupa === 'semcamisa' ? pele : hex(v.corRoupa);
    const cha = hex(v.corChapeu);
    return {
      s: pele, S: escuro(pele, 0.14), H: cab, k: claro(cab, 0.22), b: bar, e: [40, 26, 22, 255], m: [250, 250, 246, 255],
      t: rou, T: escuro(rou, 0.25), r: hex(v.corRoupa2), w: [250, 250, 246, 255], p: hex(v.corCalca), f: [52, 38, 32, 255],
      o: [24, 20, 24, 255], l: [190, 220, 240, 255], c: cha, C: escuro(cha, 0.28), g: [184, 180, 176, 255],
      j: [214, 218, 226, 255], R: [126, 46, 50, 255],
    };
  }

  // ---------------------------------------------------------------- boneco andando (16 x 16)
  // Moldes: frente e costas são a metade esquerda (8 colunas, espelhada); o lado olha para a
  // esquerda (16 colunas). '.' deixa o que estava por baixo.
  const CABECA = {
    F: ['........', '........', '........', '....ssss', '...sssss', '...sssss', '...ssesS', '...sssss', '...sssss', '....ssmm', '.....sss'],
    B: ['........', '........', '........', '....ssss', '...sssss', '...sssss', '...sssss', '...sssss', '...sssss', '....ssss', '.....sss'],
    S: ['................', '................', '................', '......ssssss....', '.....ssssssss...', '.....ssssssss...',
      '.....sessssss...', '....ssssssss....', '.....sssssss....', '.....mmsssss....', '......ssss......'],
  };
  const CABELO = {
    curto: {
      F: ['........', '.....HHH', '....HkkH', '...HHHHH', '...HH...', '...H....'],
      B: ['........', '.....HHH', '....HkkH', '...HHHHH', '...HHHHH', '...HHHHH', '...HHHHH', '....HHHH', '.....HHH'],
      S: ['................', '.......HHHHH....', '......HkkHHHH...', '.....HHHHHHHH...', '........HHHHH...', '.........HHHH...', '...........HH...', '...........HH...', '...........H....'],
    },
    ondulado: {
      F: ['........', '....HkHH', '...HHkHk', '...HkHHH', '...HH...', '...H....'],
      B: ['........', '....HkHH', '...HHkHk', '...HkHHH', '...HHHkH', '...HkHHH', '...HHHHH', '....HHHH', '.....HHH'],
      S: ['................', '......HkHHkH....', '.....HHkHHHkHH..', '.....HkHHHkHkH..', '........HHHkH...', '.........HHHH...', '...........HH...', '...........HH...', '...........H....'],
    },
    cacheado: {
      F: ['........', '....H.HH', '...HkHkH', '...HHkHk', '...HH...', '...H....'],
      B: ['........', '....H.HH', '...HkHkH', '...HHkHk', '...HkHHH', '...HHHkH', '...HHHHH', '....HHHH', '.....HHH'],
      S: ['................', '......H.HH.HH...', '.....HkHHkHHHH..', '.....HHkHHHkHH..', '........HHHHH...', '.........HHHH...', '...........HH...', '...........HH...', '...........H....'],
    },
    volumoso: {
      F: ['....HHHH', '..HHkHHk', '..HkHHkH', '..HHkHHH', '..HHH...', '..HH....', '..H.....'],
      B: ['....HHHH', '..HHkHHk', '..HkHHkH', '..HHkHHH', '..HHHkHH', '..HkHHHH', '..HHHHHH', '...HHHHH', '....HHHH'],
      S: ['......HHHHH.....', '....HHkHHkHHH...', '...HkHHkHHHkHH..', '....HHkHHHkHHH..', '........HHHHHH..', '.........HHHHH..', '..........HHH...', '..........HHH...', '...........H....'],
    },
    liso: {
      F: ['........', '.....HHH', '....HHkk', '...HHHHH', '...HHHHs', '...H....'],
      B: ['........', '.....HHH', '....HHkk', '...HHHHH', '...HHHHH', '...HHHHH', '...HHHHH', '....HHHH', '.....HHH'],
      S: ['................', '.......HHHHH....', '......HHkkHHH...', '.....HHHHHHHH...', '.....HHHHHHHH...', '.........HHHH...', '..........HHH...', '...........HH...', '...........H....'],
    },
    medio: {
      F: ['........', '....HkHH', '...HHkHk', '..HkHHHH', '..HHHk..', '..HH....', '..HH....', '..HH....', '..H.....'],
      B: ['........', '....HkHH', '...HHkHk', '..HkHHHH', '..HHHkHH', '..HkHHHH', '..HHHHHH', '..HHHkHH', '..HHHHHH', '...HHHHH'],
      S: ['................', '......HkHHkH....', '.....HHkHHHHkH..', '.....HkHHHHkHH..', '.....kk.HHHHHH..', '.........HHHHH..', '..........HHHH..', '..........HHHH..', '..........HHH...', '...........HH...'],
    },
    raspado: {
      F: ['........', '........', '.....HHH', '....HHHH', '...H....'],
      B: ['........', '........', '.....HHH', '....HHHH', '...HHHHH', '...HHHHH', '....HHHH'],
      S: ['................', '................', '.......HHHH.....', '......HHHHHHH...', '.........HHHH...', '...........HH...'],
    },
    careca: {
      F: ['........', '........', '.....sss', '.....ws.'],
      B: ['........', '........', '.....sss'],
      S: ['................', '................', '.......ssss.....', '........ws......'],
    },
  };
  const BARBA = {
    nenhuma: { F: [], S: [] },
    bigode: { F: ['', '', '', '', '', '', '', '', '.....bbb'], S: ['', '', '', '', '', '', '', '', '....bbb.........'] },
    cavanhaque: { F: ['', '', '', '', '', '', '', '', '.....bbb', '', '......bb'], S: ['', '', '', '', '', '', '', '', '....bbb.........', '', '......bb........'] },
    curta: {
      F: ['', '', '', '', '', '', '', '...b....', '...b.bbb', '....bb..', '.....bbb'],
      S: ['', '', '', '', '', '', '', '..........b.....', '.....bb...b.....', '.......bbbb.....', '......bbbb......'],
    },
    cheia: {
      F: ['', '', '', '', '', '', '', '...b....', '...bbbbb', '...bbb..', '....bbbb'],
      S: ['', '', '', '', '', '', '', '..........b.....', '....bbbbbbb.....', '.......bbbbb....', '.....bbbbbb.....'],
    },
  };
  const OCULOS = {
    nenhum: { F: [], S: [] },
    quadrado: { F: ['', '', '', '', '', '...oooo.', '...ol.oo', '...oooo.'], S: ['', '', '', '', '', '....ooo.........', '....o.oooo......', '....ooo.........'] },
    redondo: { F: ['', '', '', '', '', '....oo..', '...ol.oo', '....oo..'], S: ['', '', '', '', '', '.....o..........', '....o.oooo......', '.....o..........'] },
    escuro: { F: ['', '', '', '', '', '...oooo.', '...olooo', '....oo..'], S: ['', '', '', '', '', '....ooo.........', '....olooooo.....', '....ooo.........'] },
  };
  const CHAPEU = {
    nenhum: { F: [], B: [], S: [] },
    bone: {
      F: ['........', '.....ccc', '....cccc', '...ccccc', '..CCCCCC'],
      B: ['........', '.....ccc', '....cccc', '...ccccc', '...ccCCC'],
      S: ['................', '.......ccccc....', '......ccccccc...', '.....cccccccc...', '..CCCCC.........'],
    },
    gorro: {
      F: ['......cc', '....cccc', '...ccccc', '...CCCCC'],
      B: ['......cc', '....cccc', '...ccccc', '...CCCCC'],
      S: ['........cc......', '......cccccc....', '.....cccccccc...', '.....CCCCCCCC...'],
    },
    palha: {
      F: ['.....ccc', '....cccc', '....CCCC', '.ccccccc'],
      B: ['.....ccc', '....cccc', '....CCCC', '.ccccccc'],
      S: ['.......ccccc....', '......ccccccc...', '......CCCCCCC...', '..cccccccccccc..'],
    },
    bandana: {
      F: ['', '', '....cccc', '...ccccc', '...C....'],
      B: ['', '', '....cccc', '...ccccc', '...ccccc', '.......C', '......CC'],
      S: ['', '', '......cccccc....', '.....cccccccc...', '.....c......CC..', '............CC..'],
    },
  };

  // corpo (linhas 11 a 15), por largura: torso, braços e pernas
  function corpo(v, vista) {
    const largo = v.corpo === 'largo';
    const px = []; // [x, y, letra]
    const torso = (y, x0, x1) => { for (let x = x0; x <= x1; x++) px.push([x, y, 'roupa']); };
    if (vista === 'S') {
      const [a, b] = largo ? [4, 11] : [6, 9];
      torso(11, a, b); torso(12, a, b); torso(13, a, b);
      px.push([largo ? 5 : 7, 13, 's']); // braço
      for (let x = a + (largo ? 1 : 0); x <= b - (largo ? 1 : 0); x++) px.push([x, 14, 'p']);
    } else {
      if (largo) { torso(11, 1, 14); torso(12, 1, 14); torso(13, 2, 13); px.push([1, 13, 's'], [14, 13, 's']); for (let x = 2; x <= 13; x++) px.push([x, 14, 'p']); }
      else { torso(11, 4, 11); torso(12, 4, 11); torso(13, 5, 10); px.push([3, 13, 's'], [12, 13, 's']); for (let x = 5; x <= 10; x++) px.push([x, 14, 'p']); }
    }
    // cor de cada pixel da roupa conforme o estilo
    const ext = largo ? (vista === 'S' ? [4, 11] : [1, 14]) : (vista === 'S' ? [6, 9] : [4, 11]);
    return px.map(([x, y, l]) => {
      if (l !== 'roupa') return [x, y, l];
      const borda = x === ext[0] || x === ext[1];
      const meio = x === 7 || x === 8;
      switch (v.roupa) {
        case 'listrada': return [x, y, y === 12 ? 'r' : 't'];
        case 'terno':
          if (vista === 'F' && y === 11 && x >= 6 && x <= 9) return [x, y, 'R'];
          if (vista === 'F' && meio) return [x, y, 'w'];
          if (vista === 'S' && y === 11 && x === ext[0]) return [x, y, 'w'];
          return [x, y, 't'];
        case 'camisa':
          if (vista === 'F' && y === 11 && (x === 6 || x === 9)) return [x, y, 'w'];
          if (vista === 'F' && y === 12 && x === 7) return [x, y, 'T'];
          return [x, y, 't'];
        case 'moletom':
          if (y === 11) return [x, y, 'T'];
          if (vista === 'F' && y === 13 && x >= 6 && x <= 9) return [x, y, 'T'];
          return [x, y, 't'];
        case 'regata':
          if (y <= 12 && borda) return [x, y, 's'];
          return [x, y, 't'];
        default: // camiseta
          if (vista === 'F' && y === 11 && meio) return [x, y, 'T'];
          return [x, y, 't'];
      }
    });
  }
  const PES = {
    normal: { F: ['.....ff..ff.....', '....fff....ff...', '....ff....fff...'], S: ['.....ff.ff......', '...fff....ff....', '.....ff.fff.....'] },
    largo: { F: ['...fff....fff...', '..fff.....ff....', '...ff.....fff...'], S: ['.....fff.ff.....', '....fff....ff...', '......ff.fff....'] },
  };

  // aplica um molde sobre a grade (frente/costas: espelha a metade)
  function aplicar(grade, molde, cheio) {
    (molde || []).forEach((linha, y) => {
      if (!linha) return;
      const l = cheio ? linha : linha + linha.split('').reverse().join('');
      for (let x = 0; x < 16; x++) if (l[x] && l[x] !== '.') grade[y][x] = l[x];
    });
  }

  function quadro(v, vista, passo) {
    const g = Array.from({ length: 16 }, () => Array(16).fill('.'));
    const cheio = vista === 'S';
    aplicar(g, CABECA[vista], cheio);
    if (vista !== 'B') aplicar(g, BARBA[v.barba][vista === 'S' ? 'S' : 'F'], cheio);
    aplicar(g, CABELO[v.cabelo][vista], cheio);
    if (v.mecha && v.cabelo !== 'careca' && vista === 'F') { g[2][11] = 'g'; g[2][13] = 'g'; g[3][12] = 'g'; g[3][13] = 'g'; }
    if (v.mecha && v.cabelo !== 'careca' && vista === 'S') { g[3][10] = 'g'; g[4][11] = 'g'; }
    if (vista !== 'B') aplicar(g, OCULOS[v.oculos][vista === 'S' ? 'S' : 'F'], cheio);
    aplicar(g, CHAPEU[v.chapeu][vista], cheio);
    for (const [x, y, l] of corpo(v, vista)) g[y][x] = l;
    if (v.corrente && vista === 'F') { g[11][5] = 'j'; g[11][10] = 'j'; for (let x = 6; x <= 9; x++) g[12][x] = 'j'; }
    if (v.corrente && vista === 'S') { g[11][7] = 'j'; g[12][6] = 'j'; }
    const pes = PES[v.corpo === 'largo' ? 'largo' : 'normal'][vista === 'S' ? 'S' : 'F'][passo];
    for (let x = 0; x < 16; x++) if (pes[x] !== '.') g[15][x] = pes[x];
    // o lado é desenhado olhando para a esquerda; no jogo, o quadro de lado olha para a direita
    return vista === 'S' ? g.map((r) => r.slice().reverse()) : g;
  }

  // ---------------------------------------------------------------- tela de pixels
  function tela(w, h) { return { w, h, d: new Uint8ClampedArray(w * h * 4) }; }
  function ponto(t, x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= t.w || y >= t.h || !c) return;
    const i = (y * t.w + x) * 4;
    t.d[i] = c[0]; t.d[i + 1] = c[1]; t.d[i + 2] = c[2]; t.d[i + 3] = c[3] == null ? 255 : c[3];
  }
  function contorno(t, cor) {
    const c = cor || CONTORNO, src = new Uint8ClampedArray(t.d);
    const cheio = (x, y) => x >= 0 && y >= 0 && x < t.w && y < t.h && src[(y * t.w + x) * 4 + 3] > 0;
    for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) {
      if (cheio(x, y)) continue;
      if (cheio(x + 1, y) || cheio(x - 1, y) || cheio(x, y + 1) || cheio(x, y - 1)) ponto(t, x, y, c);
    }
  }
  function mundoTela(visual) {
    const v = normalizar(visual), P = paleta(v);
    if (root.BonecosMundo && BonecosMundo.tem(v)) return BonecosMundo.folha(v, CONTORNO); // desenhado à mão, 24 x 24
    const frente = quadro(v, 'F', 0), costas = quadro(v, 'B', 0), lado = quadro(v, 'S', 0);
    const quadros = [frente, costas, lado, frente, quadro(v, 'F', 1), quadro(v, 'F', 2), quadro(v, 'B', 1), quadro(v, 'B', 2), quadro(v, 'S', 1), quadro(v, 'S', 2)];
    const t = tela(160, 16);
    quadros.forEach((g, k) => {
      const q = tela(16, 16);
      g.forEach((linha, y) => linha.forEach((l, x) => { if (l !== '.') ponto(q, x, y, P[l]); }));
      contorno(q);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const i = (y * 16 + x) * 4;
        if (q.d[i + 3]) ponto(t, k * 16 + x, y, [q.d[i], q.d[i + 1], q.d[i + 2], q.d[i + 3]]);
      }
    });
    return t;
  }

  // ---------------------------------------------------------------- retrato (48 x 48)
  function elipse(t, x0, y0, x1, y1, c, filtro) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2 + 0.5, ry = (y1 - y0) / 2 + 0.5;
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1 && (!filtro || filtro(x, y))) ponto(t, x, y, typeof c === 'function' ? c(x, y) : c);
    }
  }
  function ret(t, x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) ponto(t, x, y, typeof c === 'function' ? c(x, y) : c); }
  function linha(t, x0, y0, x1, y1, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) ponto(t, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
  }
  function poligono(t, pts, c) {
    const ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      for (let x = 0; x < t.w; x++) {
        let dentro = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i], [xj, yj] = pts[j];
          if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
        }
        if (dentro) ponto(t, x, y, c);
      }
    }
  }
  const naCara = (x, y) => { const dx = (x - 23.5) / 11, dy = (y - 24) / 14.5; return dx * dx + dy * dy <= 1; };

  // o busto desenhado a partir do retrato (64 x 64)
  function retratoPronto(R) {
    const linhas = R.retrato.split('/'), pal = R.cores.split(' ').map((c) => hex('#' + c)), t = tela(64, 64);
    const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    linhas.forEach((l, y) => { for (let x = 0; x < l.length; x++) if (l[x] !== '.') ponto(t, x, y, pal[L.indexOf(l[x])]); });
    return t;
  }
  function retratoTela(visual) {
    const v = normalizar(visual), P = paleta(v);
    if (root.Rostos && root.Rostos[v.rosto]) return retratoPronto(root.Rostos[v.rosto]);
    const t = tela(48, 48);
    const H = P.H, K = P.k, pele = P.s, peleD = P.S;
    // roupa
    const listra = (x, y) => (v.roupa === 'listrada' && y % 4 === 1 ? P.r : P.t);
    if (v.roupa === 'regata') {
      elipse(t, 2, 36, 45, 64, pele);
      poligono(t, [[13, 40], [18, 36], [30, 36], [35, 40], [37, 48], [11, 48]], P.t);
    } else elipse(t, 2, 36, 45, 64, listra);
    if (v.roupa === 'moletom') { elipse(t, 12, 33, 35, 43, P.T); linha(t, 20, 40, 20, 46, P.w); linha(t, 27, 40, 27, 46, P.w); }
    ret(t, 19, 30, 28, 39, peleD); // pescoço
    if (v.roupa === 'terno') {
      poligono(t, [[17, 37], [24, 47], [31, 37]], P.w);
      poligono(t, [[14, 38], [19, 37], [24, 47], [21, 47]], P.T); poligono(t, [[34, 38], [29, 37], [24, 47], [27, 47]], P.T);
      poligono(t, [[19, 38], [24, 40], [29, 38], [29, 42], [24, 40], [19, 42]], P.R);
    } else if (v.roupa === 'camisa') {
      poligono(t, [[17, 36], [24, 40], [21, 43]], P.w); poligono(t, [[31, 36], [24, 40], [27, 43]], P.w);
      for (let y = 42; y < 48; y += 3) ponto(t, 24, y, P.T);
    } else if (v.roupa !== 'moletom') {
      for (let a = 0; a <= 180; a += 6) ponto(t, 23.5 + 7.5 * Math.cos((a * Math.PI) / 180), 37 + 4 * Math.sin((a * Math.PI) / 180), P.T);
    }
    if (v.corrente) for (let a = 10; a <= 170; a += 4) ponto(t, 23.5 + 8 * Math.cos((a * Math.PI) / 180), 36 + 6 * Math.sin((a * Math.PI) / 180), a % 12 < 4 ? [255, 255, 255, 255] : P.j);
    // cabelo de trás (antes do rosto)
    const atras = {
      curto: () => elipse(t, 11, 4, 36, 24, H),
      ondulado: () => { elipse(t, 11, 4, 36, 24, H); for (const [cx, cy] of [[13, 12], [16, 7], [21, 4], [27, 4], [31, 7], [34, 12]]) elipse(t, cx - 4, cy - 3, cx + 4, cy + 3, H); },
      cacheado: () => { elipse(t, 10, 3, 37, 24, H); for (let i = 0; i < 9; i++) { const a = Math.PI + (i * Math.PI) / 8; elipse(t, 23.5 + 13 * Math.cos(a) - 3, 15 + 12 * Math.sin(a) - 3, 23.5 + 13 * Math.cos(a) + 3, 15 + 12 * Math.sin(a) + 3, H); } },
      volumoso: () => { elipse(t, 8, 1, 39, 26, H); for (let i = 0; i < 11; i++) { const a = Math.PI + (i * Math.PI) / 10; elipse(t, 23.5 + 15 * Math.cos(a) - 4, 15 + 13 * Math.sin(a) - 4, 23.5 + 15 * Math.cos(a) + 4, 15 + 13 * Math.sin(a) + 4, H); } },
      liso: () => elipse(t, 11, 4, 36, 26, H),
      medio: () => { elipse(t, 10, 3, 37, 26, H); ret(t, 10, 16, 15, 28, H); ret(t, 32, 16, 37, 28, H); elipse(t, 9, 24, 16, 31, H); elipse(t, 31, 24, 38, 31, H); },
      raspado: () => elipse(t, 12, 7, 35, 22, H),
      careca: () => {},
    }[v.cabelo];
    atras();
    elipse(t, 10, 20, 14, 27, pele); elipse(t, 33, 20, 37, 27, pele); // orelhas
    elipse(t, 13, 10, 34, 38, pele); // rosto
    // cabelo da frente
    const frente = {
      curto: () => { poligono(t, [[13, 18], [14, 10], [19, 7], [28, 7], [33, 10], [34, 18], [31, 12], [24, 13], [16, 12]], H); linha(t, 19, 9, 27, 8, K); },
      ondulado: () => { poligono(t, [[13, 18], [14, 11], [19, 9], [24, 10], [29, 8], [33, 11], [34, 18], [31, 13], [25, 14], [17, 13]], H); for (const [cx, cy] of [[16, 8], [21, 5], [26, 6], [19, 11], [24, 9]]) { ponto(t, cx - 2, cy, K); ponto(t, cx - 1, cy - 1, K); ponto(t, cx, cy - 1, K); ponto(t, cx + 1, cy, K); } },
      cacheado: () => { for (const [cx, cy] of [[15, 12], [19, 10], [23, 9], [27, 10], [31, 12], [17, 7], [22, 5], [27, 6], [32, 9]]) { elipse(t, cx - 2.5, cy - 2.5, cx + 2.5, cy + 2.5, H); ponto(t, cx - 1, cy - 1, K); } },
      volumoso: () => { for (const [cx, cy] of [[14, 12], [18, 9], [23, 8], [28, 9], [33, 12], [16, 5], [22, 3], [28, 4], [32, 7]]) { elipse(t, cx - 3, cy - 3, cx + 3, cy + 3, H); ponto(t, cx - 1, cy - 1, K); } },
      liso: () => { poligono(t, [[13, 20], [14, 10], [20, 6], [29, 7], [34, 12], [34, 18], [30, 15], [28, 17], [25, 15], [22, 17], [19, 15], [16, 18]], H); linha(t, 18, 9, 27, 8, K); },
      medio: () => { poligono(t, [[12, 24], [13, 11], [19, 7], [28, 7], [34, 11], [35, 24], [32, 16], [27, 12], [20, 13], [15, 16]], H); linha(t, 18, 9, 26, 8, K); linha(t, 13, 16, 13, 26, K); linha(t, 34, 16, 34, 26, K); ret(t, 12, 18, 14, 27, H); ret(t, 33, 18, 35, 27, H); },
      raspado: () => elipse(t, 13, 9, 34, 22, (x, y) => ((x + y) % 3 ? H : K), (x, y) => y <= 14),
      careca: () => { ponto(t, 19, 13, P.w); ponto(t, 20, 12, P.w); ponto(t, 21, 12, P.w); },
    }[v.cabelo];
    frente();
    if (v.mecha && v.cabelo !== 'careca') for (const [cx, cy] of [[31, 8], [33, 12], [33, 16]]) elipse(t, cx - 2.5, cy - 2.5, cx + 2.5, cy + 2.5, P.g, (x, y) => !naCara(x, y) || y < 15);
    // sobrancelhas, olhos, nariz
    const sob = v.cabelo === 'careca' ? P.b : H;
    linha(t, 16, 16, 21, 16, sob); linha(t, 16, 17, 21, 17, sob); linha(t, 26, 16, 31, 16, sob); linha(t, 26, 17, 31, 17, sob);
    for (const x of [18, 28]) { ret(t, x, 20, x + 1, 22, P.e); ponto(t, x, 20, P.w); }
    linha(t, 23, 23, 22, 27, peleD); linha(t, 22, 27, 25, 27, peleD);
    // barba
    const barba = {
      nenhuma: () => {},
      bigode: () => poligono(t, [[17, 30], [20, 28], [23, 28], [24, 29], [25, 28], [28, 28], [31, 30], [27, 30], [24, 30], [21, 30]], P.b),
      cavanhaque: () => { poligono(t, [[18, 30], [20, 28], [24, 29], [28, 28], [30, 30], [24, 30]], P.b); poligono(t, [[20, 35], [24, 40], [28, 35], [26, 37], [22, 37]], P.b); ret(t, 21, 35, 27, 37, P.b); },
      curta: () => { const c = mix(P.b, 0, 0), c2 = mix(P.b, 255, 0.12); elipse(t, 13, 10, 34, 38, (x, y) => ((x + y) % 3 === 0 ? c2 : c), (x, y) => (y >= 29 && !(y <= 30 && x >= 20 && x <= 27)) || (y >= 23 && (x <= 15 || x >= 32))); poligono(t, [[18, 30], [20, 28], [24, 29], [28, 28], [30, 30], [24, 30]], P.b); },
      cheia: () => { elipse(t, 13, 10, 34, 40, P.b, (x, y) => y >= 25 || (y >= 20 && (x <= 15 || x >= 32))); elipse(t, 14, 27, 33, 41, P.b); },
    }[v.barba];
    barba();
    // boca (sorriso)
    elipse(t, 19, 28, 29, 34, P.R, (x, y) => y >= 31);
    linha(t, 20, 31, 28, 31, P.w);
    // óculos
    if (v.oculos === 'quadrado') { for (const x0 of [14, 25]) { ret(t, x0, 18, x0 + 8, 18, P.o); ret(t, x0, 24, x0 + 8, 24, P.o); ret(t, x0, 18, x0, 24, P.o); ret(t, x0 + 8, 18, x0 + 8, 24, P.o); } linha(t, 22, 20, 25, 20, P.o); }
    if (v.oculos === 'redondo') { for (const x0 of [14, 25]) for (let a = 0; a < 360; a += 8) ponto(t, x0 + 4 + 4.3 * Math.cos((a * Math.PI) / 180), 21 + 4.3 * Math.sin((a * Math.PI) / 180), P.o); linha(t, 22, 20, 25, 20, P.o); }
    if (v.oculos === 'escuro') { for (const x0 of [14, 25]) { elipse(t, x0, 18, x0 + 8, 25, P.o); ponto(t, x0 + 2, 20, P.w); ponto(t, x0 + 3, 20, P.w); } linha(t, 22, 20, 25, 20, P.o); }
    // chapéu
    const C = P.c, CD = P.C;
    if (v.chapeu === 'bone') { elipse(t, 11, 2, 36, 20, C, (x, y) => y <= 14); elipse(t, 9, 12, 38, 19, CD, (x, y) => y >= 14); ponto(t, 23, 3, CD); ponto(t, 24, 3, CD); }
    if (v.chapeu === 'gorro') { elipse(t, 11, 1, 36, 22, C, (x, y) => y <= 15); ret(t, 11, 11, 36, 16, CD); for (let x = 12; x <= 35; x += 3) linha(t, x, 11, x, 16, C); elipse(t, 20, -3, 27, 4, P.w); }
    if (v.chapeu === 'palha') { elipse(t, 1, 10, 46, 20, C); elipse(t, 12, 0, 35, 16, C, (x, y) => y <= 14); ret(t, 12, 10, 35, 12, CD); for (let x = 3; x <= 44; x += 4) ponto(t, x, 15, CD); }
    if (v.chapeu === 'bandana') { ret(t, 13, 9, 34, 13, C); elipse(t, 13, 2, 34, 22, C, (x, y) => y <= 9); for (let x = 15; x <= 33; x += 4) ponto(t, x, 11, P.w); elipse(t, 34, 11, 40, 16, CD); ret(t, 38, 15, 40, 22, CD); }
    contorno(t);
    return t;
  }

  // ---------------------------------------------------------------- saída
  function canvasDe(t, escala) {
    const e = escala || 1;
    const cv = document.createElement('canvas');
    cv.width = t.w * e; cv.height = t.h * e;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(t.w, t.h);
    img.data.set(t.d);
    if (e === 1) { ctx.putImageData(img, 0, 0); return cv; }
    const tmp = canvasDe(t, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tmp, 0, 0, cv.width, cv.height);
    return cv;
  }
  const mundo = (visual, escala) => canvasDe(mundoTela(visual), escala);
  // tamanho do quadro do boneco andando: 16 (por peças) ou 24 (rosto desenhado)
  const quadroDe = (visual) => { const l = root.BonecosMundo && BonecosMundo.tem(normalizar(visual)) ? BonecosMundo.LADO : 16; return { frameWidth: l, frameHeight: l }; };
  const retrato = (visual, escala) => canvasDe(retratoTela(visual), escala);

  // No Boot do jogo: cria as texturas de quem tem visual e aponta o boneco para elas.
  function registrar(scene) {
    (root.CONFIG && CONFIG.noivos || []).forEach((n, i) => {
      if (!n.visual) return;
      const id = 'v' + i;
      for (const k of ['noivo_' + id, 'noivo_' + id + '_mundo']) if (scene.textures.exists(k)) scene.textures.remove(k);
      scene.textures.addSpriteSheet('noivo_' + id + '_mundo', mundo(n.visual), quadroDe(n.visual));
      scene.textures.addCanvas('noivo_' + id, retrato(n.visual));
      n.boneco = id;
    });
  }

  root.Bonecos = { OPCOES, PELES, PADRAO, normalizar, mundo, quadroDe, retrato, registrar, paleta, CONTORNO, pixels: { mundo: mundoTela, retrato: retratoTela } };
})(typeof window !== 'undefined' ? window : globalThis);
