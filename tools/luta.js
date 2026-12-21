#!/usr/bin/env node
// Simulador do Ringue dos Maridos: robôs lutam com as regras reais (src/luta-regras.js).
// Mostra a tabela de quadros dos golpes, a duração dos rounds e das partidas, a vantagem de lado,
// e procura combos grandes demais (um robô que aperta botões ao acaso contra um boneco parado).
//
//   node tools/luta.js [lutas]
const R = require('../src/luta-regras.js');

const N = Number(process.argv[2]) || 300;
const fmt = (s) => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ---------------------------------------------------------------- tabela de quadros
console.log('Golpes (quadros a 60 por segundo; vantagem = quadros livres antes do rival)\n');
console.log('golpe       preparo ativo recup  dano  no acerto  na defesa  nível');
for (const [nome, g] of Object.entries(R.GOLPES)) {
  if (g.ar) { console.log(`${nome.padEnd(11)} ${String(g.ini).padStart(5)} ${String(g.ativo).padStart(5)}     -  ${String(g.dano).padStart(4)}   (no ar: vantagem depende da altura)   ${g.nivel}`); continue; }
  const resto = g.ativo - 1 + g.rec;
  const vh = g.derruba ? 'derruba' : g.atord != null ? (g.atord - resto >= 0 ? '+' : '') + (g.atord - resto) : '-';
  const vb = g.bloq != null ? (g.bloq - resto >= 0 ? '+' : '') + (g.bloq - resto) : '-';
  const dano = g.golpes ? `${g.golpes}x${g.dano}` : String(g.dano);
  console.log(`${nome.padEnd(11)} ${String(g.ini).padStart(5)} ${String(g.ativo).padStart(5)} ${String(g.rec).padStart(5)}  ${dano.padStart(4)}  ${vh.padStart(9)}  ${vb.padStart(9)}  ${g.nivel || 'agarra'}`);
}

// ---------------------------------------------------------------- robô
// Cada robô decide um plano (uma fila de entradas, quadro a quadro) olhando a distância e o rival.
// rel: 'f' frente, 't' trás, 'b' baixo, 'c' cima, combinações ('bf' = baixo-frente).
function robo(t, hab, rng) {
  let fila = [];
  let reacao = 0;
  let visto = null;
  let retranca = 0;
  const ent = (rel, extra) => Object.assign({ rel }, extra || {});
  const segura = (rel, n, extra) => Array.from({ length: n }, () => ent(rel, extra));
  const meiaLua = (botao) => [ent('b'), ent('b'), ent('bf'), ent('bf'), ent('f'), ent('f', { [botao]: true }), ent('f', { [botao]: true })];
  const subida = () => [ent('f'), ent('f'), ent('b'), ent('b'), ent('bf'), ent('bf', { a: true }), ent('bf', { a: true })];
  const investida = () => [ent('b'), ent('b'), ent('bt'), ent('bt'), ent('t'), ent('t', { b: true }), ent('t', { b: true })];
  const superC = () => [ent('b'), ent('bf'), ent('f'), ent('b'), ent('bf'), ent('f', { a: true }), ent('f', { a: true })];
  const botao = (b, rel, n) => [ent(rel || '', { [b]: true }), ent(rel || '', { [b]: true }), ent(rel || '', { [b]: true }), ...segura(rel || '', n || 0)];
  const espera = (n) => segura('', n);
  const quer = (p) => rng() < p;

  function planejar(est, f, o) {
    const dx = Math.abs(o.x - f.x);
    const projVindo = est.proj.find((p) => p.dono !== t && Math.sign(p.vx) === Math.sign(f.x - p.x) && Math.abs(p.x - f.x) < 300);
    if (f.super >= R.SUPER && dx < 260 && quer(0.4)) return superC();
    if (o.noAr && o.estado !== 'caindo' && dx < 240 && quer(hab * 0.7)) return subida();
    if (projVindo) {
      const dp = Math.abs(projVindo.x - f.x);
      // pula o projétil para frente e cai chutando, se der para chegar; senão defende
      if (dx < 460 && dp < 200 && dp > 60 && quer(0.4 + hab * 0.5)) return [ent('cf'), ...espera(22), ...botao('b'), ...espera(14), ...botao('a'), ...espera(4), ...meiaLua('a')];
      if (dp >= 200) return segura('f', 8); // ainda longe: avança mais um pouco
      return segura('t', 22);
    }
    if (o.estado === 'golpe' && o.golpe && dx < 220 && quer(hab)) return segura(o.golpe.nivel === 'baixo' ? 'bt' : 't', 18);
    if (['atordoado'].includes(o.estado) && dx < 160) return [...botao('a'), ...espera(4), ...meiaLua('a')];
    // rival na retranca (segurando para trás ou defendendo): chega perto e agarra, ou dá rasteira
    retranca = retranca * 0.97 + ((o.dir === 4 || o.dir === 1 || o.estado === 'defendendo') ? 0.03 : 0);
    if (retranca > 0.35 && quer(0.5)) {
      const chega = segura('f', Math.max(0, Math.ceil((dx - 90) / 3.4)));
      return quer(0.65) ? [...chega, ent('', { a: true, b: true }), ent('', { a: true, b: true }), ...espera(18)]
        : [...segura('f', Math.max(0, Math.ceil((dx - 120) / 3.4))), ...botao('b', 'b'), ...espera(16)];
    }
    // rival que solta especial de longe e fica parado: punir a recuperação de perto, pular o projétil de longe
    if (o.estado === 'golpe' && o.golpe && o.golpe.especial && dx < 200 && quer(hab)) return [...botao('b'), ...espera(4), ...meiaLua('a')];
    if (dx > 380) {
      const r = rng();
      if (r < 0.3) return [...meiaLua('a'), ...espera(22)];
      if (r < 0.62) return segura('f', 18 + Math.floor(rng() * 20));
      if (r < 0.76) return [ent('cf'), ...espera(20), ...botao('b'), ...espera(20)];
      if (r < 0.86) return [ent('f'), ent(''), ent('f'), ...espera(14)];
      return espera(14);
    }
    if (dx > 170) {
      const r = rng();
      if (r < 0.26) return segura('f', 12 + Math.floor(rng() * 14));
      if (r < 0.42) return [...botao('b', 'f'), ...espera(10)];
      if (r < 0.58) return [ent('cf'), ...espera(18), ...botao('b'), ...espera(22), ...botao('a'), ...espera(4), ...meiaLua('a')];
      if (r < 0.7) return [...investida(), ...espera(20)];
      if (r < 0.84) return segura('t', 20);
      return [...meiaLua('a'), ...espera(20)];
    }
    const r = rng();
    if (r < 0.26) return [...botao('a'), ...espera(4), ...botao('a'), ...espera(2), ...meiaLua('a'), ...espera(10)];
    if (r < 0.42) return [...botao('b', 'b'), ...espera(14)];
    if (r < 0.54) return [...segura('f', Math.max(0, Math.ceil((dx - 80) / 3.4))), ent('', { a: true, b: true }), ent('', { a: true, b: true }), ...espera(20)];
    if (r < 0.72) return segura(quer(0.5) ? 'bt' : 't', 20);
    if (r < 0.84) return [...botao('b'), ...espera(4), ...investida()];
    if (r < 0.92) return [ent('t'), ent(''), ent('t'), ...espera(16)];
    return [...botao('a', 'b'), ...espera(6)];
  }

  return function (est) {
    const f = est.lutadores[t], o = est.lutadores[1 - t];
    if (['atordoado', 'caindo', 'deitado', 'agarrado', 'levantando', 'defendendo'].includes(f.estado)) {
      // defendendo: continua na guarda (agachado contra rasteira) e decide o que fazer logo depois
      if (f.estado === 'defendendo') { fila = []; reacao = 0; return converter(f, ent(o.golpe && o.golpe.nivel === 'baixo' ? 'bt' : 't')); }
      fila = [];
      if (f.estado === 'agarrado' && quer(hab * 0.35)) return { a: true, b: true };
      return {};
    }
    // reage a um ataque que vem vindo (uma vez por ataque): defende, com chance pela habilidade
    const dx = Math.abs(o.x - f.x);
    const amea = o.estado === 'golpe' && o.golpe && o.gq <= o.golpe.ini + 1 && dx < 240 ? o.golpe
      : est.proj.find((p) => p.dono !== t && Math.abs(p.x - f.x) < 260 && Math.sign(p.vx) === Math.sign(f.x - p.x));
    if (amea && amea !== visto && ['livre', 'aterrissa'].includes(f.estado)) {
      visto = amea;
      if (quer(hab)) fila = segura(amea.nivel === 'baixo' ? 'bt' : amea.nivel === 'alto' ? 't' : quer(0.5) ? 'bt' : 't', 22);
    }
    if (!fila.length) {
      if (reacao > 0) { reacao--; return {}; }
      fila = planejar(est, f, o);
      reacao = Math.floor(rng() * 6);
    }
    return converter(f, fila.shift());
  };
  function converter(f, p) {
    const fr = f.lado > 0 ? 'right' : 'left', tr = f.lado > 0 ? 'left' : 'right';
    const e = { a: !!p.a, b: !!p.b, esp: !!p.esp };
    if (p.rel.includes('f')) e[fr] = true;
    if (p.rel.includes('t')) e[tr] = true;
    if (p.rel.includes('b')) e.down = true;
    if (p.rel.includes('c')) e.up = true;
    return e;
  }
}

// ---------------------------------------------------------------- lutas
function lutar(rng, habs) {
  const est = R.nova({ rng });
  const bots = [robo(0, habs[0], rng), robo(1, habs[1], rng)];
  const rounds = [];
  let ini = 0, combos = [0, 0], maior = 0, kos = 0, tempos = 0, usos = {}, preso = null;
  const mesmo = [{ e: '', n: 0 }, { e: '', n: 0 }];
  for (let q = 0; q < 60 * 60 * 12; q++) {
    const ev = R.passo(est, [bots[0](est), bots[1](est)]);
    // ninguém pode ficar muito tempo preso num estado que não seja livre (ex.: agarrado sem quem agarra)
    est.lutadores.forEach((f, i) => {
      if (f.estado === mesmo[i].e) mesmo[i].n++; else mesmo[i] = { e: f.estado, n: 0 };
      if (est.fase === 'luta' && mesmo[i].n > 300 && !['livre', 'defendendo'].includes(f.estado)) preso = f.estado;
    });
    for (const e of ev) {
      if (e.tipo === 'lutem') ini = est.q;
      if (e.tipo === 'acerto') {
        combos[e.alvo] = e.combo > 1 ? combos[e.alvo] + e.dano : e.dano;
        maior = Math.max(maior, combos[e.alvo]);
        usos[e.golpe] = (usos[e.golpe] || 0) + 1;
      }
      if (e.tipo === 'ko' || e.tipo === 'tempo') { rounds.push((est.q - ini) / 60); if (e.tipo === 'ko') kos++; else tempos++; }
    }
    if (est.fase === 'fim') return { venc: est.vencedor, rounds, maior, kos, tempos, total: est.q / 60, usos, preso };
  }
  return { venc: null, rounds, maior, kos, tempos, total: est.q / 60, usos, travou: true };
}

let semente = 12345;
const rng = () => { semente ^= semente << 13; semente >>>= 0; semente ^= semente >> 17; semente ^= semente << 5; semente >>>= 0; return semente / 4294967296; };

console.log(`\n${N} lutas entre robôs iguais (habilidade 0,6)\n`);
const tot = { v: [0, 0, 0], rounds: [], partidas: [], maior: 0, kos: 0, tempos: 0, travou: 0, usos: {}, presos: [] };
for (let k = 0; k < N; k++) {
  const r = lutar(rng, [0.6, 0.6]);
  tot.v[r.venc == null ? 2 : r.venc]++;
  tot.rounds.push(...r.rounds); tot.partidas.push(r.total);
  tot.maior = Math.max(tot.maior, r.maior); tot.kos += r.kos; tot.tempos += r.tempos;
  if (r.travou) tot.travou++;
  if (r.preso) tot.presos.push(r.preso);
  for (const [g, n] of Object.entries(r.usos)) tot.usos[g] = (tot.usos[g] || 0) + n;
}
const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
console.log(`Lado: Time A ${(tot.v[0] / N * 100).toFixed(0)}%  x  Time B ${(tot.v[1] / N * 100).toFixed(0)}%  (empates ${tot.v[2]}, travadas ${tot.travou})`);
console.log(tot.presos.length ? `ATENÇÃO: lutador preso em ${tot.presos.join(', ')}` : 'Ninguém ficou preso num estado (agarrado, atordoado...)');
console.log(`Round: média ${avg(tot.rounds).toFixed(0)} s, mediana ${med(tot.rounds).toFixed(0)} s; ${(tot.tempos / (tot.kos + tot.tempos) * 100).toFixed(0)}% acabam no tempo`);
console.log(`Partida (com as telas de round): média ${fmt(avg(tot.partidas))}, ${(tot.rounds.length / N).toFixed(1)} rounds`);
console.log(`Maior combo entre robôs: ${tot.maior} (${(tot.maior / R.VIDA * 100).toFixed(0)}% da vida)`);
const totalAcertos = Object.values(tot.usos).reduce((s, x) => s + x, 0);
console.log('Acertos por golpe: ' + Object.entries(tot.usos).sort((a, b) => b[1] - a[1]).map(([g, n]) => `${g} ${(n / totalAcertos * 100).toFixed(0)}%`).join(', '));

// quem defende melhor ganha? (a habilidade tem de pesar)
let melhor = 0;
for (let k = 0; k < N; k++) { const lado = k % 2; const habs = lado ? [0.35, 0.85] : [0.85, 0.35]; const r = lutar(rng, habs); if (r.venc === lado) melhor++; }
console.log(`Robô que defende e reage melhor (0,85 x 0,35) vence ${(melhor / N * 100).toFixed(0)}%`);

// ---------------------------------------------------------------- estratégias simples (gente na festa)
// jogador que só faz uma coisa, contra o robô (habilidade 0,6): ninguém deve ganhar só assim
function roteiro(t, tipo, rng) {
  let q = 0;
  return function (est) {
    q++;
    const f = est.lutadores[t], fr = f.lado > 0 ? 'right' : 'left', tr = f.lado > 0 ? 'left' : 'right';
    if (tipo === 'esmaga') return { a: rng() < 0.3, b: rng() < 0.3, esp: rng() < 0.1, [rng() < 0.5 ? fr : tr]: rng() < 0.6, down: rng() < 0.2, up: rng() < 0.05 };
    if (tipo === 'retranca') return { [tr]: true, down: true };
    if (tipo === 'especial') return { [tr]: true, esp: q % 8 < 2 };
    if (tipo === 'pula') return { [fr]: true, up: q % 50 < 4, b: q % 50 > 20 && q % 50 < 24 };
    return {};
  };
}
for (const tipo of ['esmaga', 'retranca', 'especial', 'pula']) {
  let v = 0, dur = 0;
  const M = Math.max(40, Math.floor(N / 4));
  for (let k = 0; k < M; k++) {
    const lado = k % 2;
    const est = R.nova({ rng });
    const bots = [];
    bots[lado] = roteiro(lado, tipo, rng); bots[1 - lado] = robo(1 - lado, 0.6, rng);
    while (est.fase !== 'fim' && est.q < 60 * 60 * 12) R.passo(est, [bots[0](est), bots[1](est)]);
    if (est.vencedor === lado) v++;
    dur += est.q / 60;
  }
  console.log(`Só ${tipo.padEnd(9)} contra o robô: vence ${(v / M * 100).toFixed(0)}% (partida média ${fmt(dur / M)})`);
}

// ---------------------------------------------------------------- caça ao combo infinito
// um robô aperta botões e direções ao acaso, colado num boneco que não faz nada
let pior = { dano: 0, seq: '' };
for (let k = 0; k < 4000; k++) {
  const est = R.nova({ rng });
  while (est.fase !== 'luta') R.passo(est, [{}, {}]);
  est.lutadores[0].x = 420; est.lutadores[1].x = 500 + rng() * 200;
  if (rng() < 0.3) est.lutadores[1].x = R.PAREDE[1];
  est.lutadores[0].super = rng() < 0.5 ? R.SUPER : 0;
  let combo = 0, seq = [];
  for (let q = 0; q < 240; q++) {
    const e = { right: rng() < 0.5, down: rng() < 0.3, up: rng() < 0.05, left: rng() < 0.08, a: rng() < 0.25, b: rng() < 0.2, esp: rng() < 0.08 };
    const ev = R.passo(est, [e, {}]);
    for (const x of ev) if (x.tipo === 'acerto') { combo = x.combo > 1 ? combo + x.dano : x.dano; seq.push(x.golpe); if (combo > pior.dano) pior = { dano: combo, seq: seq.slice(-8).join(' > ') }; }
    if (est.fase !== 'luta') break;
  }
}
console.log(`Maior combo ao acaso contra boneco parado: ${pior.dano} (${(pior.dano / R.VIDA * 100).toFixed(0)}% da vida): ${pior.seq}`);

// ---------------------------------------------------------------- espelho
// Trocar os lados, com as entradas espelhadas (esquerda <-> direita), tem de dar a luta espelhada,
// quadro a quadro. Pega qualquer vantagem do Time A pela ordem do laço (quem move, decide ou
// é empurrado primeiro) e arredondamentos que decidem uma borda de um lado e não do outro.
// Confere também: vida em [0, VIDA] e ninguém fora das paredes. Sai com 1 se algo quebrar.
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const espelhar = (e) => ({ up: e.up, down: e.down, left: e.right, right: e.left, a: e.a, b: e.b, esp: e.esp });
const E = Math.max(100, N);
let quebras = [];
for (let s = 1; s <= E && quebras.length < 5; s++) {
  const r = mulberry(s);
  // entradas seguradas por alguns quadros, como gente (às vezes A + B juntos, meias-luas sem querer)
  const gera = () => { let cur = {}, resto = 0; return () => { if (resto-- <= 0) { resto = Math.floor(r() * 12);
    cur = { up: r() < 0.08, down: r() < 0.25, left: r() < 0.3, right: r() < 0.3, a: r() < 0.25, b: r() < 0.2, esp: r() < 0.06 }; } return cur; }; };
  const g0 = gera(), g1 = gera();
  const A = R.nova({ rng: () => 0.5 }), B = R.nova({ rng: () => 0.5 });
  for (let q = 0; q < 60 * 60 * 8 && A.fase !== 'fim'; q++) {
    const e0 = g0(), e1 = g1();
    R.passo(A, [e0, e1]); R.passo(B, [espelhar(e1), espelhar(e0)]);
    let erro = null;
    for (const i of [0, 1]) {
      const a = A.lutadores[i], b = B.lutadores[1 - i];
      if (!(a.vida >= 0 && a.vida <= R.VIDA)) erro = `vida ${a.vida}`;
      if (a.x < R.PAREDE[0] - 0.01 || a.x > R.PAREDE[1] + 0.01) erro = `fora das paredes (x=${a.x})`;
      if (a.estado !== b.estado || a.vida !== b.vida || Math.abs(a.x - (R.W - b.x)) > 1e-6 || Math.abs(a.y - b.y) > 1e-6)
        erro = `Time ${i ? 'B' : 'A'} ${a.estado} x=${a.x.toFixed(2)} vida ${a.vida}, no espelho ${b.estado} x=${(R.W - b.x).toFixed(2)} vida ${b.vida}`;
    }
    if (erro) { quebras.push(`luta ${s}, quadro ${q}: ${erro}`); break; }
  }
}
console.log(quebras.length ? `ESPELHO QUEBROU (o lado ou a ordem decide):\n  ${quebras.join('\n  ')}` : `Espelho: ${E} lutas ao acaso, trocar os lados dá a mesma luta espelhada, quadro a quadro`);
if (quebras.length) process.exitCode = 1;
