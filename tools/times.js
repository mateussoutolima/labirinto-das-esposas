#!/usr/bin/env node
// Formação dos times sem navegador: carrega src/times.js, src/escalacao.js e src/torneio.js com stubs do
// Phaser e os maridos de verdade. Confere o sorteio (times do mesmo tamanho e parelhos, com variedade),
// a escolha de um marido por vez, a sobra (coringa) e os times guardados no torneio. Sai com 1 se falhar.
//
//   node tools/times.js [sorteios]
const fs = require('fs'), vm = require('vm'), path = require('path');
const RAIZ = path.join(__dirname, '..');
const N = Number(process.argv[2]) || 2000;
let pressed = {};
const obj = () => { const o = { x: 0, y: 0, text: '', width: 10, height: 20, alpha: 1 }; for (const k of ['setOrigin', 'setScale', 'setColor', 'setStrokeStyle', 'setFillStyle', 'setDepth', 'setPosition', 'setAlpha', 'setBackgroundColor', 'setInteractive', 'on', 'play', 'setSize', 'updateDisplayOrigin']) o[k] = () => o; o.setText = (t) => { o.text = t; return o; }; o.destroy = () => {}; o.add = () => o; return o; };
class Scene { constructor(k) { this.key = k; this.started = null; this.cameras = { main: { setBackgroundColor() {} } };
  this.add = { graphics: () => ({ fillStyle() {}, fillRect() {} }), sprite: obj, rectangle: obj, image: obj, container: obj };
  this.tweens = { add() {}, killTweensOf() {} }; this.textures = { exists: () => true, get: () => ({ getSourceImage: () => ({ width: 64 }) }) };
  this.time = { now: 0 }; this.scene = { start: (k, d) => { this.started = [k, d]; } }; this.sound = { stopAll() {}, play() {} }; this.cache = { audio: { exists: () => false } }; } }
const aba = new Map();
const inp = (t) => ({ menu: (b) => !!pressed[t + 'm_' + b], justDown: (b) => !!pressed[t + b] });
function pagina(menos) {
  const c = { console, performance, sessionStorage: { getItem: (k) => (aba.has(k) ? aba.get(k) : null), setItem: (k, v) => aba.set(k, String(v)), removeItem: (k) => aba.delete(k) },
    G: { W: 960, H: 540, hexToInt: () => 0, somLivre: () => false, txt: (s, x, y, t) => { const o = obj(); o.text = t; return o; } },
    Phaser: { Scene, Math: { RND: { pick: (a) => a[0] }, Between: () => 0 }, Display: { Color: { GetColor: () => 0, HexStringToColor: () => ({ color: 0 }) } } },
    Input: { anyJustDown: (b) => !!pressed['0' + b] || !!pressed['1' + b], keyTapped: () => false, rumble() {}, buzz() {}, teams: [inp(0), inp(1)] },
    Music: { play() {}, key: null }, Scenes: { End: {} } };
  c.window = c; vm.createContext(c);
  const roda = (f) => vm.runInContext(fs.readFileSync(path.join(RAIZ, f), 'utf8'), c, { filename: f });
  const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
  roda('config.js');
  for (const m of html.matchAll(/<script src="(maridos\/[^"]+)"/g)) roda(m[1]);
  if (menos) c.CONFIG.noivos.splice(-menos);
  c.Modos = ['labirinto', 'duelo', 'kite', 'mercado', 'ringue'].map((id) => ({ id, nome: id, pronto: true, cena: id === 'labirinto' ? 'title' : id }));
  for (const f of ['src/maze.js', 'src/mercado-regras.js', 'src/escalacao.js', 'src/times-medida.js', 'src/times.js', 'src/torneio.js']) roda(f);
  return c;
}
// a medida do Labirinto (src/times-medida.js) ainda é a destas jornadas?
if (require('./forca.js').assinatura() !== pagina().TimesMedida.assinatura) console.log('AVISO as jornadas ou as regras mudaram desde a medida: rode node tools/forca.js para o sorteio seguir parelho');
let falhas = 0;
const conf = (ok, msg) => { console.log((ok ? 'ok    ' : 'FALHA ') + msg); if (!ok) falhas++; };
const conta = (e, v) => e.filter((x) => x === v).length;
const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];

for (const menos of [0, 1, 3]) {
  const c = pagina(menos), n = c.CONFIG.noivos.length, k = Math.floor(n / 2);
  for (const torneio of [false, true]) {
    const vistos = new Map(), notas = [], sobra = new Set(); let ruim = 0, repete = 0, ant = null;
    for (let i = 0; i < N; i++) {
      const e = c.Times.sortear(torneio, ant);
      if (conta(e, 1) !== k || conta(e, 2) !== k || conta(e, 0) !== n - 2 * k) ruim++;
      if (ant && (ant.join() === e.join() || c.Times.espelho(ant).join() === e.join())) repete++;
      vistos.set(e.join(), 1); notas.push(c.Times.nota(e, torneio)); e.forEach((v, j) => { if (v === 0) sobra.add(j); }); ant = e;
    }
    const todas = c.Times.divisoes().map((e) => c.Times.nota(e, torneio));
    const nome = `${n} maridos, ${torneio ? 'torneio' : 'labirinto'}`;
    conf(!ruim && !repete, `${nome}: sempre ${k} x ${k}, sem repetir os trios anteriores, nem de lado trocado`);
    conf(vistos.size >= Math.min(8, todas.length) && med(notas) <= med(todas), `${nome}: ${vistos.size} divisões possíveis; nota mediana ${med(notas).toFixed(1)}, pior ${Math.max(...notas).toFixed(1)} pontos (ao acaso: ${med(todas).toFixed(1)} e ${Math.max(...todas).toFixed(1)})${c.Times.medida(ant) == null ? ' [sem medida: pelo trabalho]' : ''}`);
    if (n % 2 && n > 4) conf(sobra.size >= 2, `${nome}: quem sobra varia (${[...sobra].map((j) => c.CONFIG.noivos[j].nome).join(', ')})`);
  }
}

// a escolha: um por vez, alternando, com o cursor de cada time
function escolhe(c, dados) {
  const s = new c.TimesScene(); s.create(dados); s.time.now = 1000;
  const aperta = (p) => { pressed = p; s.update((s.time.now += 1000)); pressed = {}; };
  aperta({ '0m_down': 1 }); aperta({ '0a': 1 });
  return { s, aperta };
}
{
  const c = pagina(), { s, aperta } = escolhe(c, {}), ordem = [];
  conf(s.tela === 'escolha', 'menu: a segunda opção abre a escolha de um por vez');
  const t0 = s.vez();
  aperta({ [1 - t0 + 'a']: 1 });
  conf(s.picks[0].length + s.picks[1].length === 0, 'quem não está na vez não escolhe');
  aperta({ [t0 + 'a']: 1 }); aperta({ [1 - t0 + 'b']: 1 });
  conf(s.picks[t0].length === 1 && s.vez() === 1 - t0, 'B do outro time não desfaz a escolha do rival');
  aperta({ [t0 + 'b']: 1 });
  conf(s.picks[t0].length === 0 && s.vez() === t0, 'B de quem escolheu desfaz e devolve a vez');
  while (!s.started && ordem.length < 20) { const t = s.vez(); ordem.push(t); aperta({ [t + 'a']: 1 }); }
  const e = c.Escalacao.ultimo;
  conf(ordem.every((t, i) => t === (t0 + i) % 2) && ordem.length === 6, `um marido por vez, alternando (${ordem.map((t) => 'AB'[t]).join(' ')})`);
  conf(s.started && s.started[0] === 'escalacao' && conta(e, 1) === 3 && conta(e, 2) === 3, 'Labirinto: termina na escalação, com 3 x 3 e a sobra fora');
}
{
  const c = pagina(), m = new c.TorneioScenes[0](); m.create(); pressed = { '0a': 1 }; m.update(1000); pressed = {};
  conf(m.started && m.started[0] === 'times' && m.started[1].torneio.length === 5 && !c.Torneio.ativo, 'montar o torneio leva à formação dos times');
  const { s, aperta } = escolhe(c, m.started[1]);
  for (let i = 0; i < 6; i++) aperta({ [s.vez() + 'a']: 1 });
  conf(s.tela === 'pronto' && !s.started, 'torneio: mostra os times antes de começar');
  { const ult = s.historico[5]; aperta({ '0b': 1 }); conf(s.tela === 'escolha' && s.historico.length === 5 && s.vez() === ult, 'torneio: B nos times prontos volta só a última escolha'); aperta({ [ult + 'a']: 1 }); }
  aperta({ '1a': 1 });
  const T = c.Torneio, [a, b] = [T.maridos(0), T.maridos(1)], comuns = a.filter((k) => b.includes(k));
  conf(T.ativo && s.started[0] === 'torneio-placar' && a.length === 4 && b.length === 4 && comuns.length === 1, 'torneio: cada time tem os seus 3 e o coringa');
  const guard = T.times.join();
  const c2 = pagina(); c2.Torneio.retomar();
  conf(c2.Torneio.times && c2.Torneio.times.join() === guard, 'recarregar a página mantém os times');
  const o = JSON.parse(aba.get('noivas-torneio')); o.times = [1, 1]; aba.set('noivas-torneio', JSON.stringify(o));
  const c3 = pagina(); conf(c3.Torneio.retomar() && c3.Torneio.times === null && c3.Torneio.maridos(0) === null, 'times guardados que não batem com os maridos são ignorados');
  c2.Torneio.encerrar(); conf(c2.Torneio.maridos(0) === null, 'fora do torneio, qualquer marido vale');
}
// times da festa que não dão um trio para cada lado travariam o Duelo: a tela sorteia outros
for (const ruim of [[1, 1, 1, 1, 1, 2, 0], [1, 1, 1, 1, 2, 2, 0], [null, null, 1, 1, 2, 2, 0], [0, 0, 0, 0, 0, 0, 0]]) {
  const c = pagina(); c.CONFIG.noivos.forEach((n, k) => { n.time = ruim[k]; });
  const s = new c.TimesScene(); s.create({ torneio: ['duelo'] }); s.time.now = 1000;
  s.itens[2].faz(); conf(s.tela === 'pronto' && c.Times.fecham(s.e), `times da festa ${ruim.map((v) => (v == null ? 'ambos' : v)).join(',')}: sorteia outros`);
}
// a escalação avisa quando a chance medida é desigual (60 x 40 ou pior), dizendo o time certo, e o Y resolve
{
  const c = pagina(), s = new c.EscalacaoScene(); s.create({}); s.time.now = 1000;
  const mostra = (e) => { s.esc = e.slice(); s.msg.setText(''); s.atualizar(); return s.msg.text; };
  let certos = 0, total = 0, sobra = 0, ruins = 0;
  for (const e of c.Times.divisoes()) {
    const v = c.Times.medida(e), m = mostra(e), quer = v != null && Math.abs(v - 50) >= 10;
    if (quer) { total++; if (m.startsWith('Times desiguais: ' + c.CONFIG.times[v > 50 ? 0 : 1].nome) && m.includes(`umas ${Math.round(Math.max(v, 100 - v) / 10)} em cada 10`) && m.includes('Y: sortear')) certos++; s.sortear(); if (s.msg.text.startsWith('Times desiguais')) sobra++; }
    else if (m.startsWith('Times desiguais')) sobra++;
    const sug = quer ? null : c.Escalacao.sugestao(e);
    if (sug) { const x = e.slice(); x[sug[0]] = 2; x[sug[1]] = 1; if (Math.abs(c.Times.medida(x) - 50) > Math.abs(v - 50)) ruins++; }
  }
  conf(total > 0 && certos === total && !sobra, `escalação: avisa nas ${total} divisões desiguais, com o time certo, e o Y tira o aviso`);
  conf(!ruins, 'escalação: a troca sugerida para igualar o tempo não piora a chance de vitória');
  mostra(c.Times.divisoes().find((e) => Math.abs(c.Times.medida(e) - 50) >= 10)); s.trocar(0, 0); conf(!s.msg.text.startsWith('Times desiguais'), 'escalação: o aviso some ao mudar para uma divisão sem medida');
}
process.exit(falhas ? 1 : 0);
