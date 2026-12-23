#!/usr/bin/env node
// Simulador do Ringue dos Maridos: robôs lutam com as regras reais (src/luta-regras.js).
// Mostra a tabela de quadros dos golpes, a duração dos rounds e das partidas, a vantagem de lado,
// e procura combos grandes demais (um robô que aperta botões ao acaso contra um boneco parado).
//
//   node tools/luta.js [lutas]
//   node tools/luta.js --repetir [lutas]   quem só repete um golpe (ou só aperta A andando) não pode vencer sempre
//   node tools/luta.js --golpes [lutas]    só os golpes próprios: os comandos e o equilíbrio de cada confronto
const R = require('../src/luta-regras.js');

// para experimentar números sem mexer nas regras: AJUSTE='{"mortal":{"dano":90}}' node tools/luta.js --golpes
if (process.env.AJUSTE) for (const [g, v] of Object.entries(JSON.parse(process.env.AJUSTE))) Object.assign(R.GOLPES[g], v);
const SO_GOLPES = process.argv.includes('--golpes');
const N = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a))) || 300;
const fmt = (s) => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ---------------------------------------------------------------- tabela de quadros
if (!process.argv.some((a) => a.startsWith('--parte=') || a.startsWith('--so='))) {
console.log('Golpes (quadros a 60 por segundo; vantagem = quadros livres antes do rival)\n');
console.log('golpe       preparo ativo recup  dano  no acerto  na defesa  nível');
for (const [nome, g] of Object.entries(R.GOLPES)) {
  if (g.ar) { console.log(`${nome.padEnd(11)} ${String(g.ini).padStart(5)} ${String(g.ativo).padStart(5)}     -  ${String(g.dano).padStart(4)}   (no ar: vantagem depende da altura)   ${g.nivel}`); continue; }
  // depois do último acerto: 'para' vai direto para a recuperação; os de vários acertos, a partir do último
  const resto = (g.para ? 0 : g.ativo - 1 - (g.golpes ? (g.golpes - 1) * g.intervalo : 0)) + g.rec;
  const vh = g.derruba ? 'derruba' : g.atord != null ? (g.atord - resto >= 0 ? '+' : '') + (g.atord - resto) : '-';
  const vb = g.bloq != null ? (g.bloq - resto >= 0 ? '+' : '') + (g.bloq - resto) : '-';
  const dano = g.golpes ? `${g.golpes}x${g.dano}` : String(g.dano);
  console.log(`${nome.padEnd(11)} ${String(g.ini).padStart(5)} ${String(g.ativo).padStart(5)} ${String(g.rec).padStart(5)}  ${dano.padStart(4)}  ${vh.padStart(9)}  ${vb.padStart(9)}  ${g.nivel || 'agarra'}`);
}
}

let semente = 12345;
const rng = () => { semente ^= semente << 13; semente >>>= 0; semente ^= semente >> 17; semente ^= semente << 5; semente >>>= 0; return semente / 4294967296; };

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

  // o golpe próprio, quando a distância pede (os de carga: segura defendendo e solta)
  function assinar(f, o, dx) {
    const seq = (...ds) => ds.flatMap((d) => [ent(d), ent(d)]);
    switch (f.assina) {
      case 'surfe': return dx > 190 && dx < 520 ? [...segura('bt', 52), ent('f'), ent('f', { b: true }), ent('f', { b: true }), ...espera(24)] : null;
      // carrega defendendo e solta se o rival não estiver na defesa; quem joga pior solta de qualquer jeito
      case 'mortal': { const solta = quer(1 - hab), vai = (est) => { const x = est.lutadores[1 - t]; return solta || !(x.estado === 'defendendo' || x.dir === 4 || x.dir === 1) ? ent('c', { b: true }) : ent('bt'); };
        return dx < 250 ? [...segura('bt', 38), vai, vai, ...espera(24)] : null; }
      case 'espuma': return dx > 100 && dx < 270 ? [...seq('t', 'bt', 'b', 'bf', 'f'), ent('f', { a: true }), ent('f', { a: true }), ...espera(24)] : null;
      case 'martelo': return dx < 170 ? [0, 1, 2, 3, 4, 5].flatMap(() => [ent('', { a: true }), ent('', { a: true }), ent(''), ent(''), ent('')]).concat(espera(24)) : null;
      case 'cortada': return dx > 130 && dx < 430 ? [...seq('b', 'bf', 'f'), ent('f', { b: true }), ent('f', { b: true }), ...espera(20)] : null;
      case 'ciclo': return dx < 210 ? [...segura('f', Math.max(0, Math.ceil((dx - 120) / 3.4))), ...seq('f', 'bf', 'b', 'bt', 't'), ent('t', { a: true }), ent('t', { a: true }), ...espera(24)] : null;
      case 'sumico': return dx > 130 && dx < 560 ? [...seq('f', 'b', 'bf'), ent('bf', { b: true }), ent('bf', { b: true }), ...espera(30)] : null;
      case 'voadora': return dx > 150 && dx < 320 ? [...seq('b', 'bf', 'f'), ent('f', { b: true }), ent('f', { b: true }), ...espera(20)] : null;
    }
    return null;
  }

  function planejar(est, f, o) {
    const dx = Math.abs(o.x - f.x);
    const projVindo = est.proj.find((p) => p.dono !== t && Math.sign(p.vx) === Math.sign(f.x - p.x) && Math.abs(p.x - f.x) < 300);
    if (f.super >= R.SUPER && dx < 260 && quer(0.4)) return superC();
    if (o.noAr && o.estado !== 'caindo' && dx < 240 && quer(hab * 0.7)) return subida();
    // bola por cima: de perto ela passa, então avança e bate; de longe, defende em pé
    if (projVindo && projVindo.g && quer(hab)) return dx < 260 && projVindo.y < R.CHAO - 236 ? [...segura('f', Math.max(4, Math.ceil((dx - 110) / 3.4))), ...botao('b'), ...espera(4), ...meiaLua('a')] : segura('t', 16);
    if (projVindo) {
      const dp = Math.abs(projVindo.x - f.x);
      // pula o projétil para frente e cai chutando, se der para chegar; senão defende
      if (dx < 460 && dp < 200 && dp > 60 && quer(0.4 + hab * 0.5)) return [ent('cf'), ...espera(22), ...botao('b'), ...espera(14), ...botao('a'), ...espera(4), ...meiaLua('a')];
      if (dp >= 200) return segura('f', 8); // ainda longe: avança mais um pouco
      return segura('t', 22);
    }
    if (o.estado === 'golpe' && o.golpe && dx < 220 && quer(hab)) return segura(o.golpe.nivel === 'baixo' ? 'bt' : 't', 18);
    if (['atordoado'].includes(o.estado) && dx < 160) return [...botao('a'), ...espera(4), ...meiaLua('a')];
    if (f.assina && quer(0.28)) { const p = assinar(f, o, dx); if (p) return p; }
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
      const nivel = amea.nivel || (amea.golpe && R.GOLPES[amea.golpe].nivel); // a cortada, como todo projétil, também tem altura
      if (quer(hab)) fila = segura(nivel === 'baixo' ? 'bt' : nivel === 'alto' ? 't' : quer(0.5) ? 'bt' : 't', 22);
    }
    if (!fila.length) {
      if (reacao > 0) { reacao--; return {}; }
      fila = planejar(est, f, o);
      reacao = Math.floor(rng() * 6);
    }
    const p = fila.shift();
    return converter(f, typeof p === 'function' ? p(est) : p);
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

// os golpes próprios; nas lutas gerais, cada lado recebe um ao acaso, como na festa
const IDS = [...new Set(Object.values(R.ASSINATURAS).map((x) => x.golpe)), 'voadora'];
const sorteia = () => IDS[Math.floor(rng() * IDS.length)];

// ---------------------------------------------------------------- lutas
function lutar(rng, habs, assinaturas) {
  const est = R.nova({ rng, assinaturas });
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


// ---------------------------------------------------------------- golpes próprios
// 1) os comandos, com dedos de gente: cada direção dura de 2 a 9 quadros, o botão vem até 3 quadros antes da última seta ou 5 depois;
// 2) cada confronto de golpes próprios entre robôs iguais de três habilidades (metas: a média de cada um entre 45% e 55%, nenhum confronto pior que 65 x 35)
const PARTE = (process.argv.find((a) => a.startsWith('--parte=')) || '').slice(8);
const HABS = [0.35, 0.6, 0.85]; // de quem quase não joga a quem joga bem
function confrontos(M, parte) { // parte 'k/n': só esses confrontos, cada um com a sua semente
  const ids = IDS, [k0, n] = (parte || '0/1').split('/').map(Number), saida = [];
  let c = 0;
  ids.forEach((a, i) => ids.forEach((b, j) => {
    if (j <= i) return;
    HABS.forEach((hab, h) => {
    if (c++ % n !== k0) return;
    semente = 1000 + i * 131 + j * 17 + h * 7919;
    let v = 0, val = 0; const usos = {};
    for (let k = 0; k < M; k++) { const l = k % 2, par = l ? [b, a] : [a, b]; const r = lutar(rng, [hab, hab], par); if (r.venc != null) { val++; if (r.venc === l) v++; } for (const g in r.usos) usos[g] = (usos[g] || 0) + r.usos[g]; }
    saida.push({ i, j, h, v: 100 * v / val, usos });
    });
  }));
  return saida;
}
async function golpesProprios(M) {
  let falhas = 0;
  const FR = { 1: 'bt', 2: 'b', 3: 'bf', 4: 't', 5: '', 6: 'f', 7: 'ct', 8: 'c', 9: 'cf' };
  const entrada = (d, lado, extra) => { const r = FR[d], fr = lado > 0 ? 'right' : 'left', tr = lado > 0 ? 'left' : 'right'; return Object.assign({ [fr]: r.includes('f'), [tr]: r.includes('t'), down: r.includes('b'), up: r.includes('c') }, extra); };
  // que especial sai com estas direções (lista de [direção, quadros]) e este botão?
  const sai = (assina, dirs, botao, atraso, t, vezes) => {
    const ass = [null, null]; ass[t] = assina;
    const est = R.nova({ rng: () => 0.5, assinaturas: ass });
    while (est.fase !== 'luta') R.passo(est, [{}, {}]);
    const lado = t ? -1 : 1, fila = dirs.flatMap(([d, n]) => Array.from({ length: n }, () => entrada(d, lado)));
    const ult = dirs.length ? dirs[dirs.length - 1][0] : 5;
    for (let i = 0; i < atraso; i++) fila.push(entrada(ult, lado));
    if (atraso < 0 && dirs.length > 1) { // o botão veio antes da última seta
      const n = dirs[dirs.length - 1][1]; fila.length -= n;
      const cedo = Math.min(-atraso, fila.length), ini = fila.length - cedo;
      for (let i = 0; i < 8; i++) { if (i < cedo) fila[ini + i][botao] = true; else fila.push(entrada(ult, lado, i < 5 ? { [botao]: true } : {})); }
      fila.push(...Array.from({ length: 10 }, () => entrada(ult, lado))); vezes = 0;
    }
    if (atraso >= 0) for (let v = 0; v < (vezes || 1); v++) fila.push(...Array.from({ length: 3 }, () => entrada(ult, lado, { [botao]: true })), ...Array.from({ length: vezes ? 4 : 12 }, () => entrada(ult, lado)));
    for (const e of fila) { const par = [{}, {}]; par[t] = e; for (const x of R.passo(est, par)) if (x.tipo === 'especial' && x.t === t) return x.golpe; }
    return null;
  };
  const q = (a, b) => a + Math.floor(rng() * (b - a + 1)), p = (d) => [d, q(2, 9)];
  const CASOS = [ // assinatura, golpe esperado, direções, botão, apertos
    ['surfe', 'surfe', () => [[4, q(54, 90)], ...(rng() < 0.5 ? [[5, q(1, 5)]] : []), p(6)], 'b'],
    ['surfe', 'surfe', () => [[1, q(54, 90)], p(6)], 'b'],
    ['espuma', 'espuma', () => [p(4), p(1), p(2), p(3), p(6)], 'a'],
    ['espuma', 'espuma', () => [p(4), p(2), p(6)], 'a'],
    ['espuma', 'projetil', () => [[4, q(40, 90)], p(2), p(3), p(6)], 'a'], // defendia e soltou a meia-lua
    ['martelo', 'martelo', () => [], 'a', 8],
    ['martelo', null, () => [], 'a', 5],
    ['martelo', 'projetil', () => [p(2), p(3), p(6)], 'a'],
    ['mortal', 'mortal', () => [[2, q(40, 90)], [8, q(1, 5)]], 'b'],
    ['mortal', 'mortal', () => [[1, q(40, 90)], [7, q(1, 5)]], 'b'],
    ['cortada', 'cortada', () => [p(2), p(3), p(6)], 'b'],
    ['cortada', 'cortada', () => [p(2), p(6)], 'b'],
    ['ciclo', 'ciclo', () => [p(6), p(3), p(2), p(1), p(4)], 'a'],
    ['ciclo', 'ciclo', () => [p(6), p(2), p(4)], 'a'],
    ['sumico', 'sumico', () => [p(6), p(2), p(3)], 'b'],
    ['voadora', 'voadora', () => [p(2), p(3), p(6)], 'b'],
    // só andando (a última seta segurada há muito tempo) e chutando: tem de sair o chute
    ['surfe', null, () => [[4, 60], [6, q(40, 400)]], 'b'],
    ['cortada', null, () => [p(2), p(3), [6, q(40, 400)]], 'b'],
    ['voadora', null, () => [p(2), p(3), [6, q(40, 400)]], 'b'],
    ['sumico', null, () => [p(6), p(2), [3, q(40, 400)]], 'b'],
    ...['surfe', 'martelo'].flatMap((a) => [[a, null, () => [p(2), [5, 4], [6, q(40, 300)]], 'a'], [a, null, () => [[1, q(20, 40)], [6, q(40, 300)]], 'a'],
      [a, null, () => [p(2), p(1), [4, q(40, 300)]], 'b'], [a, null, () => [p(6), p(2), [3, q(40, 300)]], 'a']]),
    // os comuns continuam saindo para todos
    ...['surfe', 'espuma', 'martelo', 'mortal', 'cortada', 'ciclo', 'sumico', 'voadora'].flatMap((a) => [
      [a, 'projetil', () => [p(2), p(3), p(6)], 'a'], [a, 'subida', () => [p(6), p(2), p(3)], 'a'], [a, 'investida', () => [p(2), p(1), p(4)], 'b'],
      [a, null, () => [[6, q(10, 40)]], 'b'], [a, null, () => [[4, q(5, 30)]], 'a'], [a, null, () => [[5, 20]], 'b']]),
  ];
  console.log('\nComandos com dedos de gente (quantas vezes sai o golpe certo, nos dois lados)');
  let k0 = 0;
  // o rival passa por cima enquanto o lutador segura a defesa: a mesma seta vira 'para a frente' e B é só um chute
  for (const t of [0, 1]) {
    const ass = [null, null]; ass[t] = 'surfe';
    const est = R.nova({ rng: () => 0.5, assinaturas: ass }), atras = entrada(4, t ? -1 : 1), saiu = [];
    const roda = (n, e) => { for (let i = 0; i < n; i++) { const par = [{}, {}]; par[t] = e; for (const x of R.passo(est, par)) if (x.tipo === 'especial') saiu.push(x.golpe); } };
    while (est.fase !== 'luta') R.passo(est, [{}, {}]);
    const lado = est.lutadores[t].lado;
    roda(60, atras); est.lutadores[1 - t].x = est.lutadores[t].x - lado * 120; roda(4, atras);
    const virou = est.lutadores[t].lado !== lado; roda(3, { ...atras, b: true }); roda(6, atras);
    const bom = virou && !saiu.length;
    if (!bom) falhas++;
    console.log(`  ${bom ? 'ok   ' : 'FALHA'} surfe: nenhum especial quando o rival troca de lado (Time ${t ? 'B' : 'A'})`);
  }
  // quem solta um golpe em pé tem corpo em pé, mesmo que o comando termine agachado
  for (const [a, dirs, botao] of [['sumico', [[6, 4], [2, 4], [3, 4]], 'b'], ['martelo', [[2, 10]], 'a']]) {
    const est = R.nova({ rng: () => 0.5, assinaturas: [a, null] }); let baixo = 0, viu = 0;
    while (est.fase !== 'luta') R.passo(est, [{}, {}]);
    const fila = dirs.flatMap(([d, n]) => Array.from({ length: n }, () => entrada(d, 1))), ult = dirs[dirs.length - 1][0];
    for (let v = 0; v < 6; v++) fila.push(...Array.from({ length: 3 }, () => entrada(ult, 1, { [botao]: true })), ...Array.from({ length: 5 }, () => entrada(ult, 1)));
    for (const e of fila) { R.passo(est, [e, {}]); const f = est.lutadores[0]; if (f.golpe && f.golpe.nome === a) { viu++; if (f.agachado) baixo++; } }
    if (!viu && a === 'martelo') continue; // agachado, A é soco baixo: o martelo pode não sair assim
    if (!viu || baixo) falhas++;
    console.log(`  ${viu && !baixo ? 'ok   ' : 'FALHA'} ${a}: corpo em pé durante o golpe`);
  }
  // o mortal com o B atrasado (até o meio da subida) acerta quem está em pé na frente e não sai da tela
  for (const atraso of [0, 6, 12]) {
    const est = R.nova({ rng: () => 0.5, assinaturas: ['mortal', null] }); let acertou = false, alto = 0;
    while (est.fase !== 'luta') R.passo(est, [{}, {}]);
    est.lutadores[1].x = est.lutadores[0].x + 110;
    const fila = [...Array(45).fill(entrada(2, 1)), ...Array(3 + atraso).fill(entrada(8, 1)), ...Array(3).fill(entrada(8, 1, { b: true })), ...Array(40).fill(entrada(5, 1))];
    for (const e of fila) { for (const x of R.passo(est, [e, {}])) if (x.tipo === 'acerto' && x.golpe === 'mortal') acertou = true; alto = Math.max(alto, R.CHAO - est.lutadores[0].y); }
    const bom = acertou && alto < 200;
    if (!bom) falhas++;
    console.log(`  ${bom ? 'ok   ' : 'FALHA'} mortal com B ${3 + atraso} quadros depois do ↑: ${acertou ? 'acerta' : 'não acerta'}, sobe ${alto.toFixed(0)}`);
  }
  for (const [a, quer, dirs, botao, vezes] of CASOS) {
    let ok = 0; const outros = {};
    for (let k = 0; k < 200; k++) { const r = sai(a, dirs(), botao, vezes ? 0 : quer ? q(-3, 5) : q(0, 5), k % 2, vezes); if (r === quer) ok++; else outros[r] = (outros[r] || 0) + 1; }
    const bom = ok >= 190;
    if (!bom) falhas++;
    if (!bom || quer === a || (quer === null && k0++ < 13)) console.log(`  ${bom ? 'ok   ' : 'FALHA'} ${a}: ${quer || 'nenhum especial'} em ${(ok / 2).toFixed(0)}%${bom ? '' : ' ' + JSON.stringify(outros)}`);
  }
  const ids = IDS, quem = Object.keys(R.ASSINATURAS).concat('(marido novo)');
  console.log(`\nGolpes próprios, ${M} lutas por confronto e habilidade (${HABS.join(', ')}): % de vitórias de quem está na linha`);
  console.log(' '.repeat(10) + ids.map((x) => x.padStart(9)).join('') + '    média');
  const V = HABS.map(() => ids.map(() => ids.map(() => 50))), usos = {};
  // cada confronto é independente: vários processos ao mesmo tempo (metade dos núcleos)
  const n = Math.max(1, Math.floor(require('os').cpus().length / 2));
  const partes = await Promise.all(Array.from({ length: n }, (_, k) => new Promise((ok, erro) => require('child_process').execFile(process.execPath, [__filename, '--golpes', String(M), `--parte=${k}/${n}`], (er, out) => (er ? erro(er) : ok(JSON.parse(out)))))));
  for (const c of partes.flat()) { V[c.h][c.i][c.j] = c.v; V[c.h][c.j][c.i] = 100 - c.v; for (const g in c.usos) usos[g] = (usos[g] || 0) + c.usos[g]; }
  const G = ids.map((_, i) => ids.map((__, j) => V.reduce((s, v) => s + v[i][j], 0) / V.length)); // média das habilidades
  const media = (l, i) => l.reduce((s, x, j) => s + (i === j ? 0 : x), 0) / (ids.length - 1);
  ids.forEach((a, i) => console.log(a.padEnd(10) + G[i].map((x, j) => (i === j ? '-' : x.toFixed(0)).padStart(9)).join('') + media(G[i], i).toFixed(1).padStart(9) + '  (' + V.map((v) => media(v[i], i).toFixed(0)).join(' / ') + ')  ' + quem[i]));
  const tot = Object.values(usos).reduce((s, x) => s + x, 0);
  console.log('Acertos: ' + Object.entries(usos).sort((x, y) => y[1] - x[1]).map(([g, n]) => `${g} ${(100 * n / tot).toFixed(1)}%`).join(', '));
  // robôs fracos e médios são quem joga na festa; entre os muito bons a folga é maior
  const longe = (x) => Math.abs(x - 50), ruido = 50 / Math.sqrt(M), META = [10, 10, 15];
  const pm = Math.max(...G.map((l, i) => longe(media(l, i)))), pc = Math.max(...G.flat().map(longe));
  const ph = V.map((v) => Math.max(...v.map((l, i) => longe(media(l, i)))));
  console.log(`Longe de 50%: pior média ${pm.toFixed(1)} (meta 5), pior média em cada habilidade ${ph.map((x) => x.toFixed(1)).join(' / ')} (metas ${META.join(' / ')}), pior confronto ${pc.toFixed(1)} (meta 15); ruído de ±${(ruido / Math.sqrt(3)).toFixed(1)} por confronto`);
  if (pm > 5 + ruido / 6 || ph.some((x, h) => x > META[h] + ruido / 3) || pc > 15 + ruido / Math.sqrt(3)) { console.log('FALHA: golpes desequilibrados'); falhas++; }
  return falhas;
}
// ---------------------------------------------------------------- repetir uma coisa só
// quem descobre um golpe e só faz ele, contra o robô: ninguém pode ganhar quase sempre assim
function repetir(t, tipo, assina) {
  let fila = [], q = 0;
  const FR = { 1: 'bt', 2: 'b', 3: 'bf', 4: 't', 5: '', 6: 'f', 8: 'c' };
  const SEQ = { surfe: [[4, 52], [6, 2]], mortal: [[1, 38], [8, 1]], espuma: [[4, 3], [2, 3], [6, 2]], cortada: [[2, 3], [3, 3], [6, 2]], voadora: [[2, 3], [3, 3], [6, 2]], ciclo: [[6, 8], [2, 3], [4, 2]], sumico: [[6, 3], [2, 3], [3, 2]] };
  return (est) => {
    q++;
    const f = est.lutadores[t], conv = (d, x) => { const r = FR[d], fr = f.lado > 0 ? 'right' : 'left', tr = f.lado > 0 ? 'left' : 'right'; return Object.assign({ [fr]: r.includes('f'), [tr]: r.includes('t'), down: r.includes('b'), up: r.includes('c') }, x); };
    if (tipo === 'A andando' || assina === 'martelo') return conv(6, { a: q % 9 < 3 });
    if (!fila.length) {
      if (f.estado !== 'livre') return {};
      const s = SEQ[assina], u = s[s.length - 1][0], b = ['espuma', 'ciclo'].includes(assina) ? 'a' : 'b';
      fila = s.flatMap(([d, n]) => Array.from({ length: n }, () => [d, {}])).concat([[u, { [b]: true }], [u, { [b]: true }], [5, {}], [5, {}]]);
    }
    return conv(...fila.shift());
  };
}
const SO = (process.argv.find((a) => a.startsWith('--so=')) || '').slice(5);
let LISTA = SO ? [SO] : IDS;
function repeticoes(M) {
  let falhas = 0;
  if (!SO) console.log(`\nRepetir uma coisa só contra o robô (${M} partidas por caso; robôs ${HABS.join(' / ')}): % de vitórias`);
  for (const id of LISTA) {
    const l = ['A andando', 'só o golpe'].map((tipo) => HABS.map((hab) => {
      let v = 0;
      for (let k = 0; k < M; k++) {
        const lado = k % 2, ass = lado ? [sorteia(), id] : [id, sorteia()], est = R.nova({ rng, assinaturas: ass }), eu = repetir(lado, tipo, id), bot = robo(1 - lado, hab, rng);
        while (est.fase !== 'fim' && est.q < 60 * 60 * 8) { const e = []; e[lado] = eu(est); e[1 - lado] = bot(est); R.passo(est, e); }
        if (est.vencedor === lado) v++;
      }
      return 100 * v / M;
    }));
    const ruim = Math.max(...l.flat()) > 75 + 50 / Math.sqrt(M); // 75% mais o ruído da medida
    if (ruim) falhas++;
    console.log(`  ${ruim ? 'FALHA' : 'ok   '} ${id.padEnd(8)} A andando ${l[0].map((x) => x.toFixed(0)).join(' / ')}   só o golpe ${l[1].map((x) => x.toFixed(0)).join(' / ')}`);
  }
  return falhas + novatos(M * 2);
}
// dois convidados que quase não jogam: chegam perto e batem num botão só, às vezes defendem, pulam ou param
function novato(t, hz, pA, pDef) {
  let modo = 'bate', fim = 0, q = 0, per = 9, bt = 'a', prox = 0, ate = 0;
  return (est) => {
    q++;
    const f = est.lutadores[t], o = est.lutadores[1 - t], fr = f.lado > 0 ? 'right' : 'left', tr = f.lado > 0 ? 'left' : 'right';
    if (q > fim) {
      const x = rng();
      modo = x < pDef ? 'defende' : x < pDef + 0.1 ? 'pula' : x < pDef + 0.18 ? 'especial' : x < pDef + 0.25 ? 'para' : 'bate';
      fim = q + (modo === 'bate' ? 60 : 25) + Math.floor(rng() * 40); per = 60 / (hz[0] + rng() * (hz[1] - hz[0])); bt = rng() < pA ? 'a' : 'b';
    }
    if (q >= prox) { prox = q + per * (0.8 + 0.4 * rng()); ate = q + per / 2; }
    if (modo === 'bate') return { [fr]: Math.abs(f.x - o.x) > 120 || rng() < 0.2, [bt]: q < ate };
    if (modo === 'defende') return { [tr]: true };
    if (modo === 'pula') return { [fr]: true, up: q % 45 < 4, b: q % 45 > 20 && q % 45 < 25 };
    return modo === 'especial' ? { esp: q % 30 < 4, [fr]: rng() < 0.3 } : {};
  };
}
function novatos(M) {
  const PERFIS = [[[6, 8], 0.65, 0.15], [[4, 6], 0.65, 0.15], [[5, 7], 0.35, 0.3]];
  let falhas = 0;
  if (!SO) console.log(`\nNovato contra novato (${M} lutas por caso; quem bate rápido / devagar / mais com B): % de vitórias de quem tem o golpe`);
  for (const id of LISTA) {
    const l = PERFIS.map((p) => { let v = 0, val = 0; for (let k = 0; k < M; k++) { const lado = k % 2, outro = IDS.filter((x) => x !== id)[k % (IDS.length - 1)], est = R.nova({ rng, assinaturas: lado ? [outro, id] : [id, outro] }), b = [novato(0, ...p), novato(1, ...p)]; while (est.fase !== 'fim' && est.q < 30000) R.passo(est, [b[0](est), b[1](est)]); if (est.vencedor != null) { val++; if (est.vencedor === lado) v++; } } return 100 * v / val; });
    const ruim = Math.max(...l) > 75 + 50 / Math.sqrt(M); // o martelo fica perto disso para quem bate muito rápido
    if (ruim) falhas++;
    console.log(`  ${ruim ? 'FALHA' : 'ok   '} ${id.padEnd(8)} ${l.map((x) => x.toFixed(0)).join(' / ')}`);
  }
  return falhas;
}
if (process.argv.includes('--repetir')) {
  if (SO) { semente = 500 + IDS.indexOf(SO) * 97; process.exit(repeticoes(N) ? 1 : 0); }
  // um processo por golpe, no máximo metade dos núcleos de cada vez; cada um devolve uma linha de cada tabela
  LISTA = []; repeticoes(N);
  const linhas = {}, fila = IDS.slice(); let falhas = 0;
  const trabalha = async () => { while (fila.length) { const id = fila.shift(); await new Promise((ok) => require('child_process').execFile(process.execPath, [__filename, '--repetir', String(N), '--so=' + id], (er, out) => { if (er) falhas++; linhas[id] = out.trim().split('\n'); ok(); })); } };
  Promise.all(Array.from({ length: Math.max(1, Math.floor(require('os').cpus().length / 2)) }, trabalha)).then(() => {
    for (const k of [0, 1]) { console.log(k ? 'novato contra novato:' : 'contra o robô:'); for (const id of IDS) console.log('  ' + String(linhas[id][k]).trim()); }
    process.exit(falhas ? 1 : 0);
  });
  return;
}
if (SO_GOLPES) {
  if (PARTE) console.log(JSON.stringify(confrontos(N, PARTE))); else golpesProprios(N).then((f) => process.exit(f ? 1 : 0));
  return;
}

console.log(`\n${N} lutas entre robôs iguais (habilidade 0,6)\n`);
const tot = { v: [0, 0, 0], rounds: [], partidas: [], maior: 0, kos: 0, tempos: 0, travou: 0, usos: {}, presos: [] };
for (let k = 0; k < N; k++) {
  const r = lutar(rng, [0.6, 0.6], [sorteia(), sorteia()]);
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
for (let k = 0; k < N; k++) { const lado = k % 2; const habs = lado ? [0.35, 0.85] : [0.85, 0.35]; const r = lutar(rng, habs, [sorteia(), sorteia()]); if (r.venc === lado) melhor++; }
console.log(`Robô que defende e reage melhor (0,85 x 0,35) vence ${(melhor / N * 100).toFixed(0)}%`);

// ---------------------------------------------------------------- estratégias simples (gente na festa)
// jogador que só faz uma coisa, contra o robô (habilidade 0,6): ninguém deve ganhar só assim
function roteiro(t, tipo, rng) {
  let q = 0, cur = {}, resto = 0;
  return function (est) {
    q++;
    const f = est.lutadores[t], fr = f.lado > 0 ? 'right' : 'left', tr = f.lado > 0 ? 'left' : 'right';
    if (tipo === 'esmaga') { // aperta tudo ao acaso, segurando cada coisa de 3 a 10 quadros, como gente
      if (resto-- <= 0) { resto = 3 + Math.floor(rng() * 8); cur = { a: rng() < 0.4, b: rng() < 0.4, esp: rng() < 0.12, [rng() < 0.5 ? fr : tr]: rng() < 0.65, down: rng() < 0.25, up: rng() < 0.08 }; }
      return cur;
    }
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
    const minha = IDS[(k >> 1) % IDS.length], ass = lado ? [sorteia(), minha] : [minha, sorteia()];
    const est = R.nova({ rng, assinaturas: ass });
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
  const est = R.nova({ rng, assinaturas: [IDS[k % IDS.length], null] });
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
const saiu = {}; // golpes próprios que apareceram no teste do espelho
for (let s = 1; s <= E && quebras.length < 5; s++) {
  const r = mulberry(s);
  // entradas seguradas por alguns quadros, como gente (às vezes A + B juntos, meias-luas sem querer)
  // e, de vez em quando, um comando de golpe próprio inteiro (as direções são da tela, então vale para um lado)
  const CMDS = [[['left', 54], ['right', 3, 'b']], [['right', 54], ['left', 3, 'b']], [['down', 40], ['up', 3, 'b']], [['left', 4], ['down', 4], ['right', 3, 'a']], [['right', 4], ['down', 4], ['left', 3, 'a']],
    [['down', 4], ['down right', 4], ['right', 3, 'b']], [['down', 4], ['down left', 4], ['left', 3, 'b']], [['right', 4], ['down', 4], ['down right', 3, 'b']], [['left', 4], ['down', 4], ['down left', 3, 'b']],
    [['', 3, 'a'], ['', 4], ['', 3, 'a'], ['', 4], ['', 3, 'a'], ['', 4], ['', 3, 'a'], ['', 4], ['', 3, 'a']]];
  const gera = () => { let cur = {}, resto = 0, fila = []; return () => {
    if (!fila.length && resto <= 0 && r() < 0.12) fila = CMDS[Math.floor(r() * CMDS.length)].flatMap(([d, n, bt]) => Array.from({ length: n }, () => { const e = {}; d.split(' ').filter(Boolean).forEach((x) => { e[x] = true; }); if (bt) e[bt] = true; return e; }));
    if (fila.length) return fila.shift();
    if (resto-- <= 0) { resto = Math.floor(r() * 12);
    cur = { up: r() < 0.08, down: r() < 0.25, left: r() < 0.3, right: r() < 0.3, a: r() < 0.25, b: r() < 0.2, esp: r() < 0.06 }; } return cur; }; };
  const g0 = gera(), g1 = gera();
  const ass = [IDS[s % IDS.length], IDS[(s >> 3) % IDS.length]];
  const A = R.nova({ rng: () => 0.5, assinaturas: ass }), B = R.nova({ rng: () => 0.5, assinaturas: [ass[1], ass[0]] });
  for (let q = 0; q < 60 * 60 * 8 && A.fase !== 'fim'; q++) {
    const e0 = g0(), e1 = g1();
    for (const x of R.passo(A, [e0, e1])) if (x.tipo === 'especial' && IDS.includes(x.golpe)) saiu[x.golpe] = (saiu[x.golpe] || 0) + 1;
    R.passo(B, [espelhar(e1), espelhar(e0)]);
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
console.log(quebras.length ? `ESPELHO QUEBROU (o lado ou a ordem decide):\n  ${quebras.join('\n  ')}` : `Espelho: ${E} lutas ao acaso, trocar os lados dá a mesma luta espelhada, quadro a quadro (golpes próprios usados: ${Object.entries(saiu).map(([g, n]) => g + ' ' + n).join(', ')})`);
if (quebras.length) process.exitCode = 1;
