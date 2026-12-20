#!/usr/bin/env node
// Fluxo do torneio sem navegador: carrega src/torneio.js com stubs do Phaser e confere a contagem das
// vitórias e a saída pelo placar (um B sem querer não pode acabar com o torneio). Sai com 1 se falhar.
//
//   node tools/torneio.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const SRC = path.join(__dirname, '..', 'src', 'torneio.js');
let pressed = {};
const fakeTxt = () => { const o = { text: '', setOrigin: () => o, setScale: () => o, setText: () => o, setColor: () => o, setStrokeStyle: () => o, setFillStyle: () => o }; return o; };
class Scene { constructor(k) { this.key = k; this.started = null;
  this.cameras = { main: { setBackgroundColor() {} } };
  this.add = { graphics: () => ({ fillStyle() {}, fillRect() {} }), sprite: () => ({ setScale() { return { play() {} }; } }), rectangle: () => fakeTxt(), image: () => fakeTxt() };
  this.tweens = { add() {} }; this.textures = { exists: () => false }; this.time = { now: 0 };
  this.scene = { start: (k, d) => { this.started = [k, d]; } }; this.sound = { stopAll() {}, play() {} }; this.cache = { audio: { exists: () => false } }; } }
const ctx = { window: {}, console, Math, Object, Set, Array, String,
  G: { W: 960, H: 540, txt: fakeTxt },
  CONFIG: { times: [{ nome: 'A', cor: '#f00' }, { nome: 'B', cor: '#00f' }] },
  Phaser: { Scene, Math: { RND: { pick: (a) => a[0] }, Between: () => 0 }, Display: { Color: { HexStringToColor: () => ({ color: 0 }) } } },
  Input: { anyJustDown: (b) => !!pressed[b], keyTapped: () => false, buzz() {}, teams: [] },
  Music: { play() {}, key: null },
};
ctx.window = ctx; ctx.Modos = [{ id: 'duelo', nome: 'Duelo', pronto: true, cena: 'duelo' }, { id: 'kite', nome: 'Kite', pronto: true, cena: 'kite' }];
vm.createContext(ctx); vm.runInContext(fs.readFileSync(SRC, 'utf8'), ctx);
const T = ctx.Torneio, [Montar, Placar] = ctx.TorneioScenes;
let falhas = 0; const conf = (ok, msg) => { console.log((ok ? 'ok   ' : 'FALHA ') + msg); if (!ok) falhas++; };

T.comecar(['duelo', 'kite', 'duelo']);
T.vitoria('duelo', 1); T.vitoria('duelo', 0);
conf(T.resultados.join() === '1', 'vitória dupla no mesmo jogo conta uma vez');
T.atual = T.resultados.length; T.vitoria('duelo', 0);
conf(T.resultados.join() === '1', 'vitória de modo errado (duelo quando a vez é do kite) é ignorada');

// o B no placar no meio do torneio
const p = new Placar(); p.create(); p.time.now = 1000; pressed = { b: true }; p.update(1000);
conf(T.ativo, `B no placar (um aperto, qualquer time) mantém o torneio  -> ativo=${T.ativo}, foi para ${p.started && p.started[0]}, resultados guardados mas sem volta`);
pressed = {}; p.update(1500);
pressed = { b: true }; p.update(2000);
conf(!T.ativo && p.started && p.started[0] === 'modos', 'segundo B em até 3 s sai do torneio e volta aos modos');

// o aviso expira: um B depois de 3 s volta a ser só o primeiro aperto
T.comecar(['duelo', 'kite']);
const q = new Placar(); q.create(); pressed = { b: true }; q.update(1000); pressed = {}; q.update(4500); pressed = { b: true }; q.update(4600);
conf(T.ativo, 'B depois de 3 s do primeiro não sai (o aviso expirou)');
process.exit(falhas ? 1 : 0);
