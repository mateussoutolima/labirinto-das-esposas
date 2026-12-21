#!/usr/bin/env node
// Simulador do Duelo dos Maridos: joga milhares de lutas com as regras reais (src/duelo-regras.js)
// e mostra quanto cada marido vence de cada outro e cada trio de cada outro. A meta é todo confronto entre 45% e 55%.
// No fim, à parte, quanto vence quem começa (sorteado na luta) em 1x1, 2x2 e 3x3: meta 48% a 52%.
//
//   node tools/duelo.js            1 contra 1 e trios contra trios, 4000 lutas por confronto
//   node tools/duelo.js 20000      mais lutas (mais preciso, mais lento)
const R = require('../src/duelo-regras.js');

const N = Number(process.argv[2]) || 4000;
const NOMES = Object.keys(R.GOLPES);

// Jogadora "razoável": cura quando está fraco, não repete escudo, ataca no resto.
function escolher(d, lado, rng) {
  const f = R.ativo(d, lado);
  const g = f.golpes;
  const ok = (i) => i >= 0 && R.podeUsar(f, i, d);
  if (d.abertura) return g.findIndex((x) => x.tipo === 'certeiro'); // a primeira vez só tem o certeiro
  const cura = g.findIndex((x) => x.cura);
  const escudo = g.findIndex((x) => x.escudo);
  if (ok(cura) && f.hp <= 45 && rng() < 0.6) return cura;
  const rival = R.ativo(d, 1 - lado);
  if (ok(escudo) && !f.ultEscudo && (rival.carga || rng() < 0.2)) return escudo; // escudo contra o golpe carregado
  const ataques = g.map((x, i) => i).filter((i) => !g[i].cura && !g[i].escudo);
  return ataques[Math.floor(rng() * ataques.length)];
}

function lutar(times, rng, primeiro) {
  if (primeiro == null) primeiro = rng() < 0.5 ? 0 : 1;
  const d = R.novoDuelo(times, (i) => NOMES[i], primeiro);
  let turnos = 0;
  while (d.vencedor == null && turnos < 300) {
    const lado = d.vez;
    const ini = R.inicioDaVez(d, lado, rng);
    if (!ini.perdeu && d.vencedor == null) R.usarGolpe(d, lado, escolher(d, lado, rng), rng);
    // marido derrubado: entra o próximo de pé
    for (const l of [0, 1]) {
      if (d.vencedor == null && R.ativo(d, l).hp <= 0) {
        const j = d.times[l].lutadores.findIndex((f) => f.hp > 0);
        if (j >= 0) R.entrar(d, l, j);
      }
    }
    turnos++;
  }
  return { vencedor: d.vencedor, turnos, primeiro };
}

const rng = Math.random;
const pct = (x) => (x * 100).toFixed(0).padStart(3) + '%';

// ---- 1 contra 1
console.log(`1 contra 1 (${N} lutas cada; linha vence coluna)\n`);
console.log('          ' + NOMES.map((n) => n.slice(0, 7).padStart(8)).join(''));
let pior = 0, turnosTot = 0, lutas = 0;
for (let a = 0; a < NOMES.length; a++) {
  let linha = NOMES[a].padEnd(10);
  for (let b = 0; b < NOMES.length; b++) {
    if (a === b) { linha += '       -'; continue; }
    let v = 0;
    for (let k = 0; k < N; k++) { const r = lutar([[a], [b]], rng); if (r.vencedor === 0) v++; turnosTot += r.turnos; lutas++; }
    pior = Math.max(pior, Math.abs(v / N - 0.5));
    linha += '    ' + pct(v / N);
  }
  console.log(linha);
}
console.log(`\nMaior desvio de 50%: ${(pior * 100).toFixed(1)} pontos. Vezes por luta (média): ${(turnosTot / lutas).toFixed(1)}`);

// ---- trios: todos os pares de trios sem marido repetido (com 6 maridos, as 10 divisões em 3 x 3;
// com mais, quem sobra fica de fora)
if (NOMES.length >= 6) {
  const idx = NOMES.map((_, i) => i);
  const trios = [];
  const comb = (from, acc) => {
    if (acc.length === 3) { trios.push(acc.slice()); return; }
    for (let i = from; i < idx.length; i++) { acc.push(idx[i]); comb(i + 1, acc); acc.pop(); }
  };
  comb(0, []);
  const divs = [];
  for (const A of trios) for (const B of trios) {
    if (A[0] < B[0] && !A.some((i) => B.includes(i))) divs.push([A, B]); // cada par aparece uma vez
  }
  console.log(`\nTrios (${divs.length} confrontos, ${N} lutas cada, ordem de entrada sorteada a cada luta)\n`);
  let piorT = 0, turnosT = 0, lutasT = 0;
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  for (const [A, B] of divs) {
    let v = 0;
    for (let k = 0; k < N; k++) { const r = lutar([shuffle(A), shuffle(B)], rng); if (r.vencedor === 0) v++; turnosT += r.turnos; lutasT++; }
    piorT = Math.max(piorT, Math.abs(v / N - 0.5));
    console.log(`  ${A.map((i) => NOMES[i]).join(', ').padEnd(26)} x ${B.map((i) => NOMES[i]).join(', ').padEnd(26)} ${pct(v / N)}`);
  }
  console.log(`\nMaior desvio de 50%: ${(piorT * 100).toFixed(1)} pontos. Vezes por luta (média): ${(turnosT / lutasT).toFixed(1)}`);
}

// ---- quem começa: os confrontos acima sorteiam quem começa, e por isso escondem essa vantagem.
// Aqui o Time A começa sempre, com maridos sorteados (o que se vê na festa).
{
  const M = Math.max(N * 10, 40000);
  const margem = 1.96 * Math.sqrt(0.25 / M) * 100;
  const linhas = [];
  let fora = false;
  for (const tam of [1, 2, 3]) {
    if (NOMES.length < 2 * tam) continue;
    let v = 0;
    for (let k = 0; k < M; k++) {
      const pool = NOMES.map((_, i) => i);
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      if (lutar([pool.slice(0, tam), pool.slice(tam, 2 * tam)], rng, 0).vencedor === 0) v++;
    }
    const p = (100 * v) / M;
    if (Math.abs(p - 50) - margem > 2) fora = true; // fora mesmo descontando o ruído
    linhas.push(`${tam}x${tam} ${p.toFixed(1)}%`);
  }
  console.log(`\nQuem começa vence: ${linhas.join('   ')}  (±${margem.toFixed(1)}, ${M} lutas cada; meta 48% a 52%)${fora ? '  << FORA DA META' : ''}`);
}
