#!/usr/bin/env node
// Fluxo do torneio sem navegador: carrega src/torneio.js com stubs do Phaser e confere a contagem das
// vitórias, a saída pelo placar (um B sem querer não pode acabar com o torneio), o torneio guardado ao
// recarregar a página, o desempate curto, as instruções que não se repetem e os créditos da campeã.
// Sai com 1 se falhar.
//
//   node tools/torneio.js            (TORNEIO_SRC=outro/torneio.js para testar outra versão)
const fs = require('fs'), vm = require('vm'), path = require('path');
const SRC = process.env.TORNEIO_SRC || path.join(__dirname, '..', 'src', 'torneio.js');
let pressed = {};
const fakeTxt = (x, y, s) => { const o = { x: x || 0, y: y || 0, text: s || '', height: 20, cor: null, setOrigin: () => o, setScale: () => o, setText: (t) => { o.text = t; return o; }, setColor: (c) => { o.cor = c; return o; }, setStrokeStyle: () => o, setFillStyle: () => o, setDepth: () => o, setPosition: () => o, destroy() {} }; return o; };
const textos = [];
class Scene { constructor(k) { this.key = k; this.started = null;
  this.cameras = { main: { setBackgroundColor() {} } };
  this.add = { graphics: () => ({ fillStyle() {}, fillRect() {} }), sprite: () => ({ setScale() { return { play() {} }; } }), rectangle: () => fakeTxt(), image: () => fakeTxt(),
    container: () => ({ add() {}, setDepth() { return this; }, destroy() {} }) };
  this.tweens = { add() {} }; this.textures = { exists: () => false }; this.time = { now: 0 };
  this.scene = { start: (k, d) => { this.started = [k, d]; }, get: () => null }; this.sound = { stopAll() {}, play() {} }; this.cache = { audio: { exists: () => false } }; } }
// uma "aba": o sessionStorage sobrevive a recarregar o torneio.js (nova página na mesma aba)
const aba = new Map();
const sessionStorage = { getItem: (k) => (aba.has(k) ? aba.get(k) : null), setItem: (k, v) => aba.set(k, String(v)), removeItem: (k) => aba.delete(k) };
const quebrado = { getItem() { throw new Error('bloqueado'); }, setItem() { throw new Error('bloqueado'); }, removeItem() { throw new Error('bloqueado'); } };
const teamInp = () => ({ menu: (b) => !!pressed['m_' + b], justDown: (b) => !!pressed[b] });
function pagina(storage) {
  const ctx = { console, Math, Object, Set, Array, String, JSON, sessionStorage: storage || sessionStorage,
    G: { W: 960, H: 540, txt: (sc, x, y, s) => { const o = fakeTxt(x, y, s); textos.push(o); return o; } },
    CONFIG: { times: [{ nome: 'A', cor: '#f00' }, { nome: 'B', cor: '#00f' }] },
    Phaser: { Scene, Math: { RND: { pick: (a) => a[0] }, Between: () => 0 }, Display: { Color: { HexStringToColor: () => ({ color: 0 }) } } },
    Input: { anyJustDown: (b) => !!pressed[b], keyTapped: () => false, buzz() {}, teams: [teamInp(), teamInp()] },
    Music: { play() {}, key: null },
    Scenes: { End: {} },
  };
  ctx.window = ctx;
  ctx.Modos = ['labirinto', 'duelo', 'kite', 'mercado', 'ringue'].map((id) => ({ id, nome: id[0].toUpperCase() + id.slice(1), pronto: true, cena: id === 'labirinto' ? 'title' : id }));
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(SRC, 'utf8'), ctx);
  return ctx;
}
let falhas = 0; const conf = (ok, msg) => { console.log((ok ? 'ok    ' : 'FALHA ') + msg); if (!ok) falhas++; };
const tenta = (msg, fn) => { try { conf(fn(), msg); } catch (e) { conf(false, `${msg}  -> ${e.message}`); } };

let ctx = pagina(), T = ctx.Torneio, [Montar, Placar] = ctx.TorneioScenes;
T.comecar(['duelo', 'kite', 'duelo']);
T.vitoria('duelo', 1); T.vitoria('duelo', 0);
conf(T.resultados.join() === '1', 'vitória dupla no mesmo jogo conta uma vez');
T.atual = T.resultados.length; T.vitoria('duelo', 0);
conf(T.resultados.join() === '1', 'vitória de modo errado (duelo quando a vez é do kite) é ignorada');

// o B no placar no meio do torneio
const p = new Placar(); p.create(); p.time.now = 1000; pressed = { b: true }; p.update(1000);
conf(T.ativo, `B no placar (um aperto, qualquer time) mantém o torneio  -> ativo=${T.ativo}`);
pressed = {}; p.update(1500);
pressed = { b: true }; p.update(2000);
conf(!T.ativo && p.started && p.started[0] === 'modos', 'segundo B em até 3 s sai do torneio e volta aos modos');

// o aviso expira: um B depois de 3 s volta a ser só o primeiro aperto
T.comecar(['duelo', 'kite']);
const q = new Placar(); q.create(); pressed = { b: true }; q.update(1000); pressed = {}; q.update(4500); pressed = { b: true }; q.update(4600);
conf(T.ativo, 'B depois de 3 s do primeiro não sai (o aviso expirou)');
pressed = {};

// recarregar a página no meio do torneio
T.comecar(['duelo', 'kite', 'ringue']); T.vitoria('duelo', 1); T.atual = 1; T.vitoria('kite', 0);
ctx = pagina(); T = ctx.Torneio; [Montar, Placar] = ctx.TorneioScenes;
tenta('depois de recarregar, a cena modos (encerrar) não apaga o torneio guardado', () => { T.encerrar(); return !!(T.guardado && T.guardado()); });
tenta('a montagem oferece continuar e o A retoma o placar (1 x 1, 3ª partida)', () => {
  const m = new Montar(); m.create(); pressed = { a: true }; m.update(1000); pressed = {};
  return T.ativo && m.started && m.started[0] === 'torneio-placar' && T.resultados.join() === '1,0' && T.jogos.join() === 'duelo,kite,ringue';
});
tenta('sair do torneio de verdade (dois B) apaga o guardado', () => {
  const pl = new Placar(); pl.create(); pressed = { b: true }; pl.update(1000); pressed = {}; pl.update(1100); pressed = { b: true }; pl.update(1200); pressed = {};
  ctx = pagina(); return !ctx.Torneio.guardado();
});
tenta('"montar um torneio novo" descarta o guardado', () => {
  ctx.Torneio.comecar(['duelo', 'kite']); ctx = pagina(); T = ctx.Torneio; [Montar, Placar] = ctx.TorneioScenes;
  const m = new Montar(); m.create(); pressed = { m_down: true }; m.update(1000); pressed = { a: true }; m.update(1100); pressed = {};
  return !T.ativo && !T.guardado() && !m.started;
});
tenta('sem sessionStorage (bloqueado), o torneio funciona só na memória', () => {
  const c = pagina(quebrado), t = c.Torneio; t.comecar(['duelo', 'kite']); t.vitoria('duelo', 0); t.encerrar();
  const m = new c.TorneioScenes[0](); m.create(); return t.resultados.join() === '0' && !t.guardado();
});

// instruções: um modo já visto no torneio vai direto; o X revê
ctx = pagina(); T = ctx.Torneio; [Montar, Placar] = ctx.TorneioScenes;
T.comecar(['kite', 'duelo', 'kite']);
tenta('instruções: modo novo passa por elas; já visto vai direto; X (falar) as mostra de novo', () => {
  const a = new Placar(); a.create(); pressed = { a: true }; a.update(1000); pressed = {};
  const ok1 = a.started[0] === 'instrucoes';
  T.visto('kite'); T.vitoria('kite', 0); T.atual = 1; T.visto('duelo'); T.vitoria('duelo', 1);
  const b = new Placar(); b.create(); pressed = { a: true }; b.update(1000); pressed = {};
  const ok2 = b.started[0] === 'kite';
  const c = new Placar(); c.create(); pressed = { falar: true }; c.update(1000); pressed = {};
  return ok1 && ok2 && c.started[0] === 'instrucoes';
});

// desempate: curto (Ringue), anunciado
tenta('empate no fim: o desempate é o Ringue, nunca o Labirinto', () => {
  T.comecar(['labirinto', 'mercado']); T.vitoria('labirinto', 0); T.atual = 1; T.vitoria('mercado', 1);
  const pl = new Placar(); pl.create(); pressed = { a: true }; pl.update(1000); pressed = {};
  return T.jogos[2] === 'ringue';
});
tenta('a montagem anuncia o desempate e sugere número ímpar', () => {
  textos.length = 0; T.escolha = { labirinto: 1, duelo: 1, kite: 0, mercado: 0, ringue: 0 };
  const m = new Montar(); m.create();
  const tudo = textos.map((o) => o.text).join('\n');
  return /desempate.*Ringue/.test(tudo) && /ímpar/.test(m.total.text);
});

// campeã: créditos
tenta('campeã do torneio: A leva aos créditos (cena end) e encerra o torneio', () => {
  T.comecar(['duelo', 'kite']); T.vitoria('duelo', 1); T.atual = 1; T.vitoria('kite', 1);
  const pl = new Placar(); pl.create(); pressed = { a: true }; pl.update(1000); pressed = {};
  return pl.started[0] === 'end' && ctx.Scenes.End.creditosDe === 1 && !T.ativo;
});
process.exit(falhas ? 1 : 0);
