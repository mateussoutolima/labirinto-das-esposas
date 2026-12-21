#!/usr/bin/env node
// Invariantes do Duelo dos Maridos com as regras reais (src/duelo-regras.js): joga 40.000 lutas com
// um robô ao acaso (golpes e trocas) e confere vida, contadores, quem age depois de cair e o fim; depois,
// casos fixos do escudo e da primeira vez da luta. Semente fixa; sai com 1 quando algo quebra.
//
//   node tools/duelo-inv.js
const R = require('../src/duelo-regras.js');

const NOMES = Object.keys(R.GOLPES);
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rng = mulberry(12345);
let falhas = 0;
const falha = (s) => { if (falhas++ < 15) console.log('  ✗', s); };
const confere = (ok, s) => { if (!ok) falha(s); };

function escolherAcaso(d, lado) { // robô ao acaso: golpe que o menu deixa escolher, ou troca
  const f = R.ativo(d, lado);
  const res = d.times[lado].lutadores.map((x, k) => k).filter((k) => k !== d.times[lado].ativo && d.times[lado].lutadores[k].hp > 0);
  if (res.length && rng() < 0.15) return { troca: res[Math.floor(rng() * res.length)] };
  const ok = f.golpes.map((g, i) => i).filter((i) => R.podeUsar(f, i, d));
  return { g: ok[Math.floor(rng() * ok.length)] };
}
function checa(d, ctx) {
  for (const l of [0, 1]) for (const f of d.times[l].lutadores) {
    if (!(f.hp >= 0 && f.hp <= f.max)) falha(`${ctx}: vida fora de [0,max]: ${f.hp}`);
    for (const [k, v] of Object.entries(f.st)) if (!(v >= 1 && v <= 3)) falha(`${ctx}: contador ${k}=${v}`);
    if (f.hp <= 0 && (f.carga || f.escudo || f.contra || Object.keys(f.st).length)) falha(`${ctx}: caído com estado ativo`);
    f.usos.forEach((u) => { if (u < 0) falha(`${ctx}: usos negativos`); });
  }
}

const porPrimeiro = [[0, 0], [0, 0]];
const duracoes = [];
for (let n = 0; n < 40000; n++) {
  const tam = 1 + (n % 3);
  const pool = NOMES.map((_, i) => i).sort(() => rng() - 0.5);
  const times = [pool.slice(0, tam), pool.slice(tam, 2 * tam)];
  const prim = rng() < 0.5 ? 0 : 1;
  const d = R.novoDuelo(times, (i) => NOMES[i], prim);
  let turnos = 0;
  while (d.vencedor == null && turnos < 500) {
    const lado = d.vez;
    if (R.ativo(d, lado).hp <= 0) falha(`luta ${n}: vez de marido caído`);
    const ini = R.inicioDaVez(d, lado, rng);
    checa(d, `luta ${n} início`);
    if (!ini.perdeu && d.vencedor == null) {
      const c = escolherAcaso(d, lado);
      const ev = c.troca != null ? R.trocar(d, lado, c.troca) : R.usarGolpe(d, lado, c.g, rng);
      // ninguém age depois de cair: depois de um 'desmaio' do lado X, não há dano em X
      const caido = [false, false];
      for (const e of ev) {
        if (e.t === 'desmaio') caido[e.alvo] = true;
        if ((e.t === 'dano' || e.t === 'contra') && caido[e.alvo]) falha(`luta ${n}: dano em quem já caiu`);
        if (e.t === 'falhou') falha(`luta ${n}: escudo repetido escolhido pelo menu (devia estar bloqueado)`);
      }
      checa(d, `luta ${n} golpe`);
    }
    if (d.abertura) falha(`luta ${n}: a primeira vez não acabou depois da primeira vez`);
    for (const l of [0, 1]) if (d.vencedor == null && R.ativo(d, l).hp <= 0) {
      const j = d.times[l].lutadores.findIndex((f) => f.hp > 0);
      if (j < 0) falha(`luta ${n}: lado ${l} sem ninguém e sem vencedor`); else R.entrar(d, l, j);
    }
    turnos++;
  }
  if (d.vencedor == null) falha(`luta ${n}: sem fim em 500 vezes`);
  else porPrimeiro[prim][d.vencedor === prim ? 0 : 1]++;
  duracoes.push(turnos);
}
duracoes.sort((a, b) => a - b);
const pct = (a) => (100 * a[0] / (a[0] + a[1])).toFixed(1);
console.log(`40000 lutas ao acaso (1x1, 2x2, 3x3): vezes p50 ${duracoes[20000]}, p99 ${duracoes[39600]}, máx ${duracoes[39999]}`);
console.log(`Quem começa vence (robô ao acaso, só para olhar): A começando ${pct(porPrimeiro[0])}%, B começando ${pct(porPrimeiro[1])}%`);

const idx = (nome) => NOMES.indexOf(nome);
const sempre = (v) => () => v;
// passa a primeira vez da luta (o Time B dá o certeiro) para os casos começarem do meio da luta
function semAbertura(d) { d.abertura = false; }

// ---- escudo, cochilo, escudo: a vez perdida separa um escudo do outro (não pode falhar)
{
  const d = R.novoDuelo([[idx('Kitcao')], [idx('Braulio')]], (i) => NOMES[i], 0);
  semAbertura(d);
  const f = R.ativo(d, 0), esc = f.golpes.findIndex((g) => g.escudo);
  R.inicioDaVez(d, 0, sempre(0.99)); R.usarGolpe(d, 0, esc, sempre(0.99)); // vez 1: escudo
  confere(!R.podeUsar(f, esc, d) && /duas vezes/.test(R.motivo(f, esc, d)), 'escudo logo depois de escudo devia aparecer bloqueado, com o motivo');
  f.st.sono = 3;
  d.vez = 0; const ini = R.inicioDaVez(d, 0, sempre(0)); // vez 2: cochila
  confere(ini.perdeu, 'o cochilo devia perder a vez');
  d.vez = 0; R.inicioDaVez(d, 0, sempre(0.99));
  confere(R.podeUsar(f, esc, d), 'depois da vez perdida o escudo devia voltar a valer');
  const ev = R.usarGolpe(d, 0, esc, sempre(0.99)); // vez 3: escudo de novo
  confere(!ev.some((e) => e.t === 'falhou') && f.escudo && f.usos[esc] === 0, 'escudo depois do cochilo devia funcionar e gastar o último uso');
  console.log('Escudo, cochilo, escudo: ok se nenhum ✗ acima');
}
// ---- confusão que machuca também separa um escudo do outro
{
  const d = R.novoDuelo([[idx('Bruno')], [idx('Nego')]], (i) => NOMES[i], 0);
  semAbertura(d);
  const f = R.ativo(d, 0), esc = f.golpes.findIndex((g) => g.escudo);
  R.usarGolpe(d, 0, esc, sempre(0.99));
  f.st.confuso = 3; d.vez = 0;
  R.usarGolpe(d, 0, 0, sempre(0)); // se atrapalha
  confere(R.podeUsar(f, esc, d), 'depois da confusão o escudo devia voltar a valer');
}
// ---- golpe bloqueado pedido mesmo assim (toque na tela, por exemplo): troca por um que vale, sem gastar
{
  const d = R.novoDuelo([[idx('Bruno')], [idx('Nego')]], (i) => NOMES[i], 0);
  semAbertura(d);
  const f = R.ativo(d, 0), esc = f.golpes.findIndex((g) => g.escudo);
  R.usarGolpe(d, 0, esc, sempre(0.99));
  d.vez = 0; R.inicioDaVez(d, 0, sempre(0.99));
  const ev = R.usarGolpe(d, 0, esc, sempre(0.99));
  confere(f.usos[esc] === 1 && !ev.some((e) => e.t === 'falhou'), 'escudo bloqueado não devia gastar uso nem falhar');
}
// ---- especial sem usos: bloqueado com o motivo
{
  const d = R.novoDuelo([[idx('Nego')], [idx('Bruno')]], (i) => NOMES[i], 0);
  semAbertura(d);
  const f = R.ativo(d, 0), cura = f.golpes.findIndex((g) => g.cura);
  f.usos[cura] = 0;
  confere(!R.podeUsar(f, cura, d) && /usos/.test(R.motivo(f, cura, d)), 'especial sem usos devia aparecer bloqueado, com o motivo');
}
// ---- primeira vez da luta: só o certeiro, pela metade; depois, tudo volta
{
  for (const nome of NOMES.concat(['(vaga nova)'])) {
    const d = R.novoDuelo([[idx(nome)], [idx('Nego')]], (i) => (i < 0 ? 'Fulano' : NOMES[i]), 0);
    const f = R.ativo(d, 0);
    const livres = f.golpes.map((g, i) => i).filter((i) => R.podeUsar(f, i, d));
    confere(livres.length === 1 && f.golpes[livres[0]].tipo === 'certeiro', `${nome}: na primeira vez só o certeiro devia valer`);
    const ev = R.usarGolpe(d, 0, f.golpes.findIndex((g) => g.tipo === 'forte'), sempre(0.99)); // pede o forte
    const dano = ev.find((e) => e.t === 'dano');
    const [a, b] = f.golpes.find((g) => g.tipo === 'certeiro').dano;
    confere(dano && dano.v >= Math.round(a * R.MOD.abertura) && dano.v <= Math.round(b * R.MOD.abertura), `${nome}: a primeira vez devia bater o certeiro pela metade (${dano && dano.v})`);
    const g = R.ativo(d, 1);
    confere(g.golpes.every((x, i) => R.podeUsar(g, i, d)), `${nome}: quem joga depois devia ter todos os golpes`);
    const ev2 = R.usarGolpe(d, 1, 0, sempre(0.99));
    const d2 = ev2.find((e) => e.t === 'dano');
    confere(d2 && d2.v >= 24, `${nome}: o segundo golpe da luta devia bater inteiro (${d2 && d2.v})`);
  }
  // trocar na primeira vez também a gasta
  const d = R.novoDuelo([[0, 1], [2]], (i) => NOMES[i], 0);
  R.trocar(d, 0, 1);
  confere(!d.abertura, 'trocar na primeira vez devia gastá-la');
  console.log('Primeira vez da luta: ok se nenhum ✗ acima');
}

console.log(falhas ? `${falhas} falha(s)` : 'invariantes ok');
process.exit(falhas ? 1 : 0);
