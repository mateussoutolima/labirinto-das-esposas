// Estima quanto dura uma partida (do "JÁ!" até o primeiro time chegar ao altar), usando o
// config.js e o gerador de labirinto de verdade. Simula muitas partidas com dois times.
//
// Rodar:  node tools/duracao.js            (tamanho do config.js, ou o automático pela escalação)
//         node tools/duracao.js 9 11 13    (compara tamanhos de labirinto)
//         node tools/duracao.js --times=1,1,2,1,2,2,1   (outra escalação: o time de cada marido)
//
// Os tempos de pessoas (ler em voz alta, discutir uma pergunta, andar no escuro) são palpites,
// definidos em HUMANO logo abaixo. Depois de uma partida de teste, ajuste esses números para a
// estimativa bater com o que aconteceu.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const HUMANO = {
  passo: 0.45, // s por casa andada (170 ms do jogo + hesitar no escuro + voltar por onde já passou)
  passoComBussola: 0.3, // s por casa com a seta apontando (anda mais direto)
  lerPorLetra: 1 / 16, // ler em voz alta para o grupo: ~16 letras por segundo
  lerFixo: 1.2, // s para apertar A e passar para a próxima caixa
  decidirSimNao: 4, // s discutindo uma pergunta de SIM/NÃO
  decidirAlternativas: 9, // s discutindo uma pergunta de alternativas (mais o tempo de ler as opções)
  errarSimNao: 0.15, // chance de errar uma pergunta de SIM/NÃO
  errarAlternativas: 0.3, // chance de errar uma pergunta de alternativas (aventura e magos)
  luta: 50, // s de uma luta inteira (menus, golpes, aliança)
};
const PARTIDAS = Number(process.env.PARTIDAS) || 400;

const ROOT = path.join(__dirname, '..');
const ctx = { window: {} };
vm.createContext(ctx);
// carrega config.js, os maridos (maridos/*.js, na ordem do index.html) e o gerador de labirinto
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1])
  .filter((s) => s === 'config.js' || s.startsWith('maridos/') || s === 'src/maze.js');
vm.runInContext('var marido = (m) => window.marido(m);', ctx);
for (const s of scripts) vm.runInContext(fs.readFileSync(path.join(ROOT, s), 'utf8'), ctx, { filename: s });
const { CONFIG, Maze } = ctx.window;
const OBST = Maze.obstaclesOf(CONFIG.noivos);
// para experimentar outros números das ajudas sem editar o src/maze.js: ADIANTO=2 VINDA_S=30 node tools/duracao.js
for (const k of ['ADIANTO', 'ADIANTO_MAX', 'VINDA_S']) if (process.env[k]) Maze.AJUDA[k] = Number(process.env[k]);
const T = Maze.T;
const R = CONFIG.regras;
const D = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// sorteio com semente (um por time, para as duas versões de uma partida poderem ser comparadas)
const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
let rand = rng(12345);

const ler = (s) => HUMANO.lerFixo + 0.018 * s.length + s.length * HUMANO.lerPorLetra;
const espera = () => { let t = 0; for (let s = R.esperaAoErrar || 0; s > 0; s--) t += 0.7 + 0.018 * 10; return t; };

function pergunta(rnd, texto, opcoes, errou, acertou) {
  const alt = !!opcoes;
  const decidir = alt ? HUMANO.decidirAlternativas + opcoes.join(' ').length * HUMANO.lerPorLetra : HUMANO.decidirSimNao;
  let t = ler(texto) + decidir;
  while (rnd() < (alt ? HUMANO.errarAlternativas : HUMANO.errarSimNao)) t += ler(errou || 'Hmm... não foi isso! Tenta de novo.') + espera() + decidir;
  return t + ler(acertou || 'Muito bem!');
}

function premio(p) { return p ? 4 + ler('Vocês ganharam uma TOCHA! Agora dá pra enxergar mais longe.') : 0; }

function aventura(i, rnd) {
  const n = CONFIG.noivos[i];
  let t = 2; // "!", o marido vem andando, aparece o retrato
  for (const s of n.aventura || []) {
    if (typeof s === 'string') t += ler(n.nome + ': ' + s);
    else if (s.narrador) t += ler(s.narrador);
    else if (s.luta) t += HUMANO.luta;
    else if (s.pergunta) t += pergunta(rnd || rand, s.pergunta, s.opcoes, s.errou, s.acertou);
  }
  return t + premio(n.premio) + premio(n.premioReal) + ler('Fulano agora segue a esposa!') + ler('Faltam 2 marido(s) para abrir a saída.');
}

function quiz(rnd) {
  const q = CONFIG.perguntas[Math.floor(rnd() * CONFIG.perguntas.length)] || { pergunta: '', alternativas: [] };
  const decidir = HUMANO.decidirAlternativas + q.alternativas.join(' ').length * HUMANO.lerPorLetra;
  let t = ler('Eu sou o Mago Cupido! Acerte minha pergunta e ganhe uma BÚSSOLA!') + ler(q.pergunta) + decidir;
  while (rnd() < HUMANO.errarAlternativas) t += 2 * ler('Errou! A certa era: Prata.') + espera() + ler(q.pergunta) + decidir;
  return t + ler('ACERTOU! Muito bem, esposa!') + premio(true);
}

// Um time: explora sempre a casa desconhecida mais próxima (com bússola, vai direto ao objetivo).
// É um gerador: devolve o controle a cada passo, para os dois times andarem juntos no tempo (a
// última ajuda depende de quem está na frente). eu: { st, outro, adianto, rnd } (st é preenchido aqui).
// cfg: { semAjudas, semUltima, todosDeUmaVez, liderTambem } para comparar com outras regras.
function* time(mz, eu, cfg) {
  cfg = cfg || {};
  const rnd = eu.rnd;
  const { tiles } = mz;
  const st = eu.st = { t: 0, px: mz.start.x, py: mz.start.y, pick: false, compass: false, torches: 0, capt: 0, need: 0, fim: null };
  const known = new Set();
  const grooms = mz.grooms.map((g) => ({ ...g, done: false }));
  const wizards = mz.wizards.map((m) => ({ ...m, done: false }));
  const obstacles = (mz.obstacles || []).map((o) => ({ ...o, cfg: OBST[o.idx], seen: false, open: false }));
  const bichos = (mz.bichos || []).map((b) => ({ ...b, done: false }));
  const semBicho = (o) => !bichos.some((b) => b.ob === o.idx && !b.done);
  const obsAt = (x, y) => obstacles.find((o) => o.x === x && o.y === y);
  const A = cfg.semAjudas ? {} : (R.ajudas || {});
  const applied = new Set();
  const fator = eu.fator || 1; // como em UI.checkHelp: pelo time com mais maridos, igual para os dois
  const need = R.noivosParaSair === 'todos' || R.noivosParaSair == null ? grooms.length : Math.min(R.noivosParaSair, grooms.length);
  st.need = need;
  // como em World.progresso: o que a ajuda abriu não conta
  st.prog = () => Maze.progresso(st.capt, need, obstacles.filter((o) => o.open && !o.porAjuda).length + bichos.filter((b) => b.done && !b.porAjuda).length,
    obstacles.length + bichos.length);
  const pega = (g) => { g.done = true; st.capt++; st.t += aventura(g.idx, rnd); };
  const ajudas = () => {
    const m = st.t / 60 / fator + (eu.adianto || 0);
    if (A.bussola != null && m >= A.bussola && !applied.has('b')) { applied.add('b'); st.compass = true; }
    if (A.visao != null && m >= A.visao && !applied.has('v')) { applied.add('v'); st.torches = R.visao.length - 1; }
    // como em UI.naFrente: quem está na frente do outro (que ainda joga) não recebe a última ajuda
    const o = eu.outro && eu.outro.st;
    const frente = !cfg.liderTambem && !!o && o.fim == null && Maze.naFrente(st.prog(), o.prog());
    if (A.maridos != null && !cfg.semUltima && m >= A.maridos && !applied.has('m') && !frente) { // os maridos que faltam vêm até a esposa
      applied.add('m'); st.ajudaM = st.t; st.pick = true; st.compass = true; obstacles.forEach((o) => { if (!o.open) { o.open = true; o.porAjuda = true; } });
      bichos.forEach((b) => { if (!b.done) { b.done = true; b.porAjuda = true; } });
      st.proxVinda = st.t;
      if (cfg.todosDeUmaVez) for (const g of grooms) if (!g.done) pega(g);
    }
    // como em World.update: um por vez, VINDA_S depois da aventura do anterior, e nunca para quem
    // está na frente (o outro time ainda jogando)
    if (st.proxVinda != null && st.t >= st.proxVinda) {
      const g = grooms.find((gg) => !gg.done);
      if (g && !frente) { pega(g); st.vindos = (st.vindos || 0) + 1; st.proxVinda = st.t + Maze.AJUDA.VINDA_S; }
    }
  };
  const exitOpen = () => grooms.filter((g) => g.done).length >= need;
  const groomDone = (k) => grooms.some((g) => g.idx === k && g.done);
  const pass = (x, y) => {
    const o = obsAt(x, y);
    if (o && !o.open && !(groomDone(o.groomIdx) && semBicho(o))) return false;
    return tiles[y][x] !== T.WALL && (tiles[y][x] !== T.ROCK || st.pick) && !wizards.some((m) => m.x === x && m.y === y && !m.passou);
  };
  const texto = (s) => (typeof s === 'string' ? s : s.narrador || '');
  const see = () => {
    const r = Math.floor(R.visao[Math.min(st.torches, R.visao.length - 1)]);
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) known.add((st.px + dx) + ',' + (st.py + dy));
  };
  const events = () => {
    for (const g of grooms) {
      if (g.done || Math.abs(g.x - st.px) + Math.abs(g.y - st.py) > 2) continue;
      pega(g);
      const p = CONFIG.noivos[g.idx].premio;
      if (p === 'picareta') st.pick = true;
      if (p === 'bussola') st.compass = true;
      if (p === 'tocha') st.torches++;
    }
    for (const o of obstacles) {
      if (o.open || Math.abs(o.x - st.px) + Math.abs(o.y - st.py) !== 1) continue;
      if (groomDone(o.groomIdx) && semBicho(o)) { o.open = true; st.t += (o.cfg.resolve || []).reduce((a, s) => a + ler(texto(s)), 0); }
      else if (!o.seen) { o.seen = true; st.t += (o.cfg.bloqueado || []).reduce((a, s) => a + ler(texto(s)), 0) + ler('Só o Bruno resolve isso. Encontrem ele e tragam até aqui!'); }
    }
    for (const m of wizards) {
      if (m.done || Math.abs(m.x - st.px) + Math.abs(m.y - st.py) !== 1) continue;
      m.done = true; m.passou = true;
      st.t += quiz(rnd);
      if (m.recompensa === 'picareta') st.pick = true;
      if (m.recompensa === 'bussola') st.compass = true;
      if (m.recompensa === 'tocha') st.torches++;
    }
    ajudas();
  };
  const acabou = () => { st.fim = st.t; return st.t; };
  const floorTorches = new Set((mz.torches || []).map((t) => t.x + ',' + t.y));
  const objective = () => bichos.find((b) => !b.done && obstacles.some((o) => !o.open && o.idx === b.ob && groomDone(o.groomIdx)))
    || grooms.find((g) => !g.done) || mz.exit;
  see();
  for (let guard = 0; guard < 50000; guard++) {
    yield;
    events();
    if (exitOpen() && st.px === mz.exit.x && st.py === mz.exit.y) return acabou();
    // marido ou mago já à vista: vai até ele
    const seen = [...grooms, ...wizards].filter((c) => !c.done && known.has(c.x + ',' + c.y));
    const goalOf = (nx, ny) => {
      // a picareta à vista e ainda não pega (antes, o robô só a pegava se passasse por cima)
      if (!st.pick && mz.pickaxe && known.has(mz.pickaxe.x + ',' + mz.pickaxe.y) && nx === mz.pickaxe.x && ny === mz.pickaxe.y) return true;
      // obstáculo que já dá para abrir (dono junto, itens achados): voltar até ele
      if (obstacles.some((o) => !o.open && groomDone(o.groomIdx) && semBicho(o) && known.has(o.x + ',' + o.y) && Math.abs(nx - o.x) + Math.abs(ny - o.y) === 1)) return true;
      if (bichos.some((b) => !b.done && known.has(b.x + ',' + b.y) && nx === b.x && ny === b.y)) return true;
      if (seen.some((c) => Math.abs(nx - c.x) + Math.abs(ny - c.y) === 1)) return true;
      const o = objective();
      if ((st.compass && !semB) || (exitOpen() && known.has(mz.exit.x + ',' + mz.exit.y))) {
        if (o === mz.exit && !exitOpen()) return D.some(([ex, ey]) => !known.has((nx + ex) + ',' + (ny + ey)));
        return Math.abs(nx - o.x) + Math.abs(ny - o.y) <= (o === mz.exit || bichos.includes(o) ? 0 : 1);
      }
      return D.some(([ex, ey]) => !known.has((nx + ex) + ',' + (ny + ey)));
    };
    // com a bússola, vai direto ao objetivo; se ele estiver atrás de pedra ou obstáculo, explora
    let semB = false, prev, goal = null;
    for (;;) {
      prev = new Map([[st.px + ',' + st.py, null]]);
      const q = [[st.px, st.py]];
      goal = null;
      for (let i = 0; i < q.length && !goal; i++) {
        const [x, y] = q[i];
        for (const [dx, dy] of D) {
          const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
          if (prev.has(k)) continue;
          const isExit = nx === mz.exit.x && ny === mz.exit.y;
          if (!pass(nx, ny) && !(isExit && exitOpen())) continue;
          prev.set(k, x + ',' + y);
          q.push([nx, ny]);
          if (goalOf(nx, ny)) { goal = k; break; }
        }
      }
      if (goal || semB) break;
      semB = true;
    }
    if (!goal) { // nada novo à vista: esperar a próxima ajuda
      st.t += 10; ajudas();
      if (st.t > 3600) return acabou();
      continue;
    }
    const steps = [];
    for (let k = goal; k !== st.px + ',' + st.py; k = prev.get(k)) steps.unshift(k);
    for (const k of steps) {
      [st.px, st.py] = k.split(',').map(Number);
      st.t += st.compass ? HUMANO.passoComBussola : HUMANO.passo;
      if (floorTorches.delete(k)) st.torches++;
      if (mz.pickaxe && st.px === mz.pickaxe.x && st.py === mz.pickaxe.y) st.pick = true;
      see();
      const bicho = bichos.find((b) => !b.done && b.x === st.px && b.y === st.py);
      if (bicho) { bicho.done = true; st.t += 2; }
      const count = () => bichos.filter((b) => b.done).length + grooms.filter((g) => g.done).length + wizards.filter((m) => m.done).length + obstacles.filter((o) => o.open || o.seen).length;
      const before = count();
      events();
      if (bicho || count() !== before) break;
      if (exitOpen() && st.px === mz.exit.x && st.py === mz.exit.y) return acabou();
      yield;
    }
  }
  return acabou();
}

// uma partida: os dois times andam juntos no tempo (sempre avança quem está mais atrás no
// relógio). Cada time segue até o fim, para dar o tempo de cada um. sem: semente do sorteio.
function partida(mazes, sem, cfg) {
  const est = Maze.estimativa(CONFIG.noivos, [0, 1], R);
  const fator = Maze.fatorAjudas(Math.max(...mazes.map((mz) => mz.grooms.length)));
  const eus = mazes.map((_, k) => ({ rnd: rng((sem * 31 + k * 7) >>> 0), fator, adianto: cfg && cfg.semHandicap ? 0 : Maze.adiantoAjudas(est, k) }));
  eus[0].outro = eus[1]; eus[1].outro = eus[0];
  const gens = mazes.map((mz, k) => time(mz, eus[k], cfg));
  const fim = [null, null];
  while (fim[0] == null || fim[1] == null) {
    const tk = (k) => (eus[k].st ? eus[k].st.t : 0);
    const k = fim[0] != null ? 1 : fim[1] != null ? 0 : tk(0) <= tk(1) ? 0 : 1;
    const r = gens[k].next();
    if (r.done) fim[k] = r.value;
  }
  return { t: fim, eus };
}

const fmt = (s) => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const args = process.argv.slice(2);
const sizes = args.map(Number).filter(Boolean);
// --times=1,1,2,1,2,2,0: o time de cada marido, na ordem do index.html (1, 2, 12 = os dois, 0 = fora),
// como na tela de escalação. Sem isso, vale o "time:" de cada arquivo.
const tArg = args.find((a) => a.startsWith('--times='));
if (tArg) tArg.slice(8).split(',').forEach((v, k) => { if (CONFIG.noivos[k]) CONFIG.noivos[k].time = v === '12' ? null : Number(v); });
// --regra=todosDeUmaVez,liderTambem,semHandicap: compara com outras regras de ajuda (as de antes)
const rArg = args.find((a) => a.startsWith('--regra='));
const REGRA = {};
if (rArg) rArg.slice(8).split(',').forEach((k) => { REGRA[k] = true; });
const q = (arr, p) => arr.slice().sort((a, b) => a - b)[Math.floor(p * (arr.length - 1))];
const pct = (n, d) => Math.round(100 * n / d) + '%';
const vence = (t) => (t[0] < t[1] ? 0 : t[1] < t[0] ? 1 : -1);

// --calibrar[=n]: sorteia n escalações e compara a estimativa (Maze.estimativa, a da tela de
// escalação) com o tempo simulado de cada time sem ajudas
const cArg = args.find((a) => a.startsWith('--calibrar'));
if (cArg) {
  const n = Number(cArg.split('=')[1]) || 40;
  const orig = CONFIG.noivos.map((g) => g.time);
  const linhas = [];
  for (let e = 0; e < n; e++) {
    let esc;
    do esc = CONFIG.noivos.map(() => [1, 2, null, 0][Math.floor(rand() * 4)]); // como na tela
    while ([0, 1].some((t) => !esc.some((v) => v !== 0 && (v == null || v === t + 1))));
    CONFIG.noivos.forEach((g, k) => { g.time = esc[k]; });
    const cells = R.tamanhoLabirinto || Maze.tamanhoPara(CONFIG.noivos, [0, 1]);
    const est = Maze.estimativa(CONFIG.noivos, [0, 1], R);
    const sim = [[], []];
    for (let i = 0; i < 60; i++) {
      const s = 1 + Math.floor(rand() * 1e9);
      const r = partida(Maze.generatePair(cells, s, CONFIG.magos, CONFIG.noivos, OBST, [0, 1], { tochas: R.tochasNoChao }), s, { semAjudas: true });
      sim[0].push(r.t[0]); sim[1].push(r.t[1]);
    }
    const med = sim.map((a) => q(a, 0.5));
    [0, 1].forEach((t) => {
      const meus = CONFIG.noivos.filter((g) => Maze.groomInTeam(g, t));
      linhas.push({ esc: esc.map((v) => (v == null ? 12 : v)).join(','), t, cells, maridos: meus.length,
        itens: meus.reduce((a, g) => a + ((g.obstaculo && g.obstaculo.buscar) || []).length, 0), est: est[t], sim: med[t] });
    });
    // diferença entre os times: é o que a tela avisa
    linhas[linhas.length - 1].dEst = est[1] - est[0]; linhas[linhas.length - 1].dSim = med[1] - med[0];
  }
  CONFIG.noivos.forEach((g, k) => { g.time = orig[k]; });
  console.log('escalação | time | salas | maridos | itens | estimativa | simulado (sem ajudas, mediana)');
  for (const l of linhas) console.log(`${l.esc} | ${l.t + 1} | ${l.cells} | ${l.maridos} | ${l.itens} | ${fmt(l.est)} | ${fmt(l.sim)}`);
  const err = linhas.map((l) => Math.abs(l.est - l.sim));
  const errD = linhas.filter((l) => l.dEst != null).map((l) => Math.abs(l.dEst - l.dSim));
  console.log(`erro da estimativa por time: mediana ${fmt(q(err, 0.5))}, 9 em 10 até ${fmt(q(err, 0.9))}, máximo ${fmt(Math.max(...err))}`);
  console.log(`erro na diferença entre os times: mediana ${fmt(q(errD, 0.5))}, 9 em 10 até ${fmt(q(errD, 0.9))}`);
  // para ajustar Maze.ANDAR: mínimos quadrados de (simulado - leitura) contra salas, maridos e itens
  console.log(JSON.stringify(linhas.map((l) => [l.cells, l.maridos, l.itens, l.est, l.sim])));
  process.exit(0);
}

const auto = R.tamanhoLabirinto || Maze.tamanhoPara(CONFIG.noivos, [0, 1]);
const est = Maze.estimativa(CONFIG.noivos, [0, 1], R);
for (const cells of sizes.length ? sizes : [auto]) {
  const res = [], teams = [[], []], semAj = [[], []], gap = [];
  let vitorias = [0, 0], virou = 0, ultimaAntes = 0;
  for (let i = 0; i < PARTIDAS; i++) {
    const s = 1 + Math.floor(rand() * 1e9);
    const mz = Maze.generatePair(cells, s, CONFIG.magos, CONFIG.noivos, OBST, [0, 1], { tochas: R.tochasNoChao });
    const com = partida(mz, s, REGRA), t = com.t;
    teams[0].push(t[0]); teams[1].push(t[1]);
    res.push(Math.min(...t)); gap.push(Math.abs(t[0] - t[1]));
    const v = vence(t); if (v >= 0) vitorias[v]++;
    // a mesma partida sem a última ajuda: ela decidiu quem venceu?
    const sem = partida(mz, s, { ...REGRA, semUltima: true });
    if (vence(sem.t) !== v) virou++;
    if (com.eus.some((e) => e.st.ajudaM != null && e.st.ajudaM < Math.min(...t))) ultimaAntes++;
    const so = partida(mz, s, { semAjudas: true });
    semAj[0].push(so.t[0]); semAj[1].push(so.t[1]);
  }
  console.log(`labirinto ${cells}: vencedor chega em ${fmt(q(res, 0.5))} (metade das partidas); 8 em cada 10 entre ${fmt(q(res, 0.1))} e ${fmt(q(res, 0.9))}` +
    `  | sozinho: time 1 ${fmt(q(teams[0], 0.5))}, time 2 ${fmt(q(teams[1], 0.5))}`);
  console.log(`  vitórias: time 1 ${pct(vitorias[0], PARTIDAS)} x time 2 ${pct(vitorias[1], PARTIDAS)}; diferença de chegada entre os times: metade até ${fmt(q(gap, 0.5))}, 9 em 10 até ${fmt(q(gap, 0.9))}`);
  console.log(`  a última ajuda mudou o vencedor em ${pct(virou, PARTIDAS)} (chegou a algum time antes do fim em ${pct(ultimaAntes, PARTIDAS)})`);
  console.log(`  sem ajudas: time 1 ${fmt(q(semAj[0], 0.5))}, time 2 ${fmt(q(semAj[1], 0.5))} | estimativa da tela de escalação: ${fmt(est[0])} e ${fmt(est[1])}`);
}
[0, 1].forEach((t) => {
  const ks = CONFIG.noivos.map((_, i) => i).filter((i) => Maze.groomInTeam(CONFIG.noivos[i], t));
  const c = ks.reduce((a, i) => a + aventura(i), 0);
  const ad = Maze.adiantoAjudas(est, t);
  console.log(`time ${t + 1}: ${ks.map((i) => CONFIG.noivos[i].nome).join(', ')} (aventuras ~${fmt(c)})${ad ? ` | ajudas ${ad.toFixed(1)} min antes` : ''}`);
});
console.log('ajudas:', JSON.stringify(R.ajudas || {}), '(minutos, para 3 maridos; proporcional com mais) | tamanho automático:', auto,
  '| última ajuda: um marido por vez, a cada', Maze.AJUDA.VINDA_S, 's, só para quem não está na frente');
