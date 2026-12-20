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
const PARTIDAS = 400;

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
const T = Maze.T;
const R = CONFIG.regras;
const D = [[0, -1], [1, 0], [0, 1], [-1, 0]];

let seed = 12345;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

const ler = (s) => HUMANO.lerFixo + 0.018 * s.length + s.length * HUMANO.lerPorLetra;
const espera = () => { let t = 0; for (let s = R.esperaAoErrar || 0; s > 0; s--) t += 0.7 + 0.018 * 10; return t; };

function pergunta(texto, opcoes, errou, acertou) {
  const alt = !!opcoes;
  const decidir = alt ? HUMANO.decidirAlternativas + opcoes.join(' ').length * HUMANO.lerPorLetra : HUMANO.decidirSimNao;
  let t = ler(texto) + decidir;
  while (rand() < (alt ? HUMANO.errarAlternativas : HUMANO.errarSimNao)) t += ler(errou || 'Hmm... não foi isso! Tenta de novo.') + espera() + decidir;
  return t + ler(acertou || 'Muito bem!');
}

function premio(p) { return p ? 4 + ler('Vocês ganharam uma TOCHA! Agora dá pra enxergar mais longe.') : 0; }

function aventura(i) {
  const n = CONFIG.noivos[i];
  let t = 2; // "!", o marido vem andando, aparece o retrato
  for (const s of n.aventura || []) {
    if (typeof s === 'string') t += ler(n.nome + ': ' + s);
    else if (s.narrador) t += ler(s.narrador);
    else if (s.luta) t += HUMANO.luta;
    else if (s.pergunta) t += pergunta(s.pergunta, s.opcoes, s.errou, s.acertou);
  }
  return t + premio(n.premio) + premio(n.premioReal) + ler('Fulano agora segue a esposa!') + ler('Faltam 2 marido(s) para abrir a saída.');
}

function quiz() {
  const q = CONFIG.perguntas[Math.floor(rand() * CONFIG.perguntas.length)] || { pergunta: '', alternativas: [] };
  const decidir = HUMANO.decidirAlternativas + q.alternativas.join(' ').length * HUMANO.lerPorLetra;
  let t = ler('Eu sou o Mago Cupido! Acerte minha pergunta e ganhe uma BÚSSOLA!') + ler(q.pergunta) + decidir;
  while (rand() < HUMANO.errarAlternativas) t += 2 * ler('Errou! A certa era: Prata.') + espera() + ler(q.pergunta) + decidir;
  return t + ler('ACERTOU! Muito bem, esposa!') + premio(true);
}

// Um time: explora sempre a casa desconhecida mais próxima (com bússola, vai direto ao objetivo).
function time(mz) {
  const { tiles } = mz;
  const st = { t: 0, px: mz.start.x, py: mz.start.y, pick: false, compass: false, torches: 0 };
  const known = new Set();
  const grooms = mz.grooms.map((g) => ({ ...g, done: false }));
  const wizards = mz.wizards.map((m) => ({ ...m, done: false }));
  const obstacles = (mz.obstacles || []).map((o) => ({ ...o, cfg: OBST[o.idx], seen: false, open: false }));
  const bichos = (mz.bichos || []).map((b) => ({ ...b, done: false }));
  const semBicho = (o) => !bichos.some((b) => b.ob === o.idx && !b.done);
  const obsAt = (x, y) => obstacles.find((o) => o.x === x && o.y === y);
  const A = R.ajudas || {};
  const applied = new Set();
  const fator = Maze.fatorAjudas(mz.grooms.length); // como em UI.checkHelp
  const ajudas = () => {
    const m = st.t / 60 / fator;
    if (A.bussola != null && m >= A.bussola && !applied.has('b')) { applied.add('b'); st.compass = true; }
    if (A.visao != null && m >= A.visao && !applied.has('v')) { applied.add('v'); st.torches = R.visao.length - 1; }
    if (A.maridos != null && m >= A.maridos && !applied.has('m')) { // os maridos que faltam vêm até a esposa
      applied.add('m'); st.pick = true; st.compass = true; obstacles.forEach((o) => { o.open = true; });
      bichos.forEach((b) => { b.done = true; });
      for (const g of grooms) if (!g.done) { g.done = true; st.t += aventura(g.idx); }
    }
  };
  const need = R.noivosParaSair === 'todos' || R.noivosParaSair == null ? grooms.length : Math.min(R.noivosParaSair, grooms.length);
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
      g.done = true;
      st.t += aventura(g.idx);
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
      st.t += quiz();
      if (m.recompensa === 'picareta') st.pick = true;
      if (m.recompensa === 'bussola') st.compass = true;
      if (m.recompensa === 'tocha') st.torches++;
    }
    ajudas();
  };
  const floorTorches = new Set((mz.torches || []).map((t) => t.x + ',' + t.y));
  const objective = () => bichos.find((b) => !b.done && obstacles.some((o) => !o.open && o.idx === b.ob && groomDone(o.groomIdx)))
    || grooms.find((g) => !g.done) || mz.exit;
  see();
  for (let guard = 0; guard < 50000; guard++) {
    events();
    if (exitOpen() && st.px === mz.exit.x && st.py === mz.exit.y) return st.t;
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
      if (st.t > 3600) return st.t;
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
      if (exitOpen() && st.px === mz.exit.x && st.py === mz.exit.y) return st.t;
    }
  }
  return st.t;
}

const fmt = (s) => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const args = process.argv.slice(2);
const sizes = args.map(Number).filter(Boolean);
// --times=1,1,2,1,2,2,0: o time de cada marido, na ordem do index.html (1, 2, 12 = os dois, 0 = fora),
// como na tela de escalação. Sem isso, vale o "time:" de cada arquivo.
const tArg = args.find((a) => a.startsWith('--times='));
if (tArg) tArg.slice(8).split(',').forEach((v, k) => { if (CONFIG.noivos[k]) CONFIG.noivos[k].time = v === '12' ? null : Number(v); });
const auto = R.tamanhoLabirinto || Maze.tamanhoPara(CONFIG.noivos, [0, 1]);
for (const cells of sizes.length ? sizes : [auto]) {
  const res = [], teams = [[], []];
  for (let i = 0; i < PARTIDAS; i++) {
    const s = 1 + Math.floor(rand() * 1e9);
    const t = Maze.generatePair(cells, s, CONFIG.magos, CONFIG.noivos, OBST, [0, 1], { tochas: R.tochasNoChao }).map(time);
    teams[0].push(t[0]); teams[1].push(t[1]);
    res.push(Math.min(...t));
  }
  const q = (arr, p) => arr.slice().sort((a, b) => a - b)[Math.floor(p * (arr.length - 1))];
  console.log(`labirinto ${cells}: vencedor chega em ${fmt(q(res, 0.5))} (metade das partidas); 8 em cada 10 entre ${fmt(q(res, 0.1))} e ${fmt(q(res, 0.9))}` +
    `  | sozinho: time 1 ${fmt(q(teams[0], 0.5))}, time 2 ${fmt(q(teams[1], 0.5))}`);
}
[0, 1].forEach((t) => {
  const ks = CONFIG.noivos.map((_, i) => i).filter((i) => Maze.groomInTeam(CONFIG.noivos[i], t));
  const c = ks.reduce((a, i) => a + aventura(i), 0);
  console.log(`time ${t + 1}: ${ks.map((i) => CONFIG.noivos[i].nome).join(', ')} (aventuras ~${fmt(c)})`);
});
console.log('ajudas:', JSON.stringify(R.ajudas || {}), '(minutos, para 3 maridos; proporcional com mais) | tamanho automático:', auto);
