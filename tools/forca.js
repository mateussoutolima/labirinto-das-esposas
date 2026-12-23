#!/usr/bin/env node
// Mede as divisões dos maridos em dois times do mesmo tamanho: roda o tools/duracao.js para cada uma e
// grava em src/times-medida.js a porcentagem de vitórias do time 1, que o sorteio parelho (src/times.js)
// usa. Refaça ao mudar uma jornada, um obstáculo ou as ajudas (o tools/times.js avisa quando a medida
// ficou velha). Com 7 maridos são 70 divisões: uns 12 minutos em 4 núcleos.
//
//   node tools/forca.js [partidas] [partidas do refino]     padrão 200 600: o refino repete as que ficaram
//                                                           até 10 pontos de 50%
//   node tools/forca.js --refinar [partidas]                só o refino, sobre a medida que já existe
const { execFile } = require('child_process'), path = require('path'), os = require('os'), fs = require('fs'), vm = require('vm');
const RAIZ = path.join(__dirname, '..'), SAIDA = path.join(RAIZ, 'src', 'times-medida.js');
const soRefino = process.argv.includes('--refinar'), nums = process.argv.slice(2).map(Number).filter(Boolean);
const N1 = soRefino ? 0 : nums[0] || 200, N2 = (soRefino ? nums[0] : nums[1]) || 600;
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
for (const m of html.matchAll(/<script src="(config\.js|maridos\/[^"]+|src\/maze\.js)"/g)) vm.runInContext(fs.readFileSync(path.join(RAIZ, m[1]), 'utf8'), ctx);
const { CONFIG, Maze } = ctx, nomes = CONFIG.noivos.map((n) => n.nome), n = nomes.length, k = Math.floor(n / 2);
// o que muda o resultado: jornadas, obstáculos, regras e ajudas (o visual não conta)
const assinatura = () => {
  const s = JSON.stringify([CONFIG.noivos.map((x) => [x.nome, x.aventura, x.obstaculo, x.premio, x.premioReal]), CONFIG.regras, CONFIG.magos, CONFIG.perguntas, Maze.AJUDA])
    + fs.readFileSync(path.join(RAIZ, 'src', 'maze.js'), 'utf8').replace(/\/\/.*$/gm, '').replace(/\s+/g, ''); // e o gerador
  let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(16);
};
const divisoes = () => { // a primeira escolhida é sempre do time 1 (trocar os lados dá o espelho)
  const saida = [], monta = (e) => {
    if (e.length < n) { for (const v of [1, 2, 0]) monta(e.concat(v)); return; }
    if (e.filter((v) => v === 1).length === k && e.filter((v) => v === 2).length === k && e.find((v) => v) === 1) saida.push(e.join(''));
  };
  monta([]); return saida;
};
const roda = (d, partidas) => new Promise((ok, erro) => execFile('node', [path.join(__dirname, 'duracao.js'), '--times=' + d.split('').join(',')], { env: Object.assign({}, process.env, { PARTIDAS: String(partidas) }) }, (er, out) => {
  const m = /vitórias: time 1 ([\d.]+)%/.exec(out || '');
  if (er || !m) erro(er || new Error('saída inesperada do duracao.js')); else ok(Number(m[1]));
}));
async function medir(lista, partidas, vitorias) {
  const fila = lista.slice();
  await Promise.all(Array.from({ length: Math.max(1, Math.floor(os.cpus().length / 2)) }, async () => { while (fila.length) { const d = fila.shift(); vitorias[d] = await roda(d, partidas); } }));
  console.log(`${lista.length} divisões, ${partidas} partidas cada (ruído de ±${(50 / Math.sqrt(partidas)).toFixed(1)} pontos)`);
}
function gravar(vitorias) {
  const itens = Object.keys(vitorias).sort().map((d) => `'${d}': ${vitorias[d]}`), linhas = [];
  for (let i = 0; i < itens.length; i += 8) linhas.push('    ' + itens.slice(i, i + 8).join(', ') + ',');
  fs.writeFileSync(SAIDA, `// Gerado por tools/forca.js: não edite. Vitórias do time 1 (%) no Labirinto simulado, por divisão: o time
// de cada marido na ordem de CONFIG.noivos (0 = fora). O espelho (times trocados) vale 100 menos isso.
window.TimesMedida = {
  nomes: ${JSON.stringify(nomes)},
  assinatura: '${assinatura()}',
  vitorias: {
${linhas.join('\n')}
  },
};
`);
}
module.exports = { assinatura };
if (require.main === module) (async () => {
  let vitorias = {};
  if (soRefino) { vm.runInContext(fs.readFileSync(SAIDA, 'utf8'), ctx); vitorias = Object.assign({}, ctx.TimesMedida.vitorias); } else { await medir(divisoes(), N1, vitorias); gravar(vitorias); }
  await medir(Object.keys(vitorias).filter((d) => Math.abs(vitorias[d] - 50) <= 10), N2, vitorias);
  gravar(vitorias);
  const v = Object.values(vitorias);
  console.log(`vitória do time 1: de ${Math.min(...v)}% a ${Math.max(...v)}%; ${v.filter((x) => Math.abs(x - 50) <= 5).length} divisões até 5 pontos de 50%`);
})().catch((e) => { console.error(e.message); process.exit(1); });
