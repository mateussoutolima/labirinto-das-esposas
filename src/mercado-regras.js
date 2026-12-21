// Regras do Mercado: planta da loja, produtos, lista de compras e as manias de alguns maridos.
// Sem nada de tela: o mesmo arquivo roda no jogo (src/modo-mercado.js) e no simulador
// (node tools/mercado.js).
//
// A planta segue o layout mais comum dos supermercados ("pista de corrida"): entra-se pela frente,
// à direita; hortifrúti logo na entrada; padaria, açougue e laticínios no fundo, para o cliente
// atravessar a loja; congelados na parede da esquerda; gôndolas de mercearia no meio, com um
// corredor que as corta ao meio; caixas na frente, à esquerda.
(function (root) {
  // ---------------------------------------------------------------- planta
  // # parede  . chão  E entrada (onde se começa)  C caixa
  // prateleiras: H hortifrúti (parede)  h hortifrúti (bancas)  P padaria  A açougue  L laticínios
  //   F congelados  d doces  b bebidas  l limpeza  g higiene  m mercearia  t matinais
  const W = 44, H = 30;
  function montarPlanta() {
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    const put = (x, y, c) => { g[y][x] = c; };
    for (let x = 0; x < W; x++) { put(x, 0, '#'); put(x, H - 1, '#'); }
    for (let y = 0; y < H; y++) { put(0, y, '#'); put(W - 1, y, '#'); }
    // fundo: laticínios, açougue, padaria (da esquerda para a direita)
    for (let x = 1; x <= 12; x++) put(x, 1, 'L');
    for (let x = 13; x <= 28; x++) put(x, 1, 'A');
    for (let x = 29; x <= 41; x++) put(x, 1, 'P');
    // parede da esquerda: laticínios no canto, depois congelados
    for (let y = 2; y <= 4; y++) put(1, y, 'L');
    for (let y = 5; y <= 19; y++) put(1, y, 'F');
    for (let y = 20; y < H - 1; y++) put(1, y, '#');
    // parede da direita: hortifrúti
    for (let y = 1; y <= 19; y++) put(42, y, 'H');
    for (let y = 20; y < H - 1; y++) put(42, y, '#');
    // gôndolas (duas faces cada), cortadas pelo corredor do meio (linhas 11 e 12)
    const gond = [[6, 'd'], [11, 'b'], [16, 'l'], [21, 'g'], [26, 'm'], [31, 't']];
    for (const [x, c] of gond) {
      for (let y = 5; y <= 19; y++) {
        if (y === 11 || y === 12) continue;
        put(x, y, c); put(x + 1, y, c);
      }
    }
    // bancas de frutas e verduras perto da entrada
    for (const y0 of [5, 10, 15]) for (let y = y0; y <= y0 + 1; y++) for (let x = 36; x <= 38; x++) put(x, y, 'h');
    // caixas
    for (const x of [5, 10, 15, 20, 25]) for (let y = 23; y <= 25; y++) put(x, y, 'C');
    // entrada
    for (let x = 34; x <= 39; x++) put(x, 27, 'E');
    return g;
  }
  const PLANTA = montarPlanta();

  const SECOES = {
    H: 'Hortifrúti', h: 'Hortifrúti', P: 'Padaria', A: 'Açougue', L: 'Laticínios', F: 'Congelados',
    d: 'Doces', b: 'Bebidas', l: 'Limpeza', g: 'Higiene', m: 'Mercearia', t: 'Matinais',
  };
  const COR_SECAO = {
    H: 0x5aa84a, h: 0x7cc45a, P: 0xd89a50, A: 0xc8504a, L: 0x7ab0e0, F: 0x9ad8f0,
    d: 0xe070a8, b: 0xe0a030, l: 0x50b8a8, g: 0xa888e0, m: 0xc8a060, t: 0xd87850,
  };
  // produtos de cada seção (id do desenho em assets/merc_<id>.png, nome na lista)
  const PRODUTOS = {
    H: [['banana', 'Banana'], ['maca', 'Maçã'], ['tomate', 'Tomate'], ['alface', 'Alface'], ['cenoura', 'Cenoura'], ['melancia', 'Melancia']],
    P: [['pao', 'Pão francês'], ['bolo', 'Bolo'], ['croissant', 'Croissant']],
    A: [['carne', 'Carne'], ['frango', 'Frango'], ['peixe', 'Peixe']],
    L: [['leite', 'Leite'], ['queijo', 'Queijo'], ['iogurte', 'Iogurte'], ['ovos', 'Ovos']],
    F: [['sorvete', 'Sorvete'], ['pizza', 'Pizza congelada'], ['lasanha', 'Lasanha']],
    d: [['chocolate', 'Chocolate'], ['salgadinho', 'Salgadinho'], ['bala', 'Bala']],
    b: [['refrigerante', 'Refrigerante'], ['suco', 'Suco'], ['agua', 'Água']],
    l: [['detergente', 'Detergente'], ['sabao', 'Sabão em pó'], ['papel', 'Papel higiênico']],
    g: [['pasta', 'Pasta de dente'], ['shampoo', 'Shampoo'], ['sabonete', 'Sabonete']],
    m: [['arroz', 'Arroz'], ['feijao', 'Feijão'], ['macarrao', 'Macarrão']],
    t: [['cafe', 'Café'], ['cereal', 'Cereal'], ['biscoito', 'Biscoito']],
  };
  const NOME = {};
  const SECAO_DE = {};
  for (const [s, ps] of Object.entries(PRODUTOS)) for (const [id, nome] of ps) { NOME[id] = nome; SECAO_DE[id] = s; }

  const SOLIDO = (c) => c !== '.' && c !== 'E';
  const ehPrateleira = (c) => !!SECOES[c];
  const dentro = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const livre = (x, y) => dentro(x, y) && !SOLIDO(PLANTA[y][x]);

  // ---------------------------------------------------------------- manias
  // Atrasos de propósito, pequenos: o simulador (tools/mercado.js) mede quanto custam.
  // depois de cada mania, um ânimo: anda mais rápido por um tempo (devolve parte do atraso)
  const ANIMO = { mult: 1.6, dura: 14 };
  // Lista de memória: pega-se o que quiser e paga-se quando quiser. Pontos: +1 por produto da lista,
  // -1 por produto de fora e um bônus de tempo (1 ponto a cada segPorPonto segundos que sobraram até o
  // limite). Calibrado no simulador: pular um item da lista para chegar antes ao caixa faz perder
  // (vence ~43%), andar mais rápido ou lembrar melhor faz ganhar. Com listas curtas o tempo vale menos.
  const PONTOS = { certo: 1, errado: -1, limite: (n) => 60 + 20 * n, segPorPonto: (n) => (n <= 4 ? 25 : 20) };
  function pontuar(r, n) { // r: { certos, errados, t } -> pontos de cada parte e o total
    const tempo = Math.round((Math.max(0, PONTOS.limite(n) - r.t) / PONTOS.segPorPonto(n)) * 10) / 10;
    const total = Math.round((r.certos * PONTOS.certo + r.errados * PONTOS.errado + tempo) * 10) / 10;
    return { certos: r.certos, errados: r.errados, faltaram: n - r.certos, tempo, total };
  }
  const MANIAS = {
    Bruno: {
      tipo: 'esquece',
      aPartirDe: 40, // s de jogo até a primeira vez
      intervalo: 75, // s entre uma vez e a próxima
      longe: 6, // só esquece a pelo menos tantas casas da última pegada (para ter que voltar)
      vezes: 2, // no máximo
    },
    Jureg: {
      tipo: 'gatos',
      gatos: ['gato_preto', 'gato_laranja', 'gato_cinza'],
      visao: 3, // casas em linha reta, sem nada no meio
      falas: [ // [quem, texto, segundos na tela]
        ['eu', 'Olha um gatinho!', 1.0],
        ['eu', 'Gatinho, gatinho, gatinho...', 1.0],
        ['eu', 'Será que a {esposa} deixa eu ficar com ele? Vou ligar pra ela!', 1.6],
        ['tel', 'Trim... trim...', 0.8],
        ['eu', '{esposa}, posso ficar com o gatinho?', 1.1],
      ],
      sim: ['Pode sim, amor! Traz ele!', 'Ai, que fofo! Pode!'],
      nao: ['Nem pensar, {nome}!', 'Já temos gatos demais, {nome}!'],
      chanceSim: 0.5,
      resposta: 1.2,
    },
  };
  const maniaDe = (nome) => MANIAS[nome] || null;
  // A mania de esquecer a lista "pega" agora? j: { mania, semLista, ultimaPega, esqueceu, proxEsquece,
  // pegos }, dist: casas a pé até a última pegada, t: tempo de jogo, n: itens da lista. O jogo confere
  // isso andando (e não só quando a lista é aberta), senão quem decora a lista nunca vê a mania.
  function deveEsquecer(j, dist, t, n) {
    const m = j.mania;
    return !!(m && m.tipo === 'esquece' && !j.semLista && j.ultimaPega && dist >= m.longe &&
      t >= j.proxEsquece && j.esqueceu < m.vezes && j.pegos.size < n);
  }
  // Dois pagaram no mesmo quadro: quem leva? O controle é lido uma vez por quadro, então não há
  // fração do quadro para comparar. Decide quem completou a lista antes (tudoEm); se também foi no
  // mesmo quadro, sorteia. Nunca pela ordem dos times. pagos: [{ t, tudoEm }].
  function primeiroNoCaixa(pagos, rng) {
    if (pagos.length === 1) return pagos[0].t;
    const [a, b] = pagos;
    if (Math.abs(a.tudoEm - b.tudoEm) > 1e-9) return a.tudoEm < b.tudoEm ? a.t : b.t;
    return rng() < 0.5 ? a.t : b.t;
  }
  const duracaoGato = () => MANIAS.Jureg.falas.reduce((s, f) => s + f[2], 0) + MANIAS.Jureg.resposta;

  // ---------------------------------------------------------------- sorteios
  function rngDe(seed) {
    let s = seed >>> 0 || 1;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function embaralhar(a, rng) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // Distribui os produtos de cada seção pelas prateleiras dela, em trechos seguidos.
  // A ordem dos produtos dentro da seção muda a cada partida.
  function arrumarPrateleiras(rng) {
    const prod = Array.from({ length: H }, () => Array(W).fill(null));
    const grupos = { H: 'H', h: 'H' }; // as bancas dividem os produtos com a parede do hortifrúti
    const celulas = {};
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = PLANTA[y][x];
      if (!ehPrateleira(c)) continue;
      const s = grupos[c] || c;
      (celulas[s] = celulas[s] || []).push([x, y]);
    }
    for (const [s, cels] of Object.entries(celulas)) {
      const ps = embaralhar(PRODUTOS[s].map((p) => p[0]), rng);
      // gôndolas: cada face (coluna) em sequência de cima para baixo
      const ord = cels.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      ord.forEach(([x, y], i) => { prod[y][x] = ps[Math.min(ps.length - 1, Math.floor(i * ps.length / ord.length))]; });
    }
    return prod;
  }

  // Lista com n produtos, espalhados pelo maior número de seções possível, sem os de `fora`.
  function sortearLista(n, rng, fora) {
    const secoes = embaralhar(Object.keys(PRODUTOS), rng);
    const lista = [];
    let volta = 0;
    while (lista.length < n && volta < 10) {
      for (const s of secoes) {
        if (lista.length >= n) break;
        const opc = PRODUTOS[s].map((p) => p[0]).filter((id) => !lista.includes(id) && !(fora && fora.includes(id)));
        if (opc.length) lista.push(opc[Math.floor(rng() * opc.length)]);
      }
      volta++;
    }
    return lista;
  }

  // ---------------------------------------------------------------- caminhos
  // Caminho mais curto (em casas) entre duas casas livres; null se não houver.
  function caminho(ax, ay, bx, by) {
    if (!livre(bx, by)) return null;
    const prev = new Map(), k = (x, y) => y * W + x;
    const fila = [[ax, ay]]; prev.set(k(ax, ay), -1);
    while (fila.length) {
      const [x, y] = fila.shift();
      if (x === bx && y === by) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (!livre(nx, ny) || prev.has(k(nx, ny))) continue;
        prev.set(k(nx, ny), k(x, y)); fila.push([nx, ny]);
      }
    }
    if (!prev.has(k(bx, by))) return null;
    const out = [];
    for (let c = k(bx, by); c !== -1; c = prev.get(c)) out.push([c % W, Math.floor(c / W)]);
    return out.reverse();
  }
  // distância (em casas) de uma casa até todas as outras
  function distancias(ax, ay) {
    const d = new Int32Array(W * H).fill(-1);
    const fila = [ay * W + ax]; d[ay * W + ax] = 0;
    for (let i = 0; i < fila.length; i++) {
      const c = fila[i], x = c % W, y = (c - x) / W;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (!livre(nx, ny) || d[ny * W + nx] >= 0) continue;
        d[ny * W + nx] = d[c] + 1; fila.push(ny * W + nx);
      }
    }
    return (x, y) => (d[y * W + x] < 0 ? Infinity : d[y * W + x]);
  }
  // casas de chão de onde se alcança uma prateleira (vizinhas dela)
  function acessos(x, y) {
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => livre(a, b));
  }
  // de onde dá para pegar cada produto
  function ondePegar(prod, id) {
    const out = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (prod[y][x] === id) for (const a of acessos(x, y)) out.push({ chao: a, prat: [x, y] });
    return out;
  }
  function ondePagar() {
    const out = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (PLANTA[y][x] === 'C') for (const a of acessos(x, y)) out.push({ chao: a, prat: [x, y] });
    return out;
  }
  const entradas = () => { const out = []; for (let x = 0; x < W; x++) if (PLANTA[27][x] === 'E') out.push([x, 27]); return out; };

  // Um gato está à vista se está em linha reta a até `visao` casas, sem prateleira no meio.
  function avista(px, py, gx, gy, visao) {
    if (px !== gx && py !== gy) return false;
    const d = Math.abs(px - gx) + Math.abs(py - gy);
    if (d === 0 || d > visao) return false;
    const sx = Math.sign(gx - px), sy = Math.sign(gy - py);
    for (let i = 1; i < d; i++) if (!livre(px + sx * i, py + sy * i)) return false;
    return true;
  }

  // Gatos em corredores (longe da entrada e dos caixas), longe um do outro.
  function sortearGatos(rng, n) {
    const out = [];
    let tent = 0;
    while (out.length < n && tent++ < 3000) {
      const x = 2 + Math.floor(rng() * (W - 4)), y = 2 + Math.floor(rng() * 19);
      if (!livre(x, y)) continue;
      if (out.some((g) => Math.abs(g.x - x) + Math.abs(g.y - y) < 10)) continue;
      // precisa de um vizinho livre para o marido chegar perto
      if (!acessos(x, y).length) continue;
      out.push({ x, y });
    }
    return out;
  }

  // Casas andadas para fazer a lista a partir de `de`, indo sempre ao produto mais perto e depois
  // ao caixa mais perto. Serve para as duas listas darem o mesmo trabalho.
  function percurso(prod, lista, de) {
    let pos = de, total = 0;
    const falta = lista.slice();
    while (falta.length) {
      const dd = distancias(pos[0], pos[1]);
      let melhor = null;
      for (const id of falta) for (const o of ondePegar(prod, id)) {
        const d = dd(o.chao[0], o.chao[1]);
        if (!melhor || d < melhor.d) melhor = { d, id, chao: o.chao };
      }
      total += melhor.d; pos = melhor.chao;
      falta.splice(falta.indexOf(melhor.id), 1);
    }
    const dc = distancias(pos[0], pos[1]);
    return total + Math.min(...ondePagar().map((o) => dc(o.chao[0], o.chao[1])));
  }

  // Cada time tem a sua lista, sem nenhum produto em comum com a do outro (assim um não copia o
  // outro pela TV). A do segundo time é a que, entre várias sorteadas, dá o percurso mais parecido
  // com o do primeiro, cada um saindo da sua entrada.
  const LARGADA = [1, 4]; // índice em entradas() de onde cada time sai
  function novaPartida(opts) {
    const seed = opts.semente || Math.floor(Math.random() * 1e9);
    const rng = rngDe(seed);
    const prod = arrumarPrateleiras(rng);
    const n = opts.itens || 6;
    const ent = entradas();
    const la = sortearLista(n, rng);
    const alvo = percurso(prod, la, ent[LARGADA[0]]);
    let lb = null, dif = Infinity;
    for (let k = 0; k < 40 && dif > 0; k++) {
      const c = sortearLista(n, rng, la);
      const d = Math.abs(percurso(prod, c, ent[LARGADA[1]]) - alvo);
      if (d < dif) { lb = c; dif = d; }
    }
    const listas = [la, lb];
    const gatosPos = sortearGatos(rng, MANIAS.Jureg.gatos.length);
    return { seed, prod, listas, gatosPos, rng };
  }

  const api = {
    W, H, PLANTA, SECOES, ANIMO, PONTOS, pontuar, COR_SECAO, PRODUTOS, NOME, SECAO_DE, MANIAS, maniaDe, duracaoGato, deveEsquecer, primeiroNoCaixa,
    SOLIDO, ehPrateleira, livre, dentro, novaPartida, caminho, distancias, acessos, ondePegar, ondePagar, entradas, avista, rngDe, percurso, LARGADA,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MercadoRegras = api;
})(typeof window !== 'undefined' ? window : globalThis);
