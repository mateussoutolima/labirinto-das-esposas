#!/usr/bin/env node
// Simulador do Mercado: robôs fazem as compras com as regras reais (src/mercado-regras.js).
// Mede quanto dura uma partida e quanto as manias atrasam: o Bruno esquece a lista e o Jureg
// para nos gatos. A meta é a mania ser engraçada sem decidir a partida (vitória entre 40% e 50%
// contra quem não tem mania).
//
//   node tools/mercado.js [partidas]
const R = require('../src/mercado-regras.js');

const N = Number(process.argv[2]) || 400;
const VEL = 4.5; // casas por segundo (igual ao jogo)
const PROCURA = [3, 15]; // segundos "procurando" cada produto (gente não sabe de cor onde fica)

function dist(a, b) { const p = R.caminho(a[0], a[1], b[0], b[1]); return p ? p.length - 1 : Infinity; }

// Uma pessoa do time `time` fazendo as compras da lista dele, saindo da entrada dele.
// mania: null | 'esquece' | 'gatos'. Devolve o tempo até pagar.
function comprar(part, mania, rng, time) {
  let pos = R.entradas()[R.LARGADA[time]];
  let t = 0;
  const falta = part.listas[time].slice();
  let ultimaPega = null, esqueceu = 0, proxEsquece = R.MANIAS.Bruno.aPartirDe;
  let animoAte = -1; // ânimo depois de uma mania: anda mais rápido
  let farejou = false; // gato que veio junto mostra onde está o próximo produto
  const passo = () => (t < animoAte ? 1 / (VEL * R.ANIMO.mult) : 1 / VEL);
  const gatos = mania === 'gatos' ? part.gatosPos.map((g) => ({ ...g, visto: false })) : [];
  const andar = (dest) => {
    const p = R.caminho(pos[0], pos[1], dest[0], dest[1]);
    for (let i = 1; i < p.length; i++) {
      pos = p[i]; t += passo();
      for (const g of gatos) {
        if (g.visto || !R.avista(pos[0], pos[1], g.x, g.y, R.MANIAS.Jureg.visao)) continue;
        g.visto = true;
        const viz = R.acessos(g.x, g.y).sort((a, b) => dist(pos, a) - dist(pos, b))[0];
        t += 0.6 + dist(pos, viz) / VEL + R.duracaoGato() * 0.85; // "!" + ir até o gato + conversa (alguns textos pulados)
        pos = viz;
        if (rng() < R.MANIAS.Jureg.chanceSim) farejou = true; // a esposa deixou: o gato vem junto e fareja
        else animoAte = t + R.ANIMO.dura;
        return andar(dest); // continua de onde parou
      }
    }
  };
  while (falta.length) {
    // vai até o produto mais perto da lista
    let melhor = null;
    const dd = R.distancias(pos[0], pos[1]);
    for (const id of falta) for (const o of R.ondePegar(part.prod, id)) {
      const d = dd(o.chao[0], o.chao[1]);
      if (!melhor || d < melhor.d) melhor = { d, id, o };
    }
    // o Bruno percebe que esqueceu a lista andando, assim que fica longe da última pegada (como no jogo)
    if (mania === 'esquece' && ultimaPega) {
      const p = R.caminho(pos[0], pos[1], melhor.o.chao[0], melhor.o.chao[1]);
      const eu = { mania: R.MANIAS.Bruno, semLista: false, ultimaPega, esqueceu, proxEsquece, pegos: { size: part.listas[time].length - falta.length } };
      for (let i = 1; i < p.length; i++) {
        pos = p[i]; t += passo();
        if (!R.deveEsquecer(eu, dist(pos, ultimaPega), t, part.listas[time].length)) continue;
        esqueceu++; proxEsquece = t + R.MANIAS.Bruno.intervalo;
        t += 1.5; // "Cadê a lista?!"
        andar(ultimaPega);
        animoAte = t + R.ANIMO.dura; // "agora não esqueço mais!"
        break;
      }
    }
    andar(melhor.o.chao);
    t += farejou ? 1 : PROCURA[0] + rng() * (PROCURA[1] - PROCURA[0]) + 0.5;
    farejou = false;
    falta.splice(falta.indexOf(melhor.id), 1);
    ultimaPega = pos;
  }
  let caixa = null;
  const dc = R.distancias(pos[0], pos[1]);
  for (const o of R.ondePagar()) { const d = dc(o.chao[0], o.chao[1]); if (!caixa || d < caixa.d) caixa = { d, o }; }
  andar(caixa.o.chao);
  return t + 1;
}

const rng = Math.random;
const fmt = (s) => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
console.log(`Mercado: ${N} partidas por linha (mesma loja, uma lista para cada time, sem produto em comum)\n`);
console.log('itens  sem mania   Bruno (+atraso, vence)   Jureg (+atraso, vence)   Bruno x Jureg   Time A x B (sem mania)');
for (const itens of [4, 6, 8, 10, 12]) {
  const tt = { n: 0, b: 0, j: 0 }, vit = { b: 0, j: 0, bj: 0, a: 0 };
  for (let k = 0; k < N; k++) {
    const part = R.novaPartida({ itens });
    // quem tem a mania joga num time sorteado; o adversário, no outro
    const ta = rng() < 0.5 ? 0 : 1, tb = 1 - ta;
    const n = comprar(part, null, rng, ta), n2 = comprar(part, null, rng, tb);
    const b = comprar(part, 'esquece', rng, ta), j = comprar(part, 'gatos', rng, ta);
    const jb = comprar(part, 'gatos', rng, tb);
    tt.n += n; tt.b += b; tt.j += j;
    if (b < n2) vit.b++;
    if (j < n2) vit.j++;
    if (b < jb) vit.bj++;
    if (comprar(part, null, rng, 0) < comprar(part, null, rng, 1)) vit.a++;
  }
  const m = (x) => x / N;
  console.log(`${String(itens).padStart(5)}  ${fmt(m(tt.n)).padStart(8)}   ${fmt(m(tt.b))} (+${(m(tt.b) - m(tt.n)).toFixed(0)} s, ${(vit.b / N * 100).toFixed(0)}%)`.padEnd(48) +
    `   ${fmt(m(tt.j))} (+${(m(tt.j) - m(tt.n)).toFixed(0)} s, ${(vit.j / N * 100).toFixed(0)}%)`.padEnd(28) + `   ${(vit.bj / N * 100).toFixed(0)}%`.padEnd(16) + `   ${(vit.a / N * 100).toFixed(0)}% x ${(100 - vit.a / N * 100).toFixed(0)}%`);
}
