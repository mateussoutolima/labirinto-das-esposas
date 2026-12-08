// Confere as jornadas dos maridos (maridos/*.js) antes de abrir o jogo: erros de digitação,
// resposta certa fora das opções, desenho ou foto que não existe, nome repetido...
//
// Rodar:  node tools/checar.js            (todos os maridos)
//         node tools/checar.js Bruno      (só um)
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const only = (process.argv[2] || '').trim().toLowerCase();
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1])
  .filter((s) => s === 'config.js' || s.startsWith('maridos/') || s === 'src/maze.js');

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext('var marido = (m) => window.marido(m);', ctx);
let ok = true;
const bad = (who, msg) => { ok = false; console.log(`✗ ${who}: ${msg}`); };
for (const s of scripts) {
  const file = path.join(ROOT, s);
  if (!fs.existsSync(file)) { bad(s, 'arquivo não encontrado (está no index.html mas não existe)'); continue; }
  const before = ctx.window.CONFIG ? ctx.window.CONFIG.noivos.length : 0;
  try {
    vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: s });
  } catch (e) {
    const where = (e.stack || '').split('\n').find((l) => l.includes(s)) || '';
    bad(s, `o arquivo tem um erro de escrita (${e.message}) ${where.trim()}` +
      '\n    dica: confira vírgulas no fim das linhas, aspas fechadas e { } [ ] em pares');
    continue;
  }
  if (s.startsWith('maridos/')) {
    const added = ctx.window.CONFIG.noivos.slice(before);
    added.forEach((n) => { n.__arquivo = s; });
  }
}
const { CONFIG } = ctx.window;
if (!CONFIG) { console.log('✗ config.js não carregou'); process.exit(1); }

const asset = (f) => fs.existsSync(path.join(ROOT, 'assets', f));
// o que cabe na tela (mesmos limites do roteiro): passar disso corta o texto na caixa
const LIMITE = { nome: 14, fala: 100, pergunta: 90, opcao: 24, reacao: 90, frase: 90 };
const len = (s) => [...String(s || '')].length;
const names = new Map();
const PREMIOS = ['tocha', 'picareta', 'bussola'];
for (const n of CONFIG.noivos) {
  const who = `${n.nome} (${n.__arquivo})`;
  if (only && n.nome.trim().toLowerCase() !== only) continue;
  const key = n.nome.trim().toLowerCase();
  if (names.has(key)) bad(who, `o nome "${n.nome}" já é usado em ${names.get(key)}`);
  names.set(key, n.__arquivo);
  if (len(n.nome) > LIMITE.nome) bad(who, `nome com ${len(n.nome)} letras (máximo ${LIMITE.nome})`);
  if (n.time != null && n.time !== '' && ![0, 1, 2].includes(Number(n.time))) bad(who, `time: ${JSON.stringify(n.time)} — use 1, 2, 0 (fora do labirinto) ou apague a linha (= os dois times)`);
  if (!n.visual && typeof n.boneco === 'string' && n.boneco && !asset(`noivo_${n.boneco}_mundo.png`)) bad(who, `boneco: '${n.boneco}' não tem desenho (falta assets/noivo_${n.boneco}_mundo.png). Use um número de 1 a 6 enquanto o desenho não fica pronto`);
  if (!n.visual && typeof n.boneco === 'number' && (n.boneco < 1 || n.boneco > 6)) bad(who, `boneco: ${n.boneco} — os bonecos prontos vão de 1 a 6`);
  if (n.foto && !fs.existsSync(path.join(ROOT, n.foto))) bad(who, `foto: '${n.foto}' não existe`);
  if (!n.premio) bad(who, "falta o prêmio (premio: 'tocha', 'picareta', 'bussola' ou um texto)");
  else if (typeof n.premio !== 'string') bad(who, 'premio precisa ser um texto entre aspas');
  if (!Array.isArray(n.aventura) || !n.aventura.length) bad(who, 'a aventura está vazia');
  (n.aventura || []).forEach((st, i) => {
    const at = `passo ${i + 1} da aventura`;
    const longo = (s, max, o) => { if (len(s) > max) bad(who, `${at}: ${o} com ${len(s)} letras (máximo ${max}): "${String(s).slice(0, 40)}..."`); };
    if (typeof st === 'string') { if (!st.trim()) bad(who, `${at}: texto vazio`); longo(st, LIMITE.fala, 'fala'); return; }
    if (!st || typeof st !== 'object') { bad(who, `${at}: não entendi este passo`); return; }
    if (st.luta) return;
    if (st.narrador != null) { if (!String(st.narrador).trim()) bad(who, `${at}: narração vazia`); longo(st.narrador, LIMITE.fala, 'narração'); return; }
    if (st.pergunta) {
      const opts = st.opcoes || ['SIM', 'NÃO'];
      longo(st.pergunta, LIMITE.pergunta, 'pergunta');
      (st.opcoes || []).forEach((o) => longo(o, LIMITE.opcao, 'alternativa'));
      longo(st.acertou, LIMITE.reacao, 'reação de acerto');
      longo(st.errou, LIMITE.reacao, 'reação de erro');
      if (st.opcoes && (!Array.isArray(st.opcoes) || st.opcoes.length < 2 || st.opcoes.length > 4)) bad(who, `${at}: "opcoes" precisa ter de 2 a 4 alternativas`);
      if (!Number.isInteger(st.certa) || st.certa < 1 || st.certa > opts.length) {
        bad(who, `${at} ("${st.pergunta.slice(0, 40)}"): certa: ${JSON.stringify(st.certa)} — tem que ser um número de 1 a ${opts.length}` + (st.opcoes ? '' : ' (1 = SIM, 2 = NÃO)'));
      }
      return;
    }
    bad(who, `${at}: não é fala, narrador, pergunta nem luta (${JSON.stringify(st).slice(0, 60)})`);
  });
  for (const f of n.frasesDaEsposa || []) if (len(f) > LIMITE.frase) bad(who, `frase da esposa com ${len(f)} letras (máximo ${LIMITE.frase}): "${f.slice(0, 40)}..."`);
  if (n.obstaculo) {
    const o = n.obstaculo;
    if (!o.imagem || !asset(o.imagem + '.png')) bad(who, `obstáculo: imagem '${o.imagem}' não existe em assets/ (use 'louca' ou 'toalha', ou rode o desenho novo)`);
    if (!Array.isArray(o.bloqueado) || !o.bloqueado.length) bad(who, 'obstáculo: falta "bloqueado" (o que aparece quando o time chega sem o marido)');
    for (const b of o.buscar || []) {
      if (!b.nome) bad(who, 'obstáculo: cada item de "buscar" precisa de um nome');
      if (!b.imagem || !asset(b.imagem + '.png')) bad(who, `obstáculo: imagem '${b.imagem}' de "buscar" não existe em assets/`);
    }
    if (!Array.isArray(o.resolve) || !o.resolve.length) bad(who, 'obstáculo: falta "resolve" (o que acontece quando ele está junto)');
  }
  if (ok || only) console.log(`✓ ${who}: ${(n.aventura || []).length} passos` + (Number(n.time) === 0 && n.time !== '' && n.time != null ? ', fora do labirinto (entra se escalado)' : n.time ? `, time ${n.time}` : ', nos dois times') + (n.obstaculo ? `, obstáculo ${n.obstaculo.imagem}` : ''));
}
if (only && !names.has(only)) bad(only, 'nenhum marido ativo com esse nome (confira o nome e se está ativo: true)');
for (const t of [1, 2]) {
  const list = CONFIG.noivos.filter((n) => ctx.window.Maze.groomInTeam(n, t - 1)).map((n) => n.nome);
  if (!only) console.log(`time ${t}: ${list.length} maridos — ${list.join(', ')}`);
}
const fora = CONFIG.noivos.filter((n) => !ctx.window.Maze.groomInTeam(n, 0) && !ctx.window.Maze.groomInTeam(n, 1)).map((n) => n.nome);
if (!only && fora.length) console.log(`fora (padrão; dá para escalar antes da partida): ${fora.join(', ')}`);
console.log(ok ? '\nTudo certo!' : '\nArrume os itens com ✗ e rode de novo.');
process.exit(ok ? 0 : 1);
