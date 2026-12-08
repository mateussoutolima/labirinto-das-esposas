// Regras da Corrida de Kite: mapa, física, águas-vivas, rajadas e linha cortada. Sem nada de tela:
// o mesmo arquivo roda no jogo (src/modo-kite.js desenha o que acontece aqui) e no simulador
// (node tools/kite.js).
//
// A cada quadro, passo(corrida, dt, comandos) move as duas velejadoras e devolve os eventos
// (entrou numa rajada, encostou numa água-viva, teve a linha cortada, passou uma boia...).
(function (root) {
  // ---------------------------------------------------------------- mapa (desenhado à mão)
  const MAPA = {
    w: 6400, h: 4000,
    praia: 300, // faixa de areia à esquerda: não dá para velejar nela
    vento: Math.atan2(0.35, 1), // para onde o vento sopra (as pipas cortadas voam para lá)
    largada: { x: 840, y: 2000, r: 300 }, // largada e chegada
    boias: [
      { x: 2600, y: 840 },
      { x: 5500, y: 1040 },
      { x: 5700, y: 3000 },
      { x: 3000, y: 3300 },
    ],
    raioBoia: 170, // passar a até essa distância conta como contornar a boia
    pedras: [
      { x: 4100, y: 2040, r: 420, ilha: true },
      { x: 3800, y: 760, r: 80 },
      { x: 1900, y: 2840, r: 90 },
      { x: 4500, y: 3280, r: 90 },
      { x: 5050, y: 2350, r: 70 },
    ],
    // as duas partidas ficam à mesma distância da primeira boia
    partida: [{ x: 637, y: 1898 }, { x: 763, y: 2102 }],
  };

  const FIS = {
    velocidade: 240, // px/s velejando
    curva: 2.5, // rad/s
    freio: 0.5,
    acel: 2.2, // quão rápido chega na velocidade desejada (1/s)
    arrancada: { mult: 1.6, dura: 1.2, recarga: 5 },
    nado: 85,
    amarrar: 6, // toques de A para amarrar a pipa
    corte: { alcance: 170, recarga: 15, voo: 700, dura: 1.2 },
    aguaViva: { raio: 34, mult: 0.5, dura: 2.5, imune: 3 },
    rajada: { raio: 280, forca: 0.55, deriva: 45 },
    batida: 0.3, // velocidade que sobra ao bater numa pedra
  };

  // sorteio com semente (as duas metades da tela veem o mesmo mar)
  function rngDe(seed) {
    let s = seed >>> 0 || 1;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }

  const pontosDaVolta = () => MAPA.boias.concat([MAPA.largada]);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // distância de p até o segmento a-b
  function distSeg(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }

  function dentroDePedra(p, folga) {
    return MAPA.pedras.some((r) => dist(p, r) < r.r + (folga || 0));
  }
  function naAgua(p, folga) {
    folga = folga || 0;
    return p.x > MAPA.praia + folga && p.x < MAPA.w - folga && p.y > folga && p.y < MAPA.h - folga && !dentroDePedra(p, folga);
  }

  // águas-vivas perto do caminho (senão ninguém encontra) e longe das boias
  function sortearAguasVivas(rng, n) {
    const pts = [MAPA.largada].concat(pontosDaVolta());
    const out = [];
    let tent = 0;
    while (out.length < n && tent++ < 5000) {
      const p = { x: MAPA.praia + 200 + rng() * (MAPA.w - MAPA.praia - 400), y: 200 + rng() * (MAPA.h - 400) };
      if (!naAgua(p, 80)) continue;
      if (pts.some((q) => dist(p, q) < 380)) continue;
      let perto = Infinity;
      for (let i = 0; i < pts.length - 1; i++) perto = Math.min(perto, distSeg(p, pts[i], pts[i + 1]));
      if (perto > 450) continue;
      if (out.some((q) => dist(p, q) < 220)) continue;
      out.push({ x: p.x, y: p.y, cx: p.x, cy: p.y, fase: rng() * Math.PI * 2 });
    }
    return out;
  }

  function sortearRajadas(rng, n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const ang = rng() * Math.PI * 2;
      out.push({ x: MAPA.praia + rng() * (MAPA.w - MAPA.praia), y: rng() * MAPA.h, dx: Math.cos(ang), dy: Math.sin(ang), ang });
    }
    return out;
  }

  function novaCorrida(opts) {
    const seed = opts.semente || Math.floor(Math.random() * 1e9);
    const rng = rngDe(seed);
    const alvo0 = MAPA.boias[0];
    return {
      seed, voltas: opts.voltas || 3, t: 0, vencedor: null,
      aguasVivas: sortearAguasVivas(rng, opts.aguasVivas == null ? 18 : opts.aguasVivas),
      rajadas: sortearRajadas(rng, opts.rajadas == null ? 9 : opts.rajadas),
      kites: [0, 1].map((k) => {
        const p = MAPA.partida[k];
        return {
          x: p.x, y: p.y, ang: Math.atan2(alvo0.y - p.y, alvo0.x - p.x), vel: 0,
          estado: 'velejando', // velejando | nadando | amarrando
          pipa: null, // { x, y, de: {x,y}, t } quando a linha foi cortada
          amarra: 0,
          volta: 0, ponto: 0, // próxima boia (índice em pontosDaVolta)
          arrancada: 0, recArrancada: 0, recCorte: 0,
          lento: 0, imune: 0, rajada: 0, // rajada: -1..1 (contra..a favor) no quadro atual
          chegou: null,
        };
      }),
    };
  }

  // onde fica a pipa (no ar, a favor do vento) de quem está velejando
  function posPipa(k, t) {
    const a = MAPA.vento + Math.sin(t * 1.3 + k.x * 0.001) * 0.35;
    return { x: k.x + Math.cos(a) * 90, y: k.y + Math.sin(a) * 90 };
  }

  function progresso(k) {
    const pts = pontosDaVolta();
    const alvo = pts[k.ponto];
    const antes = k.ponto === 0 ? MAPA.largada : pts[k.ponto - 1];
    const seg = dist(antes, alvo) || 1;
    return k.volta * pts.length + k.ponto + Math.max(0, 1 - dist(k, alvo) / seg);
  }

  // cmd: { esq, dir, freio, a (tocou), b (tocou) }
  function passo(c, dt, cmds) {
    const ev = [];
    c.t += dt;
    // águas-vivas balançam devagar; rajadas andam e dão a volta no mapa
    for (const j of c.aguasVivas) {
      j.x = j.cx + Math.cos(c.t * 0.5 + j.fase) * 40;
      j.y = j.cy + Math.sin(c.t * 0.7 + j.fase) * 30;
    }
    for (const r of c.rajadas) {
      r.x += r.dx * FIS.rajada.deriva * dt; r.y += r.dy * FIS.rajada.deriva * dt;
      if (r.x < MAPA.praia - FIS.rajada.raio) r.x = MAPA.w + FIS.rajada.raio; else if (r.x > MAPA.w + FIS.rajada.raio) r.x = MAPA.praia - FIS.rajada.raio;
      if (r.y < -FIS.rajada.raio) r.y = MAPA.h + FIS.rajada.raio; else if (r.y > MAPA.h + FIS.rajada.raio) r.y = -FIS.rajada.raio;
    }
    c.kites.forEach((k, i) => moverUm(c, k, i, dt, cmds[i] || {}, ev));
    // a pipa cortada voa com o vento e cai na água
    for (const [i, k] of c.kites.entries()) {
      if (k.pipa && k.pipa.t < FIS.corte.dura) {
        k.pipa.t = Math.min(FIS.corte.dura, k.pipa.t + dt);
        if (k.pipa.t >= FIS.corte.dura) ev.push({ t: 'pipaCaiu', k: i });
      }
    }
    return ev;
  }

  function moverUm(c, k, i, dt, cmd, ev) {
    const outro = c.kites[1 - i];
    k.recArrancada = Math.max(0, k.recArrancada - dt);
    k.recCorte = Math.max(0, k.recCorte - dt);
    k.arrancada = Math.max(0, k.arrancada - dt);
    k.lento = Math.max(0, k.lento - dt);
    k.imune = Math.max(0, k.imune - dt);
    if (k.chegou != null) { k.vel *= Math.max(0, 1 - dt * 2); andar(k, dt); return; }

    // virar
    const giro = (cmd.esq ? -1 : 0) + (cmd.dir ? 1 : 0);
    k.ang += giro * FIS.curva * dt * (k.estado === 'velejando' ? 1 : 1.3);

    if (k.estado === 'amarrando') {
      k.vel = 0;
      if (cmd.a) {
        k.amarra++;
        ev.push({ t: 'amarra', k: i, n: k.amarra, de: FIS.amarrar });
        if (k.amarra >= FIS.amarrar) {
          k.estado = 'velejando'; k.pipa = null; k.amarra = 0;
          ev.push({ t: 'amarrou', k: i });
        }
      }
      return;
    }

    let alvo;
    if (k.estado === 'nadando') {
      alvo = FIS.nado * (k.lento > 0 ? FIS.aguaViva.mult : 1);
      const p = pipaNaAgua(k);
      if (p && k.pipa.t >= FIS.corte.dura && dist(k, p) < 40) {
        k.estado = 'amarrando'; k.amarra = 0; k.vel = 0;
        ev.push({ t: 'achouPipa', k: i });
        return;
      }
    } else {
      // arrancada (A)
      if (cmd.a && k.recArrancada <= 0) {
        k.arrancada = FIS.arrancada.dura; k.recArrancada = FIS.arrancada.recarga;
        ev.push({ t: 'arrancada', k: i });
      }
      // cortar a linha da rival (B)
      if (cmd.b) {
        if (k.recCorte > 0) ev.push({ t: 'corteRecarga', k: i, falta: k.recCorte });
        else if (outro.estado === 'velejando' && outro.chegou == null && dist(k, outro) < FIS.corte.alcance) cortar(c, k, i, outro, ev);
        else ev.push({ t: 'corteLonge', k: i });
      }
      // rajada: a favor acelera, contra freia
      let raj = 0;
      for (const r of c.rajadas) {
        if (Math.hypot(k.x - r.x, k.y - r.y) < FIS.rajada.raio) { raj = Math.cos(k.ang) * r.dx + Math.sin(k.ang) * r.dy; break; }
      }
      if ((raj > 0.3) !== (k.rajada > 0.3) && raj > 0.3) ev.push({ t: 'rajada', k: i, favor: true });
      if ((raj < -0.3) !== (k.rajada < -0.3) && raj < -0.3) ev.push({ t: 'rajada', k: i, favor: false });
      k.rajada = raj;
      alvo = FIS.velocidade * (1 + FIS.rajada.forca * raj) * (k.arrancada > 0 ? FIS.arrancada.mult : 1) *
        (cmd.freio ? FIS.freio : 1) * (k.lento > 0 ? FIS.aguaViva.mult : 1);
    }
    k.vel += (alvo - k.vel) * Math.min(1, FIS.acel * dt);
    andar(k, dt, ev, i);

    // águas-vivas
    if (k.imune <= 0) {
      for (const j of c.aguasVivas) {
        if (Math.hypot(k.x - j.x, k.y - j.y) < FIS.aguaViva.raio + 14) {
          k.lento = FIS.aguaViva.dura; k.imune = FIS.aguaViva.imune;
          ev.push({ t: 'aguaViva', k: i });
          break;
        }
      }
    }

    // boias e chegada (só velejando)
    if (k.estado === 'velejando') {
      const pts = pontosDaVolta();
      const p = pts[k.ponto];
      const ultimo = k.ponto === pts.length - 1;
      if (dist(k, p) < (ultimo ? MAPA.largada.r : MAPA.raioBoia)) {
        if (ultimo) {
          k.volta++; k.ponto = 0;
          if (k.volta >= c.voltas) {
            k.chegou = c.t;
            ev.push({ t: 'chegou', k: i });
            if (c.vencedor == null) c.vencedor = i;
          } else ev.push({ t: 'volta', k: i, volta: k.volta });
        } else {
          k.ponto++;
          ev.push({ t: 'boia', k: i, boia: k.ponto });
        }
      }
    }
  }

  function andar(k, dt, ev, i) {
    const nx = k.x + Math.cos(k.ang) * k.vel * dt, ny = k.y + Math.sin(k.ang) * k.vel * dt;
    k.x = Math.max(MAPA.praia + 20, Math.min(MAPA.w - 20, nx));
    k.y = Math.max(20, Math.min(MAPA.h - 20, ny));
    for (const r of MAPA.pedras) {
      const d = Math.hypot(k.x - r.x, k.y - r.y), min = r.r + 18;
      if (d < min) {
        const ux = (k.x - r.x) / (d || 1), uy = (k.y - r.y) / (d || 1);
        k.x = r.x + ux * min; k.y = r.y + uy * min;
        if (k.vel > 60 && ev) ev.push({ t: 'bateu', k: i, ilha: !!r.ilha });
        k.vel *= FIS.batida;
      }
    }
  }

  function cortar(c, k, i, outro, ev) {
    k.recCorte = FIS.corte.recarga;
    const de = posPipa(outro, c.t);
    // a pipa voa com o vento; se cair fora da água, chega mais perto até achar água
    let d = FIS.corte.voo, p;
    do {
      p = { x: de.x + Math.cos(MAPA.vento) * d, y: de.y + Math.sin(MAPA.vento) * d };
      d -= 40;
    } while (!naAgua(p, 60) && d > 0);
    if (!naAgua(p, 60)) p = { x: outro.x, y: outro.y };
    outro.pipa = { de, x: p.x, y: p.y, t: 0 };
    outro.estado = 'nadando';
    outro.arrancada = 0;
    outro.vel *= 0.3;
    ev.push({ t: 'cortou', k: i, alvo: 1 - i });
  }

  // onde a pipa está agora (voando ou já na água)
  function pipaNaAgua(k) {
    if (!k.pipa) return null;
    const f = Math.min(1, k.pipa.t / FIS.corte.dura);
    return { x: k.pipa.de.x + (k.pipa.x - k.pipa.de.x) * f, y: k.pipa.de.y + (k.pipa.y - k.pipa.de.y) * f, noAr: f < 1, f };
  }

  // posição na corrida: 0 = primeiro
  function posicao(c, i) {
    const [a, b] = c.kites;
    if (a.chegou != null || b.chegou != null) {
      const ca = a.chegou == null ? Infinity : a.chegou, cb = b.chegou == null ? Infinity : b.chegou;
      return (i === 0 ? ca <= cb : cb < ca) ? 0 : 1;
    }
    const pa = progresso(a), pb = progresso(b);
    return (i === 0 ? pa >= pb : pb > pa) ? 0 : 1;
  }

  const api = { MAPA, FIS, novaCorrida, passo, posPipa, pipaNaAgua, posicao, progresso, pontosDaVolta, naAgua, distSeg, dist };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KiteRegras = api;
})(typeof window !== 'undefined' ? window : globalThis);
