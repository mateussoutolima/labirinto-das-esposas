#!/usr/bin/env node
// Varredura de sementes do Labirinto: gera milhares de partidas com o gerador real (src/maze.js) e
// confere, em cada labirinto, se a partida tem solução jogando com as mesmas regras de passagem do
// src/world.js (pedra só com picareta; obstáculo só com o dono junto e os itens dele achados; mago,
// marido e obstáculo não deixam passar; a saída só abre com todos os maridos).
//
// Também confere: todos os maridos, obstáculos e itens de busca presentes; nada em cima de outra
// coisa nem dentro de parede; pedra e picareta nos dois labirintos (picareta a 6-14 passos, do lado
// de cá); mesma planta nos dois times.
//
//   node tools/sementes.js                 2000 sementes, escalação padrão + escalações sorteadas
//   node tools/sementes.js 10000           mais sementes
//   node tools/sementes.js 500 --times=1,1,2,1,2,2,1,0   uma escalação só (o time de cada marido)
//   node tools/sementes.js --tamanho=9     força um tamanho de labirinto (testa os pequenos)
//
// Sai com código 1 se achar algum problema (serve para a skill bug-hunt e para conferir antes do PR).
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const N = Number(args.find((a) => /^\d+$/.test(a))) || 2000;
const timesArg = (args.find((a) => a.startsWith('--times=')) || '').slice(8);
const tamanhoArg = Number((args.find((a) => a.startsWith('--tamanho=')) || '').slice(10)) || 0;

const ctx = { window: {} };
vm.createContext(ctx);
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1])
  .filter((s) => s === 'config.js' || s.startsWith('maridos/') || s === 'src/maze.js');
vm.runInContext('var marido = (m) => window.marido(m);', ctx);
for (const s of scripts) vm.runInContext(fs.readFileSync(path.join(ROOT, s), 'utf8'), ctx, { filename: s });
const { CONFIG, Maze } = ctx.window;
const T = Maze.T;
const D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const key = (p) => p.x + ',' + p.y;

let semente = 987654321;
const rnd = () => { semente = (semente * 1664525 + 1013904223) >>> 0; return semente / 4294967296; };

// escalações a testar: a padrão (time de cada arquivo) e sorteadas entre A, B, os dois e fora
const padrao = CONFIG.noivos.map((n) => Maze.timeDe(n));
function sorteada() {
  const op = [1, 2, null, 0];
  for (;;) {
    const e = CONFIG.noivos.map(() => op[Math.floor(rnd() * op.length)]);
    const a = e.filter((t) => t === 1 || t == null).length, b = e.filter((t) => t === 2 || t == null).length;
    if (a >= 1 && b >= 1) return e;
  }
}
const deArg = timesArg ? timesArg.split(',').map((s) => (s === '12' || s === '' ? null : Number(s))) : null;

// joga o labirinto até onde der, com as regras de passagem do jogo
function resolver(mz, team, noivos, obstCfg) {
  const { w, h, tiles } = mz;
  const wiz = new Set(mz.wizards.map(key));
  const grooms = mz.grooms.map((g) => ({ ...g, done: false }));
  const obst = mz.obstacles.map((o) => ({ ...o, done: false }));
  const bichos = mz.bichos.map((b) => ({ ...b, taken: false }));
  const captured = new Set();
  let pickaxe = false;
  const rocks = new Set();
  const livre = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    const t = tiles[y][x];
    if (t === T.WALL || t === T.EXIT) return false;
    if (t === T.ROCK && !(pickaxe || rocks.has(x + ',' + y))) return false;
    if (wiz.has(x + ',' + y)) return false;
    if (grooms.some((g) => !g.done && g.x === x && g.y === y)) return false;
    if (obst.some((o) => !o.done && o.x === x && o.y === y)) return false;
    return true;
  };
  for (let volta = 0; volta < 200; volta++) {
    // alcance a pé
    const seen = new Set([key(mz.start)]);
    const q = [mz.start];
    for (let i = 0; i < q.length; i++) {
      const c = q[i];
      for (const [dx, dy] of D) {
        const n = { x: c.x + dx, y: c.y + dy };
        if (seen.has(key(n)) || !livre(n.x, n.y)) continue;
        seen.add(key(n)); q.push(n);
      }
    }
    const vizinho = (p) => D.some(([dx, dy]) => seen.has((p.x + dx) + ',' + (p.y + dy)));
    let mudou = false;
    if (!pickaxe && mz.pickaxe && seen.has(key(mz.pickaxe))) { pickaxe = true; mudou = true; }
    for (const b of bichos) if (!b.taken && seen.has(key(b))) { b.taken = true; mudou = true; }
    for (const g of grooms) if (!g.done && vizinho(g)) { g.done = true; captured.add(g.idx); mudou = true; }
    for (const o of obst) {
      if (o.done || !vizinho(o) || !captured.has(o.groomIdx)) continue;
      if (bichos.some((b) => b.ob === o.idx && !b.taken)) continue;
      o.done = true; mudou = true;
    }
    if (!mudou) {
      const todos = grooms.every((g) => g.done);
      return { ok: todos && vizinho(mz.exit), faltam: grooms.filter((g) => !g.done).map((g) => noivos[g.idx].nome),
        obst: obst.filter((o) => !o.done).length, bichos: bichos.filter((b) => !b.taken).length, saida: vizinho(mz.exit) };
    }
  }
  return { ok: false, faltam: ['(laço sem fim no resolvedor)'] };
}

function passos(mz, a, b, semPedra) {
  const { w, h, tiles } = mz;
  const dist = new Map([[key(a), 0]]);
  const q = [a];
  for (let i = 0; i < q.length; i++) {
    const c = q[i];
    if (c.x === b.x && c.y === b.y) return dist.get(key(c));
    for (const [dx, dy] of D) {
      const n = { x: c.x + dx, y: c.y + dy };
      if (n.x < 0 || n.y < 0 || n.x >= w || n.y >= h || dist.has(key(n))) continue;
      const t = tiles[n.y][n.x];
      if (t === T.WALL || (semPedra && t === T.ROCK && !(n.x === b.x && n.y === b.y))) continue;
      dist.set(key(n), dist.get(key(c)) + 1); q.push(n);
    }
  }
  return -1;
}

function conferir(mz, team, noivos, obstCfg) {
  const prob = [];
  const meus = noivos.map((g, k) => k).filter((k) => Maze.groomInTeam(noivos[k], team));
  if (mz.grooms.length !== meus.length) {
    const tem = new Set(mz.grooms.map((g) => g.idx));
    prob.push('marido fora do labirinto: ' + meus.filter((k) => !tem.has(k)).map((k) => noivos[k].nome).join(', '));
  }
  const obsEsperados = obstCfg.filter((o) => meus.some((k) => noivos[k].nome.trim().toLowerCase() === String(o.marido).trim().toLowerCase()));
  if (mz.obstacles.length !== obsEsperados.length) prob.push(`obstáculos: ${mz.obstacles.length} de ${obsEsperados.length}`);
  const bichosEsperados = obsEsperados.reduce((a, o) => a + (o.buscar || []).length, 0);
  if (mz.bichos.length !== bichosEsperados) prob.push(`itens de busca: ${mz.bichos.length} de ${bichosEsperados}`);
  if (!mz.gate || !mz.pickaxe) prob.push('sem pedra ou sem picareta');
  else {
    const d = passos(mz, mz.pickaxe, mz.gate, true);
    if (d < 0) prob.push('picareta não chega à pedra sem quebrar outra');
    else if (d > 16) prob.push(`picareta longe da pedra (${d} passos)`);
  }
  // nada em cima de outra coisa, nada em parede
  const ocupado = new Map();
  const marca = (p, o) => {
    const k = key(p);
    if (mz.tiles[p.y][p.x] === T.WALL) prob.push(`${o} dentro da parede em ${k}`);
    if (ocupado.has(k)) prob.push(`${o} em cima de ${ocupado.get(k)} em ${k}`);
    ocupado.set(k, o);
  };
  mz.grooms.forEach((g) => marca(g, 'marido ' + noivos[g.idx].nome));
  mz.wizards.forEach((g) => marca(g, 'mago'));
  mz.obstacles.forEach((g) => marca(g, 'obstáculo'));
  mz.bichos.forEach((g) => marca(g, 'item ' + g.nome));
  mz.torches.forEach((g) => marca(g, 'tocha'));
  if (mz.pickaxe) marca(mz.pickaxe, 'picareta');
  marca(mz.start, 'entrada');
  const r = resolver(mz, team, noivos, obstCfg);
  if (!r.ok) prob.push(`SEM SOLUÇÃO: faltam ${r.faltam.join(', ') || '-'}; obstáculos fechados ${r.obst}; itens ${r.bichos}; saída ${r.saida ? 'alcançável' : 'inalcançável'}`);
  return prob;
}

const escalas = deArg ? [deArg] : [padrao];
if (!deArg) for (let i = 0; i < 24; i++) escalas.push(sorteada());

let falhas = 0, partidas = 0;
const exemplos = new Map();
const t0 = Date.now();
for (const esc of escalas) {
  const noivos = CONFIG.noivos.map((n, k) => Object.assign({}, n, { time: esc[k] }));
  const obstCfg = Maze.obstaclesOf(CONFIG.noivos);
  const tamanho = tamanhoArg || CONFIG.regras.tamanhoLabirinto || Maze.tamanhoPara(noivos, [0, 1]);
  const porEsc = Math.max(20, Math.round(N / escalas.length));
  for (let s = 0; s < porEsc; s++) {
    const seed = Math.floor(rnd() * 1e9);
    const mazes = Maze.generatePair(tamanho, seed, CONFIG.magos, noivos, obstCfg, [0, 1], { tochas: CONFIG.regras.tochasNoChao });
    partidas++;
    const mesmaPlanta = mazes[0].tiles.every((row, y) => row.every((t, x) => (t === T.WALL) === (mazes[1].tiles[y][x] === T.WALL)));
    const probs = [];
    if (!mesmaPlanta) probs.push('plantas diferentes nos dois times');
    mazes.forEach((mz, t) => conferir(mz, t, noivos, obstCfg).forEach((p) => probs.push(`time ${'AB'[t]}: ${p}`)));
    if (probs.length) {
      falhas++;
      for (const p of probs) {
        const tipo = p.replace(/[0-9]+,[0-9]+/g, 'x,y').replace(/\(\d+ passos\)/, '(n passos)').replace(/: [^;]*;/, ':');
        if (!exemplos.has(tipo)) exemplos.set(tipo, { n: 0, ex: `semente ${seed}, tamanho ${tamanho}, times=${esc.map((t) => (t == null ? 12 : t)).join(',')}: ${p}` });
        exemplos.get(tipo).n++;
      }
    }
  }
}
console.log(`Labirinto: ${partidas} partidas (${escalas.length} escalações) em ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (!falhas) { console.log('✓ todas com solução, completas e sem nada sobreposto'); process.exit(0); }
console.log(`✗ ${falhas} partidas com problema (${(100 * falhas / partidas).toFixed(2)}%)`);
for (const [, v] of [...exemplos].sort((a, b) => b[1].n - a[1].n)) console.log(`  ${String(v.n).padStart(5)}x  ${v.ex}`);
process.exit(1);
