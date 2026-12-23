// Bonecos pequenos dos maridos com rosto desenhado (visual.rosto): andam no labirinto, no Mercado e na
// Corrida de Kite. Cada quadro tem 24 x 24 (aparece no tamanho de um de 16: G.groomLook devolve a
// escala), na mesma ordem dos bonecos por peças (src/bonecos.js):
//   0 frente, 1 costas, 2 lado, 3 frente, 4-5 andando de frente, 6-7 de costas, 8-9 de lado (direita).
// As cabeças são desenhadas à mão, 18 x 15: F de frente (9 letras = metade esquerda, espelhada; 18 =
// linha inteira) e S de lado, olhando para a direita. As costas saem do contorno da frente.
//   H h k cabelo (médio, escuro, claro)   b B barba (média, escura)   s S L pele (base, sombra, luz)
//   e olho   w branco   r boca   o óculos   g grisalho
(function (root) {
  const LADO = 24;
  const CABECAS = {
    nego: {
      cores: { H: '#2a1816', h: '#180e0e', k: '#5e3a30', b: '#684232', B: '#4c3028' },
      F: ['....H.HH.', '..HHkHHkH', '.HkHHkHHH', 'HHHkHHHkH', 'HHHHssssH', 'HHsssssss', 'HHshhhsss', '.Hsswesss', '.ssswesss', '.SbsssssS', '..bbshhhh', '..bbbwwww', '..Bbbbwww', '...bbbbbb', '....BBBBB'],
      S: ['......HHH.HH......', '....HkHHHkHHH.....', '..HHHHkHHHHkHH....', '.HkHHHHkHHHHHHH...', '.HHHkHHHHHsssss...', '.HkHHHHHssssHss...', '.HHHHkHHsshhhhs...', '..HHHHHssssswes...', '..HHkssHsssswess..', '...HHsSbssssssss..', '...HHssbbsshhhhs..', '....H.bbbbswwww...', '......Bbbbbwww....', '.......BbbbbbB....', '........BBBBB.....'],
    },
    bruno: {
      cores: { H: '#4e342e', h: '#2c1c1a', k: '#8e5a48', b: '#30201c', B: '#30201c' },
      F: ['......H..HH..H....', '..H..HHkHHkHHH....', '...HHkkHHHkkHHkH..', '.HHHkHHkHHHkHHHHH.', 'HHkHHHHHHkHHHkHHkH', '.HHHHsHHssHHsHHHH.', 'HHHHssssssssssHHHH', '.HHshhhsssshhhsHH.', 'HHHsswessssewssHHH', '.sHsswessssewssHs.', '.SsssssssSssssssS.', '...ssshhhhhhsss...', '...sssswwwwssss...', '....sssshhssss....', '......shhhhs......'],
      S: ['.....H..HH..H.....', '..H.HHHkHHkHH.....', '...HkkHHHkkHHkH...', '.HHkHHHkHHHHkHHH..', '..HHHkHHHHkHHHHH..', '.HHHHHHHHHsHssH...', '.HkHHHHHHssssss...', 'HHHHHkHHsshhhss...', '..HHHsHHssswess...', '.HHHsSsHssswesss..', '...HHssssssssssS..', '....Hsssssshhhh...', '......ssssswwws...', '.......sssshhs....', '.........shhh.....'],
    },
    jureg: {
      cores: { H: '#4a3434', h: '#2c1e20', k: '#664a4a', b: '#2c1e20', B: '#2c1e20' },
      F: ['....hhhhh', '..hhHkkHH', '.hHHHHHHH', '.hHhhhhhh', '.hHssssss', '.hsLsssss', '.hsshhhss', '.hsswesss', 'ssssweSss', 'SsssssssS', '..sshhhhh', '..ssswwww', '..Sssssss', '...Ssssss', '....SSsss'],
      S: ['......hhhhhh......', '....hhHkkHHHh.....', '...hHHHHHHHHhh....', '..hHHHHHHhhsssL...', '..hHHHHHhssssss...', '..hHHHHhsssssss...', '..hHHHhhsshhhss...', '..hHHHhssswesss...', '...hHssSsswesss...', '...hhsSsssssssss..', '....hsssssshhhhS..', '.....sssssswwws...', '.....SssssssssS...', '......SssssssS....', '.......SSssss.....'],
    },
    castelo: {
      cores: { H: '#6c4e3e', h: '#40281e', k: '#94705a', b: '#241a18', B: '#241a18' },
      F: ['.....HHkkHHHH.....', '...HHkkHHHkkHHH...', '..HkkHHHkkHHHkHHH.', '.HkHHHkkHHHkkHHHHH', '.HHHHHhhHHhhHHHkHH', '.HHhhsshhssssshHH.', '.ggsooossssooosgg.', '.gHowesoooosewoHg.', '.ssowesossosewoss.', '.SssooosSSsooossS.', '..ssshbbbbbbhsss..', '..ssssbwwwwbssss..', '..SSssssssssssSS..', '...SSsssbbsssSS...', '....SSSssssSSS....'],
      S: ['......HkkHHHH.....', '....HkkHHHkkHHH...', '...HkHHHkkHHHkHH..', '..HkHHHkHHHkkHHH..', '..HHHHkHHHhHHHHH..', '..HHHHHHHhsshssH..', '..HHgggHssooosss..', '..HHggoooowesoos..', '...HgsSssowesoss..', '...HHsssssooosso..', '....Hsssssbbbbbs..', '.....sssssswwwb...', '.....SSssssssss...', '......SSSssbbs....', '.......SSSSSS.....'],
    },
    kitcao: {
      cores: { H: '#3c2a26', h: '#20161a', k: '#5e4238', b: '#432e28', B: '#281a1a' },
      F: ['....HhHHh', '..HhHHhHH', '.HhHHhHHh', '.HHhHssss', 'HhHssssss', 'HHHssssss', 'HhsshhhSs', '.Hsseeess', '.sbsswess', '.SbssssSS', '..bbsbbbb', '..bbbbsss', '..bbbbbbb', '...bbbbbb', '....BbbBb'],
      S: ['......HhHHhH......', '....HhHHhHHhH.....', '...HHhHHhHHhHH....', '..HhHHhHHHssssL...', '..HHhHHhHssssss...', '..hHHhHHhssssss...', '..HHhHHhsshhhhs...', '..HhHHhHssseees...', '...HHsshssswess...', '...HhsSbssssssss..', '....Hssbbssbbbbs..', '.....Hbbbbbbsss...', '......bbbbbbbbb...', '.......bbbbbbbb...', '........BbbbbB....'],
    },
    sulei: {
      cores: { H: '#38241f', h: '#1c1214', k: '#6a463a', b: '#442c26', B: '#261a1a' },
      F: ['..H.HH.HH', '.HHkHHkHH', 'HHkHHkHHk', 'HkHHHHkHH', '.HHHkHHHH', '..hsssLss', '..hshhhss', '..Sswesss', '.ssswesss', '.SbssssSS', '..bbbbbbb', '..bbbwwww', '..Bbbbbbb', '..Bbbkbbb', '...BBbbbb'],
      S: ['....H.HH.HH.H.....', '...HHkHHkHHkHH....', '..HkHHkHHHkHHHH...', '..HHHkHHkHHHkHHH..', '...HHHHHHHHHHHHH..', '...hhhhSSsssssL...', '...hhhSSsshhhhs...', '....hhSSssswess...', '....hssSssswess...', '....ssSbssssssss..', '.....ssbbbsbbbbs..', '......bbbbbwwwb...', '......Bbbbbbbbb...', '.......Bbbkbbbb...', '........BBbbbB....'],
    },
    braulio: {
      cores: { H: '#5c3c2a', h: '#38241c', k: '#8c6242', b: '#784c34', B: '#583626' },
      nuca: 13, // o cabelo cobre a nuca até esta linha
      F: ['.....HHkkkHHH.....', '...HHkkHHkkHHHH...', '..HkkHHkkHHHkkHH..', '.HkHHHkHHHHHHkkHH.', '.HkHsssssssHHHkHH.', '.HHsLLssssssssHkH.', '.HHshhhsssshhhsHH.', '.HHsswessssewssHH.', '.HHsswessssewssHH.', '.sHssssSSSssssbHs.', '..HbsshhhhhhssbH..', '..hbbbwwwwwwbbbh..', '...bbbbbbbbbbbb...', '....bbbbbbbbbb....', '.....BBBBBBBB.....'],
      S: ['.....HHkkkHHHH....', '...HHkHHHkkkHHH...', '..HHkHHkkHHHkkHH..', '..HkHHkHHHkHHHHH..', '..HkHHkHHHHHsssH..', '..HHHkHHkHsssssL..', '..HkHHkHHshhhhss..', '..HkHHkHHsswess...', '..HHHHssHsswesss..', '...HHHsSbsssssss..', '...HHHsbbbshhhhs..', '..HHHHhbbbbwwwb...', '..HHHh.bbbbbbbb...', '...hh...bbbbbbb...', '.........BBBBB....'],
    },
  };
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
  const vezes = (c, k) => [0, 1, 2].map((i) => Math.max(0, Math.min(255, Math.round(c[i] * k[i])))).concat(255);
  const escuro = (c) => vezes(c, [0.72, 0.7, 0.78]);
  const inteira = (l) => (l.length === 18 ? l : l + l.split('').reverse().join(''));
  const PORTE = { magro: [8, 15], normal: [7, 16], largo: [6, 17] };

  function paleta(v, C) {
    const pele = hex((root.Rostos && root.Rostos[v.rosto] ? root.Rostos[v.rosto] : v).pele), P = {};
    for (const k of Object.keys(C.cores)) P[k] = hex(C.cores[k]);
    const rou = v.roupa === 'semcamisa' ? pele : hex(v.corRoupa), cal = hex(v.corCalca);
    return Object.assign(P, {
      s: pele, S: vezes(pele, [0.87, 0.74, 0.66]), L: vezes(pele, [1.06, 1.14, 1.2]), e: [26, 18, 24, 255], w: [252, 250, 244, 255], r: [150, 60, 60, 255],
      o: [22, 18, 24, 255], g: [168, 168, 168, 255],
      t: rou, T: v.roupa === 'semcamisa' ? vezes(pele, [0.87, 0.74, 0.66]) : escuro(rou), R: hex(v.corRoupa2), p: cal, q: escuro(cal),
      f: v.pes === 'tenis' ? [238, 236, 232, 255] : v.pes === 'descalco' ? pele : [66, 46, 36, 255], j: [226, 230, 240, 255], d: vezes(pele, [0.6, 0.5, 0.52]),
      G: hex(v.corRoupa), V: [170, 46, 54, 255],
    });
  }

  // a cabeça de costas: o contorno da frente, todo cabelo, com as orelhas e a nuca
  function costas(C) {
    const nuca = C.nuca || 10;
    return C.F.map(inteira).map((l, y) => l.split('').map((c, x) => {
      if (c === '.') return '.';
      if (y > nuca) return y <= nuca + 2 && x >= 6 && x <= 11 ? 'S' : '.';
      if ((y === 8 || y === 9) && (x <= 1 || x >= 16) && 'sS'.includes(c)) return c; // orelhas
      if (y === nuca && (x < 4 || x > 13)) return '.';
      if ('Hhkg'.includes(c) && y < 4) return c;
      return y >= nuca - 1 ? 'h' : (x * 5 + y * 3) % 7 === 0 ? 'k' : (x * 3 + y * 5) % 8 === 0 ? 'h' : 'H';
    }).join(''));
  }

  function quadro(v, C, vista, passo) {
    const g = Array.from({ length: LADO }, () => Array(LADO).fill('.'));
    const p = (x, y, l) => { if (x >= 0 && y >= 0 && x < LADO && y < LADO) g[y][x] = l; };
    const bermuda = v.calca === 'bermuda', nua = v.roupa === 'semcamisa';
    const manga = nua || v.roupa === 'regata' ? 0 : ['camiseta', 'listrada'].includes(v.roupa) ? 2 : v.roupa === 'camisa' ? 3 : 4;
    const pano = (y) => (v.roupa === 'listrada' && y % 2 === 1 ? 'R' : 't');
    const Y = 15; // primeira linha do tronco
    // pernas: dois pés; no passo, um fica no ar (sobe um pixel) e avança
    const perna = (x0, larg, dy, dx) => {
      for (let y = Y + 5; y <= 21; y++) for (let x = x0; x < x0 + larg; x++) p(x + (y === 21 ? dx : 0), y - (y === 21 ? dy : 0), y === 21 && bermuda ? 's' : x === x0 && !bermuda ? 'q' : 'p');
      for (let x = x0; x < x0 + larg; x++) p(x + dx, 22 - dy, 'f');
    };
    if (vista === 'S') {
      const larg = v.corpo === 'largo' ? 8 : v.corpo === 'magro' ? 6 : 7, a = 8, b = a + larg - 1;
      if (passo === 0) { perna(a + 1, 4, 0, 0); p(a + 5, 22, 'f'); }
      if (passo === 1) { perna(a - 1, 3, 1, -1); perna(b - 3, 3, 0, 1); p(b + 1, 22, 'f'); }
      if (passo === 2) { perna(a + 1, 3, 0, 0); perna(b - 3, 3, 1, 0); p(a + 4, 22, 'f'); }
      for (let i = 0; i < 5; i++) for (let x = a; x <= b; x++) {
        let l = i === 4 ? 'p' : x === a ? 'T' : pano(i);
        if (i === 4 && bermuda && x === a + 2) l = 'R';
        if (i < 4 && v.roupa === 'regata' && (i === 0 && x < b)) l = x > a + 1 ? 'R' : 's';
        if (i === 0 && x === b && v.roupa === 'camisa') l = 'w';
        if (v.roupa === 'terno' && x === b && i < 3) l = i === 0 ? 'V' : 'w';
        p(x, Y + i, l);
      }
      if (nua) { p(b, Y + 1, 'S'); p(b - 1, Y + 3, 'S'); }
      if (v.corrente) { p(b, Y, 'j'); p(b - 1, Y, 'j'); }
      const bx = a + 2 + (passo === 1 ? 1 : passo === 2 ? -1 : 0); // braço
      for (let i = 0; i < 5; i++) for (let x = bx; x < bx + 2; x++) p(x + (i > 2 && passo ? (passo === 1 ? 1 : -1) : 0), Y + i, i < manga ? (x === bx ? 'T' : pano(i)) : v.tatuagem && i > 1 && i < 4 && (x + i) % 2 ? 'd' : x === bx ? 'S' : 's');
    } else {
      const [a, b] = PORTE[v.corpo] || PORTE.normal, meio = 11.5;
      const lp = v.corpo === 'magro' ? 3 : 4;
      perna(11 - lp + (passo === 1 ? 0 : 0), lp, passo === 1 ? 1 : 0, 0);
      perna(13, lp, passo === 2 ? 1 : 0, 0);
      for (let i = 0; i < 5; i++) {
        for (let x = a; x <= b; x++) {
          const m = Math.abs(x - meio);
          let l = i === 4 ? 'p' : pano(i);
          if (i === 4 && bermuda && (x === a || x === b)) l = 'R';
          if (i < 4 && (x === a || x === b)) l = 'T';
          if (vista === 'F') {
            if (nua && i < 4) { if (i === 1 && m > 1 && m < 4) l = 'S'; if ((i === 2 || i === 3) && m < 1) l = 'S'; }
            if (v.roupa === 'regata' && i < 4) { if (i === 0) l = m < 2 ? 's' : m < 3 ? 'R' : m < 4 ? 't' : 's'; if (i === 1 && m < 2) l = 'R'; if (i === 1 && m > 3.6) l = 'R'; }
            if (v.roupa === 'camisa') { if (i === 0) l = m < 1 ? 's' : m < 3 ? 'w' : 't'; else if (i < 4 && x === 12) l = 'T'; }
            if (v.roupa === 'terno' && i < 4) l = i === 0 && m < 2 ? 'V' : m < 2 ? 'w' : l;
            if (['camiseta', 'listrada', 'moletom'].includes(v.roupa) && i === 0 && m < 2) l = 'T';
            if (v.corrente && i === 0 && m > 1 && m < 3) l = 'j';
            if (v.corrente && i === 1 && m < 2) l = 'j';
          } else if (v.roupa === 'regata' && i === 0) l = m < 3 ? 'R' : 's';
          else if (nua && i > 0 && i < 4 && m < 1) l = 'S';
          p(x, Y + i, l);
        }
      }
      for (const lado of [-1, 1]) { // braços; balançam ao contrário do pé
        const x0 = lado < 0 ? a - 2 : b + 1, sobe = passo === (lado < 0 ? 2 : 1) ? 1 : 0;
        for (let i = 0; i < 5 - sobe; i++) for (let x = x0; x < x0 + 2; x++) {
          if (i === 0 && x === (lado < 0 ? x0 : x0 + 1)) continue; // ombro arredondado
          const fora = x === (lado < 0 ? x0 : x0 + 1);
          p(x, Y + i, i < manga ? (fora ? 'T' : pano(i)) : v.tatuagem && lado > 0 && i > 1 && i < 4 && (x + i) % 2 ? 'd' : fora ? 'S' : 's');
        }
      }
    }
    // cabeça por cima; no passo, ela desce um pixel (balanço do andar)
    const cab = vista === 'S' ? C.S : vista === 'B' ? costas(C) : C.F.map(inteira);
    const dy = passo ? 1 : 0;
    cab.forEach((l, y) => { for (let x = 0; x < 18; x++) if (l[x] !== '.') p(x + 3, y + 1 + dy, l[x]); });
    return g;
  }

  // a folha pronta (240 x 24): { w, h, d }
  function folha(v, CONTORNO) {
    const C = CABECAS[v.rosto], P = paleta(v, C);
    const quadros = [['F', 0], ['B', 0], ['S', 0], ['F', 0], ['F', 1], ['F', 2], ['B', 1], ['B', 2], ['S', 1], ['S', 2]];
    const w = LADO * quadros.length, d = new Uint8ClampedArray(w * LADO * 4);
    quadros.forEach(([vista, passo], k) => {
      const g = quadro(v, C, vista, passo);
      const cheio = (x, y) => x >= 0 && y >= 0 && x < LADO && y < LADO && g[y][x] !== '.';
      for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) {
        const c = cheio(x, y) ? P[g[y][x]] : cheio(x - 1, y) || cheio(x + 1, y) || cheio(x, y - 1) || cheio(x, y + 1) ? CONTORNO : null;
        if (c) d.set([c[0], c[1], c[2], 255], (y * w + k * LADO + x) * 4);
      }
    });
    return { w, h: LADO, d };
  }

  root.BonecosMundo = { LADO, CABECAS, folha, tem: (v) => !!(v && CABECAS[v.rosto]) };
})(typeof window !== 'undefined' ? window : globalThis);
