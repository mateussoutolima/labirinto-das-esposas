#!/usr/bin/env node
// Simulador da Corrida de Kite: dois robôs velejam com as regras reais (src/kite-regras.js).
// Confere o mapa (boias, largada e partidas na água e dentro dos paredões; caminho livre entre as
// boias), mede quanto dura uma volta, quanto o lado de cima ganha do de baixo, quanto o índice 0 (o Time
// A) ganha com os lados alternados, quantas vezes acontecem cortes, águas-vivas e rajadas e quantas
// corridas um corte no fim vira (com e sem as travas da tesourada), e no fim faz corridas com comandos ao acaso para
// conferir que ninguém atravessa o paredão, fica preso nele ou perde a pipa fora da pista.
//
//   node tools/kite.js [corridas] [voltas]
const K = require('../src/kite-regras.js');

const N = Number(process.argv[2]) || 300;
const VOLTAS = Number(process.argv[3]) || 2;
const M = K.MAPA;

// ---- conferência do mapa
let ok = true;
const pts = [M.largada].concat(K.pontosDaVolta());
for (const [i, p] of [M.largada, ...M.boias, ...M.partida].entries()) {
  if (!K.naAgua(p, 40)) { console.log(`✗ ponto ${i} (${p.x}, ${p.y}) fora da água ou da pista`); ok = false; }
}
for (const r of M.pedras) {
  if (!r.ilha && K.pertoDaPista(r).d + r.r > M.pista - 120) { console.log(`✗ a pedra em (${r.x}, ${r.y}) encosta no paredão`); ok = false; }
}
const [d0, d1] = M.partida.map((p) => K.dist(p, M.boias[0]));
if (Math.abs(d0 - d1) > 5) { console.log(`✗ partidas a distâncias diferentes da boia 1 (${d0.toFixed(0)} x ${d1.toFixed(0)})`); ok = false; }
for (let i = 0; i < pts.length - 1; i++) {
  for (const r of M.pedras) {
    const d = K.distSeg(r, pts[i], pts[i + 1]) - r.r;
    if (d < 40) { console.log(`✗ a pedra em (${r.x}, ${r.y}) fecha o caminho do trecho ${i} (folga ${d.toFixed(0)} px)`); ok = false; }
  }
}
let compr = 0;
for (let i = 0; i < pts.length - 1; i++) compr += K.dist(pts[i], pts[i + 1]);
console.log(`${ok ? '✓' : '✗'} mapa: ${M.boias.length} boias, volta em linha reta de ${Math.round(compr)} px ` +
  `(~${(compr / K.FIS.velocidade).toFixed(0)} s sem curvas nem rajadas), pista de ${2 * M.pista} px ` +
  `entre paredões (${M.paredes.length} pedras)\n`);

// ---- robô: mira a próxima boia (ou a pipa), desvia das pedras, usa a arrancada e corta quando dá
function robo(c, i, rng) {
  const k = c.kites[i];
  let alvo;
  if (k.estado === 'amarrando') return { a: rng() < 0.25 }; // ~4 toques por segundo
  if (k.estado === 'nadando') alvo = K.pipaNaAgua(k);
  else alvo = K.pontosDaVolta()[k.ponto];
  let want = Math.atan2(alvo.y - k.y, alvo.x - k.x);
  for (const r of M.pedras) {
    const dx = r.x - k.x, dy = r.y - k.y;
    const frente = dx * Math.cos(k.ang) + dy * Math.sin(k.ang);
    const lado = -dx * Math.sin(k.ang) + dy * Math.cos(k.ang);
    if (frente > 0 && frente < r.r + 380 && Math.abs(lado) < r.r + 70 && Math.hypot(dx, dy) < K.dist(k, alvo)) {
      want = k.ang + (lado > 0 ? -1 : 1) * 1.2;
    }
  }
  let d = want - k.ang;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  const outro = c.kites[1 - i];
  return {
    esq: d < -0.05, dir: d > 0.05,
    freio: Math.abs(d) > 1.6,
    a: k.estado === 'velejando' && rng() < 0.05,
    b: k.estado === 'velejando' && outro.estado === 'velejando' && K.dist(k, outro) < K.FIS.corte.alcance && rng() < 0.1,
  };
}

const rng = Math.random;
const dt = 1 / 30;
// Wilson 95%: a faixa onde a porcentagem real deve estar
const faixa = (v, n) => {
  const p = v / n, z = 1.96, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d;
  const m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
  return `${(100 * p).toFixed(0)}% [${(100 * (c - m)).toFixed(0)}; ${(100 * (c + m)).toFixed(0)}]`;
};
// Metade das corridas com os lados trocados: assim o "índice 0" (o Time A, processado primeiro no
// código) se separa do lado de largada. Uma vantagem do índice 0 é empate de quadro decidido pela ordem
// do laço (já aconteceu com a tesourada e a chegada).
function correr(n, voltas) {
  const r = { n: 0, cima: 0, idx0: 0, travou: 0, tempos: [], voltas1: [], dif: [], viradas: 0, empates: 0,
    cont: { cortou: 0, aguaViva: 0, aguaVivaVem: 0, rajada: 0, bateu: 0, parede: 0 } };
  for (let s = 0; s < n; s++) {
    const c = K.novaCorrida({ voltas });
    const trocar = s % 2 === 1;
    if (trocar) { const [a, b] = c.kites; [a.x, b.x] = [b.x, a.x]; [a.y, b.y] = [b.y, a.y]; [a.ang, b.ang] = [b.ang, a.ang]; }
    const volta1 = [null, null];
    let ultimoCorte = null; // { t, alvo, naFrente }
    while (c.kites.some((k) => k.chegou == null) && c.t < 900) {
      const prog = c.kites.map((k) => K.progresso(k));
      const ev = K.passo(c, dt, [robo(c, 0, rng), robo(c, 1, rng)]);
      for (const e of ev) {
        if (r.cont[e.t] != null) r.cont[e.t]++;
        if (e.t === 'bateu' && e.parede) r.cont.parede++;
        if (e.t === 'volta' && e.volta === 1) volta1[e.k] = c.t;
        if (e.t === 'cortou') ultimoCorte = { t: c.t, alvo: e.alvo, naFrente: prog[e.alvo] > prog[e.k] };
      }
    }
    if (c.vencedor == null) { r.travou++; continue; }
    r.n++;
    if (c.vencedor < 0) { r.empates++; continue; }
    if (c.vencedor === 0) r.idx0++;
    if ((c.vencedor === 0) !== trocar) r.cima++;
    // virada no fim: a líder levou um corte nos últimos 20 s antes da chegada da vencedora e perdeu
    const ch = c.kites[c.vencedor].chegou;
    if (ultimoCorte && ultimoCorte.naFrente && ultimoCorte.alvo !== c.vencedor && ch - ultimoCorte.t < 20) r.viradas++;
    r.tempos.push(Math.max(...c.kites.map((k) => k.chegou)));
    r.dif.push(Math.abs(c.kites[0].chegou - c.kites[1].chegou));
    r.voltas1.push(...volta1.filter((x) => x != null));
  }
  return r;
}
const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] || 0;
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const R = correr(N, VOLTAS), cont = R.cont;
console.log(`${N} corridas de ${VOLTAS} volta(s), dois robôs (metade com os lados trocados)`);
console.log(`  primeira volta: ${fmt(med(R.voltas1))} (mediana)`);
console.log(`  corrida inteira: ${fmt(med(R.tempos))} (mediana, até a segunda chegar)`);
console.log(`  diferença entre as duas na chegada: ${med(R.dif).toFixed(1)} s (mediana)`);
const nv = R.n - R.empates;
console.log(`  vitórias: lado de cima ${faixa(R.cima, nv)}; índice 0 (Time A) ${faixa(R.idx0, nv)}` +
  (R.empates ? `; ${R.empates} empate(s)` : '') + '   (meta: 50% dentro da faixa)');
console.log(`  por corrida: ${(cont.cortou / N).toFixed(1)} cortes, ${(cont.aguaViva / N).toFixed(1)} águas-vivas ` +
  `(${(cont.aguaVivaVem / N).toFixed(1)} vezes uma veio atrás), ${(cont.rajada / N).toFixed(1)} rajadas, ` +
  `${(cont.bateu / N).toFixed(1)} batidas (${(cont.parede / N).toFixed(1)} no paredão)`);
console.log(`  viradas no fim (a líder cortada nos últimos 20 s e perdeu): ${(100 * R.viradas / nv).toFixed(1)}% das corridas`);
if (R.travou) console.log(`✗ ${R.travou} corrida(s) não terminaram em 15 min`);

// ---- a mesma conta com a tesourada sem as travas (qualquer uma corta, na largada e na reta final), para comparar
{
  const C = K.FIS.corte, antes = { soAtras: C.soAtras, retaFinal: C.retaFinal, largada: C.largada };
  C.soAtras = false; C.retaFinal = false; C.largada = false;
  const S = correr(N, VOLTAS), ns = S.n - S.empates;
  Object.assign(C, antes);
  console.log(`  sem as travas da tesourada: índice 0 ${faixa(S.idx0, ns)}, ${(S.cont.cortou / N).toFixed(1)} cortes por corrida, ` +
    `viradas no fim ${(100 * S.viradas / ns).toFixed(1)}%`);
}

// ---- comandos ao acaso: ninguém sai da pista, ninguém fica preso, a pipa sempre cai na pista
let fora = 0, pipaFora = 0, preso = 0;
const NF = Math.max(20, Math.round(N / 5));
for (let n = 0; n < NF; n++) {
  const c = K.novaCorrida({ voltas: 1 });
  let cmd = [{}, {}];
  const parada = [0, 0];
  for (let q = 0; q < 30 * 120; q++) {
    if (q % 20 === 0) {
      cmd = [0, 1].map((i) => (rng() < 0.5 ? robo(c, i, rng) : {
        esq: rng() < 0.4, dir: rng() < 0.4, freio: rng() < 0.15, a: rng() < 0.3, b: rng() < 0.5,
      }));
    }
    // amarra logo, para testar muitas pipas voando; quadros de duração variada
    K.passo(c, rng() < 0.5 ? 1 / 30 : 1 / 20, cmd.map((x, i) => (c.kites[i].estado === 'amarrando' ? { a: true } : x)));
    for (const [i, k] of c.kites.entries()) {
      if (K.pertoDaPista(k).d > M.pista + 1) fora++;
      if (k.pipa && k.pipa.t >= K.FIS.corte.dura && !K.naAgua(K.pipaNaAgua(k), 40)) pipaFora++;
      parada[i] = k.estado === 'velejando' && k.chegou == null && k.vel < 30 && !cmd[i].freio ? parada[i] + 1 : 0;
      if (parada[i] === 30 * 8) preso++;
    }
    for (const j of c.aguasVivas) if (!K.naPista(j, 40)) fora++;
  }
}
console.log(`\n${NF} corridas com comandos ao acaso: ` + (fora || pipaFora || preso
  ? `✗ ${fora} quadros fora da pista, ${pipaFora} quadros de pipa fora, ${preso} vezes presa`
  : '✓ ninguém saiu da pista nem ficou preso, toda pipa caiu na pista'));
