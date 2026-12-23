#!/usr/bin/env node
// Varredura de bugs (usada pela skill bug-hunt): um comando que confere o jogo inteiro sem abrir o
// navegador. Três partes:
//   1. Sintaxe e montagem: node --check em tudo, scripts dos dois HTML, cenas no main.js, assets citados.
//   2. Cheiros de bug (heurísticas tiradas da pesquisa e dos bugs que já tivemos): ouvintes que se
//      acumulam em cenas reaproveitadas, estado que não zera no create, relógios fora da cena,
//      "|| número" que troca 0 pelo padrão, modo sem instruções ou sem gancho do torneio.
//      São CANDIDATOS: cada um precisa ser lido no código antes de virar achado.
//   3. Simuladores (com --sim): sementes do labirinto, jornadas, Duelo, Kite, Mercado, Ringue e duração.
//
//   node tools/varredura.js            partes 1 e 2 (segundos)
//   node tools/varredura.js --sim      partes 1, 2 e 3 (alguns minutos)
//   node tools/varredura.js --tudo     também lista os cheiros de baixa confiança
//
// Sai com código 1 se a parte 1 ou algum simulador falhar.
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const SIM = args.includes('--sim');
const TUDO = args.includes('--tudo');
const rel = (f) => path.relative(ROOT, f);
const ler = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const lista = (dir, ext) => fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith(ext)).map((f) => path.join(dir, f));

let falhou = false;
const erros = [], cheiros = [], fracos = [];
const erro = (m) => { falhou = true; erros.push(m); };
const cheiro = (onde, m, forte = true) => (forte ? cheiros : fracos).push(`${onde}: ${m}`);

// ---------------------------------------------------------------- 1. sintaxe e montagem
const src = lista('src', '.js').filter((f) => !f.endsWith('phaser.min.js'));
const jsTodos = [...src, 'config.js', ...lista('maridos', '.js'), ...lista('tools', '.js')];
for (const f of jsTodos) {
  try { execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' }); } catch (e) { erro(`${f}: erro de sintaxe\n    ${String(e.stderr).split('\n').slice(0, 4).join('\n    ')}`); }
}
const scriptsDe = (html) => [...ler(html).matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
const tv = scriptsDe('index.html'), cel = scriptsDe('index-solo.html');
for (const s of new Set([...tv, ...cel])) if (!fs.existsSync(path.join(ROOT, s))) erro(`${s}: citado num HTML e não existe`);
for (const s of tv) if (!cel.includes(s) && !/modo-|torneio|escalacao|instrucoes/.test(s)) cheiro('index-solo.html', `não carrega ${s} (a TV carrega)`, false);
for (const s of cel) if (!tv.includes(s) && s !== 'src/touch.js') erro(`index.html não carrega ${s} (o celular carrega)`);
for (const f of src) if (!tv.includes(f) && !cel.includes(f) && !f.endsWith('phaser.min.js')) erro(`${f}: não está no bloco de scripts de nenhum HTML`);
const idx = (arr) => (s) => arr.indexOf(s);
for (const [html, arr] of [['index.html', tv], ['index-solo.html', cel]]) {
  const i = idx(arr);
  if (i('src/main.js') !== arr.length - 1 && i('src/main.js') >= 0) erro(`${html}: src/main.js precisa ser o último script`);
  if (i('config.js') > Math.min(...arr.filter((s) => s.startsWith('maridos/')).map(i))) erro(`${html}: config.js precisa vir antes dos maridos`);
}
// cenas publicadas pelos modos precisam estar na lista do main.js
const main = ler('src/main.js');
for (const f of src) {
  for (const m of ler(f).matchAll(/window\.(\w+Scenes)\s*=/g)) if (!main.includes(m[1])) erro(`${f}: publica window.${m[1]}, mas o src/main.js não a coloca no jogo`);
}
// assets citados pelo nome
const assets = new Set(fs.readdirSync(path.join(ROOT, 'assets')));
for (const f of [...src, 'config.js', ...lista('maridos', '.js')]) {
  const t = ler(f);
  for (const m of t.matchAll(/\bASSET\(\s*['"]([^'"]+)['"]\s*\)/g)) if (!assets.has(m[1])) erro(`${f}: ASSET('${m[1]}') não existe em assets/`);
  t.split('\n').forEach((l, n) => { if (/['"`]assets\//.test(l) && !/\/\//.test(l.split(/['"`]assets\//)[0])) erro(`${f}:${n + 1}: caminho 'assets/...' direto (use window.ASSET; no arquivo da festa não existe pasta)`); });
}
// cena com create(data) aberta sem dados: o Phaser repete os da última vez (o Labirinto avulso caía na
// formação de times do torneio anterior)
const comDados = new Set();
for (const f of src) for (const m of ler(f).matchAll(/super\('([\w-]+)'\);\s*\}(?:(?!super\()[\s\S])*?\n    create\((\w*)\)/g)) if (m[2]) comDados.add(m[1]);
for (const f of src) ler(f).split('\n').forEach((l, n) => { for (const m of l.matchAll(/\.start\('([\w-]+)'\)/g)) if (comDados.has(m[1])) erro(`${f}:${n + 1}: start('${m[1]}') sem dados (o Phaser repete os da última vez; passe {})`); });
// modos: instruções e gancho do torneio
const instr = ler('src/instrucoes.js');
for (const f of src) {
  const t = ler(f);
  for (const m of t.matchAll(/Modos\.(?:push|splice)\([^)]*?\{\s*id:\s*'(\w+)'/g)) {
    if (!new RegExp(`\\b${m[1]}\\s*:\\s*\\{`).test(instr)) erro(`${f}: modo '${m[1]}' sem texto em window.Instrucoes (src/instrucoes.js)`);
    if (m[1] !== 'torneio' && !t.includes('Torneio.vitoria')) erro(`${f}: modo '${m[1]}' não chama Torneio.vitoria`);
    if (m[1] !== 'torneio' && !t.includes('Torneio.volta')) cheiro(f, `modo '${m[1]}' não usa Torneio.volta() (B/Esc no torneio deveria voltar ao placar)`);
  }
}

// ---------------------------------------------------------------- 2. cheiros de bug
// separa as classes de cena e os métodos (código com 4 espaços de recuo dentro das IIFEs)
function cenas(texto) {
  const out = [];
  const linhas = texto.split('\n');
  let atual = null, metodo = null;
  linhas.forEach((l, n) => {
    const c = l.match(/^\s*class (\w+) extends Phaser\.Scene/);
    if (c) { atual = { nome: c[1], linha: n + 1, metodos: Object.create(null) }; out.push(atual); metodo = null; return; }
    if (!atual) return;
    if (/^ {2}\}/.test(l) && !/^ {4}/.test(l)) { atual = null; return; }
    const m = l.match(/^ {4}(?:async\s+)?(\w+)\s*\([^)]*\)\s*\{/);
    if (m && !['if', 'for', 'while', 'switch'].includes(m[1])) { metodo = m[1]; atual.metodos[metodo] = atual.metodos[metodo] || []; }
    if (metodo) atual.metodos[metodo].push({ l, n: n + 1 });
  });
  return out;
}
for (const f of src) {
  const t = ler(f);
  // estado em this que só é escrito fora do create/init/constructor: sobra para a partida seguinte
  for (const c of cenas(t)) {
    const ini = new Set(), fora = new Map();
    // métodos que o create chama (direto ou por outro método chamado por ele) também zeram
    const zeram = new Set(['create', 'init', 'constructor', 'preload']);
    for (let volta = 0; volta < 4; volta++) {
      for (const m of [...zeram]) for (const { l } of c.metodos[m] || []) for (const k of l.matchAll(/this\.(\w+)\(/g)) if (c.metodos[k[1]]) zeram.add(k[1]);
    }
    for (const [m, ls] of Object.entries(c.metodos)) {
      for (const { l, n } of ls) for (const a of l.matchAll(/this\.(\w+)\s*(?:=(?!=)|\+\+|--|\+=|-=)/g)) {
        if (zeram.has(m)) ini.add(a[1]);
        else if (!fora.has(a[1])) fora.set(a[1], `${m}():${n}`);
      }
    }
    for (const [p, onde] of fora) if (!ini.has(p)) cheiro(`${f} ${c.nome}`, `this.${p} é escrito em ${onde} mas nunca zerado no create/init (cena reaproveitada guarda o valor da partida anterior)`);
    // early return no create antes de zerar coisas (bug #145 da base)
    const cr = c.metodos.create || [];
    const ret = cr.findIndex(({ l }) => /^\s{6}(if\s*\(.*\)\s*)?return\b/.test(l));
    if (ret >= 0 && cr.slice(ret + 1).some(({ l }) => /this\.\w+\s*=/.test(l))) cheiro(`${f}:${cr[ret].n}`, `return no meio do create(), com estado zerado depois dele (pode não zerar ao voltar)`);
    // ouvinte em emissor que vive mais que a cena, sem off
    for (const { l, n } of cr) {
      const e = l.match(/(this\.game\.events|game\.events|this\.registry\.events|this\.scale|this\.sound|window|document)\.(on|addEventListener)\(\s*['"]([\w-]+)['"]/);
      if (e && !new RegExp(`\\.(off|removeEventListener)\\(\\s*['"]${e[3]}['"]`).test(t)) cheiro(`${f}:${n}`, `${e[1]}.${e[2]}('${e[3]}') no create() sem off/remove: soma um ouvinte a cada partida`);
      if (/this\.events\.on\(\s*['"](shutdown|destroy)['"]/.test(l)) cheiro(`${f}:${n}`, `this.events.on('shutdown') no create(): use once, senão os ouvintes se acumulam a cada volta à cena`, false);
      if (/this\.input\.keyboard\.on\(/.test(l)) cheiro(`${f}:${n}`, 'this.input.keyboard.on no create(): confira se não acumula entre partidas', false);
    }
  }
  t.split('\n').forEach((l, n) => {
    if (/^\s*\/\//.test(l)) return;
    const onde = `${f}:${n + 1}`;
    if (/\b(setTimeout|setInterval)\(/.test(l) && !/input\.js|main\.js|touch\.js/.test(f)) cheiro(onde, `${l.match(/setTimeout|setInterval/)[0]} numa cena: não para na pausa nem quando a cena acaba (prefira this.time.delayedCall)`, !/clearTimeout|clearInterval/.test(t));
    if (/\b(Date\.now|performance\.now)\(\)/.test(l) && !/main\.js|input\.js/.test(f)) cheiro(onde, `${l.match(/Date\.now|performance\.now/)[0]}() numa cena: relógio de parede conta a pausa e a aba escondida`, false);
    if (/\b(duration|delay|repeat|volume|forca|força|tempo|ms|vezes|usos|dano|vida|hp|indice|idx|i)\s*[:=]?[^=]*\|\|\s*\d+(\.\d+)?\b/.test(l) && /\.\w+\s*\|\|\s*\d/.test(l)) cheiro(onde, `"x || número": se x puder ser 0, vira o padrão (use ?? ou == null) — ${l.trim().slice(0, 90)}`, false);
    if (/\.delayedCall\(/.test(l) && /scene\.(start|stop|launch)|this\.scene\.get/.test(l)) cheiro(onde, 'troca de cena dentro de delayedCall: confira se a cena ainda está ativa quando dispara', false);
    if (/JSON\.parse\(\s*JSON\.stringify/.test(l)) return;
    if (/CONFIG\.\w+(\.\w+|\[\w+\])*\.(push|splice|sort|reverse|shift|pop)\(/.test(l) || /CONFIG\.\w+(\[[^\]]+\]|\.\w+)+\s*(=(?!=)|\+\+|--|\+=|-=)/.test(l)) cheiro(onde, `mexe no CONFIG durante o jogo (dado compartilhado entre partidas; a base teve esse bug): ${l.trim().slice(0, 90)}`, !/CONFIG\.times\[0\]|SOLO/.test(l));
  });
}

// ---------------------------------------------------------------- 3. simuladores
const sims = [];
if (SIM) {
  const rodar = (nome, arq, a, filtro) => {
    const t0 = Date.now();
    const r = spawnSync(process.execPath, [path.join(ROOT, 'tools', arq), ...a], { encoding: 'utf8', timeout: 600000 });
    const saida = (r.stdout || '') + (r.stderr || '');
    const ok = r.status === 0 && !/Error|TypeError|ReferenceError/.test(r.stderr || '');
    if (!ok) falhou = true;
    const linhas = saida.trim().split('\n').filter((l) => !filtro || filtro.test(l));
    sims.push({ nome, ok, s: ((Date.now() - t0) / 1000).toFixed(0), resumo: (filtro ? linhas : linhas.slice(-8)).slice(0, 14) });
  };
  rodar('Jornadas (checar.js)', 'checar.js', []);
  rodar('Formação dos times', 'times.js', ['500']);
  rodar('Labirinto: sementes', 'sementes.js', ['3000']);
  rodar('Labirinto: sementes pequenas', 'sementes.js', ['600', '--tamanho=9']);
  rodar('Duração do Labirinto', 'duracao.js', []);
  rodar('Duelo', 'duelo.js', ['1500']);
  rodar('Kite', 'kite.js', ['150']);
  rodar('Mercado', 'mercado.js', ['300']);
  rodar('Ringue', 'luta.js', ['200']);
  rodar('Ringue: golpes próprios', 'luta.js', ['--golpes', '100']);
  rodar('Ringue: repetir um golpe só', 'luta.js', ['--repetir', '60']);
}

// ---------------------------------------------------------------- relatório
console.log('VARREDURA DO JOGO\n');
console.log(erros.length ? `✗ Montagem: ${erros.length} problema(s)` : `✓ Montagem: ${jsTodos.length} arquivos sem erro de sintaxe, scripts e assets em ordem`);
for (const e of erros) console.log('  - ' + e);
console.log(`\n? Cheiros de bug (candidatos, confira no código): ${cheiros.length}`);
for (const c of cheiros) console.log('  - ' + c);
if (TUDO) { console.log(`\n? Cheiros de baixa confiança: ${fracos.length}`); for (const c of fracos) console.log('  - ' + c); }
else if (fracos.length) console.log(`  (+${fracos.length} de baixa confiança: rode com --tudo)`);
for (const s of sims) {
  console.log(`\n${s.ok ? '✓' : '✗'} ${s.nome} (${s.s} s)`);
  for (const l of s.resumo) console.log('    ' + l);
}
if (!SIM) console.log('\n(simuladores não rodaram: use --sim)');
process.exit(falhou ? 1 : 0);
