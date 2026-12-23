#!/usr/bin/env node
// Entrada sem navegador: carrega src/input.js com um window falso e confere os bugs de entrada já
// achados (skill bug-hunt). Sai com 1 se algum voltar.
//
//   node tools/entrada.js
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'src', 'input.js'), 'utf8');

function carregar(solo) {
  const ouv = {};
  const window = { SOLO: !!solo, addEventListener: (ev, fn) => { (ouv[ev] = ouv[ev] || []).push(fn); }, CONFIG: { controle: { confirmar: [0], voltar: [1], start: [9] } } };
  const ctx = { window, navigator: {}, localStorage: { getItem: () => null, setItem() {} }, console, setTimeout, CONFIG: window.CONFIG };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  const tecla = (tipo, code, repeat) => ouv[tipo].forEach((f) => f({ code, repeat: !!repeat, preventDefault() {} }));
  return { Input: window.Input, tecla, window };
}

let falhas = 0;
const conf = (ok, msg) => { console.log((ok ? 'ok    ' : 'FALHA ') + msg); if (!ok) falhas++; };

// 1. a repetição de menu de um aperto antigo não rola o cursor de um menu novo
{
  const { Input, tecla } = carregar();
  const timeB = Input.teams[1];
  let t = 0; const quadro = () => { t += 16.7; Input.update(); };
  tecla('keydown', 'ArrowDown'); quadro(); timeB.menu('down', t); tecla('keyup', 'ArrowDown'); quadro(); // escalação
  for (let i = 0; i < 300; i++) quadro();
  tecla('keydown', 'ArrowDown'); for (let i = 0; i < 60; i++) quadro(); // anda segurando baixo
  let idx = 0; const pausaEm = t; // o Time A pausa; a pausa lê os dois times depois de 250 ms
  for (let i = 0; i < 40; i++) {
    quadro();
    if (t < pausaEm + 250) continue;
    for (const inp of Input.teams) {
      if (inp.menu('up', t) && idx > 0) idx--;
      else if (inp.menu('down', t) && idx < 1) idx++;
    }
  }
  conf(idx === 0, 'direcional segurado (andando) não rola sozinho o cursor da pausa');
}

// 2. a direção apertada por último vale
{
  const { Input, tecla } = carregar();
  const q = () => Input.update();
  tecla('keydown', 'ArrowUp'); q(); q(); tecla('keydown', 'ArrowRight'); q();
  const d1 = Input.teams[1].dir();
  tecla('keyup', 'ArrowRight'); q();
  const d2 = Input.teams[1].dir();
  conf(d1 === 'right' && d2 === 'up', `segurar cima e apertar direita vira a esquina (${d1}), soltar volta a cima (${d2})`);
}

// 3. a repetição automática do teclado não é toque novo (Esc segurado não pisca a pausa)
{
  const { Input, tecla } = carregar();
  const q = () => Input.update();
  tecla('keydown', 'Escape'); q();
  const t1 = Input.keyTapped('Escape');
  for (let i = 0; i < 30; i++) q();
  tecla('keydown', 'Escape', true); q();
  conf(t1 && !Input.keyTapped('Escape'), 'Esc segurado conta uma vez só');
}

// 4. fim da festa: o que ainda está apertado não é aperto novo
{
  const { Input } = carregar(true);
  const t0 = Input.teams[0];
  Input.blocked = true;
  Input.press('a'); Input.update();
  Input.press('b'); Input.press('festa'); Input.update();
  Input.blocked = false;
  Input.release('festa'); Input.update();
  conf(!t0.justDown('a') && !t0.justDown('b'), 'A + B que desligou a festa não age no jogo');
}

// 5. no torneio, o Y não troca os lados (os pontos são do lado; trocar no meio dava ponto ao outro grupo)
{
  const { Input, window } = carregar();
  window.Torneio = { ativo: true };
  const r1 = Input.swap();
  window.Torneio.ativo = false;
  const r2 = Input.swap();
  conf(r1 === false && r2 === true && Input.swapped === true, 'Y não troca os lados durante o torneio; fora dele troca');
}

// a trava do create() (this.time.now + 300) vale: com o Clock de verdade do Phaser e o acerto do src/main.js
{
  const raiz = path.join(__dirname, '..', 'src'), ph = fs.readFileSync(path.join(raiz, 'phaser.min.js'), 'utf8'), main = fs.readFileSync(path.join(raiz, 'main.js'), 'utf8');
  const ini = ph.indexOf('({initialize:function(t){this.scene=t,this.systems=t.sys,this.now=0,this.startTime=0') + 1;
  let n = 0, j = ini;
  for (; ; j++) { if (ph[j] === '{') n++; else if (ph[j] === '}' && --n === 0) break; }
  const def = vm.runInNewContext('(s,n,r,o,a)=>(' + ph.slice(ini, j + 1) + ')')(0, 0, { BOOT: 'boot', START: 'start', PRE_UPDATE: 'pre', UPDATE: 'update', SHUTDOWN: 'fim', DESTROY: 'adeus' }, 0, 0);
  const Clock = function (cena) { def.initialize.call(this, cena); }; Object.assign(Clock.prototype, def);
  const remendo = main.match(/const comecar = [\s\S]*?comecar\.call\(this\); \};/);
  if (remendo) vm.runInNewContext(remendo[0], { Phaser: { Time: { Clock } } });
  const ouv = [], loop = { now: 1000, time: 1000 }, events = { on: (ev, f, c) => ouv.push([ev, f, c]), once: (ev, f, c) => ouv.push([ev, f, c]) };
  const emite = (ev) => ouv.filter((x) => x[0] === ev).forEach((x) => x[1].call(x[2]));
  const relogio = new Clock({ sys: { events, game: { loop } } });
  emite('boot'); loop.now = loop.time = 60000; emite('start');
  conf(relogio.now === 60000, 'no create, this.time.now já é o agora: a trava contra o aperto anterior vale');
}

process.exit(falhas ? 1 : 0);
