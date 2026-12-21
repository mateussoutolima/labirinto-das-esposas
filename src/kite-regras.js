// Regras da Corrida de Kite: mapa, paredões, física, águas-vivas, rajadas e linha cortada. Sem nada de tela:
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
    // a pista é um corredor em volta do caminho das boias (largada → 1 → 2 → 3 → 4 → chegada),
    // fechado por paredões de pedra, como as rotas do Pokémon: ninguém se perde no mar aberto.
    // Ela vai até essa distância do caminho (o corredor tem o dobro de largura).
    pista: 480,
    pedras: [
      { x: 4100, y: 2040, r: 420, ilha: true },
      { x: 3800, y: 760, r: 80 },
      { x: 1900, y: 2840, r: 90 },
      { x: 4500, y: 3280, r: 90 },
      { x: 5410, y: 2300, r: 70 },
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
    // max: tesouradas que acertam por corrida. soAtras: só quem está atrás corta (um recurso para quem
    // perde, que ela decide quando usar; a líder não tem como tirar a rival da corrida). retaFinal:
    // ninguém corta a líder no último trecho da última volta (rumo à chegada): nadar e amarrar leva uns
    // 10 s, e um corte ali decidia a corrida na linha, como o casco azul do Mario Kart.
    corte: { alcance: 110, recarga: 15, voo: 700, dura: 1.2, max: 2, soAtras: true, retaFinal: true, largada: true },
    // as águas-vivas vão devagar atrás de quem passa perto (bem mais devagar que a prancha: dá para
    // fugir) e, sem ninguém por perto, voltam para casa. Depois de queimar alguém, descansam.
    aguaViva: { raio: 34, mult: 0.5, dura: 2.5, imune: 3, caca: { raio: 380, vel: 55, volta: 25, coleira: 700 } },
    rajada: { raio: 280, forca: 0.55, deriva: 45 },
    batida: 0.3, // velocidade que sobra ao bater de frente numa pedra ou no paredão
    raspar: 2.5, // de lado, o paredão só freia um pouco (por segundo), para ninguém ficar preso nele
  };

  // sorteio com semente (as duas metades da tela veem o mesmo mar)
  function rngDe(seed) {
    let s = seed >>> 0 || 1;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }

  const pontosDaVolta = () => MAPA.boias.concat([MAPA.largada]);
  const trilho = () => [MAPA.largada].concat(pontosDaVolta()); // o caminho fechado no meio da pista
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // distância de p até o segmento a-b
  function distSeg(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }

  let TRILHO = null; // o mapa é fixo: guarda o caminho na primeira consulta
  // ponto do caminho das boias mais perto de p, e a distância até ele
  function pertoDaPista(p) {
    const L = TRILHO || (TRILHO = trilho());
    let best = { d: Infinity, x: 0, y: 0 };
    for (let i = 0; i < L.length - 1; i++) {
      const a = L[i], b = L[i + 1], dx = b.x - a.x, dy = b.y - a.y;
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
      const x = a.x + t * dx, y = a.y + t * dy, d = Math.hypot(p.x - x, p.y - y);
      if (d < best.d) best = { d, x, y };
    }
    return best;
  }
  const naPista = (p, folga) => pertoDaPista(p).d < MAPA.pista - (folga || 0);
  // traz p para dentro da pista (até a folga do paredão), na direção do caminho
  function paraDentro(p, folga) {
    const q = pertoDaPista(p), lim = MAPA.pista - folga;
    if (q.d <= lim) return { x: p.x, y: p.y };
    return { x: q.x + (p.x - q.x) / q.d * lim, y: q.y + (p.y - q.y) / q.d * lim };
  }

  function dentroDePedra(p, folga) {
    return MAPA.pedras.some((r) => dist(p, r) < r.r + (folga || 0));
  }
  function naAgua(p, folga) {
    folga = folga || 0;
    return p.x > MAPA.praia + folga && p.x < MAPA.w - folga && p.y > folga && p.y < MAPA.h - folga &&
      naPista(p, folga) && !dentroDePedra(p, folga);
  }

  // pedras dos paredões, só para desenhar (a batida é calculada pela distância ao caminho, o que não
  // deixa ninguém atravessar). Duas fileiras em volta do corredor; sempre as mesmas.
  // A tela desenha cada uma com meia largura de r * arteParede; o centro fica a pista + essa meia
  // largura do caminho, para a beira de dentro cair bem no limite da pista. A velejadora para com o
  // centro 18 px antes (andar), o que é o tamanho do corpo dela: encosta na pedra que se vê. Antes o
  // centro ficava a pista + 0,6r e a pedra cobria uns 0,55r (25 a 40 px) de água navegável.
  MAPA.arteParede = 1.15;
  // o centro fica a pista + r (e não + 1,15r): com a meia largura inteira, os arcos entre pedras vizinhas
  // deixavam recortes de mar na beira da pista (34% da faixa junto dela). Assim a pedra entra uns 0,15r
  // (7 a 10 px) na pista, menos que o corpo da velejadora: ela encosta na pedra
  MAPA.centroParede = 1;
  function gerarParedes() {
    const rng = rngDe(20261208);
    const L = trilho(), cand = [];
    const pedra = (x, y, off, r) => cand.push({ x, y, r, off });
    for (let fila = 0; fila < 2; fila++) {
      for (let i = 0; i < L.length - 1; i++) {
        const a = L[i], b = L[i + 1], len = dist(a, b), ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
        for (let s = 0; s <= len; s += 58) {
          for (const lado of [-1, 1]) {
            const r = 44 + rng() * 26, off = MAPA.pista + r * MAPA.centroParede + fila * 80;
            pedra(a.x + ux * s - uy * lado * off, a.y + uy * s + ux * lado * off, off, r);
          }
        }
      }
      // a curva por fora de cada boia
      for (const v of L.slice(1)) {
        for (let a = 0; a < Math.PI * 2; a += 0.1) {
          const r = 44 + rng() * 26, off = MAPA.pista + r * MAPA.centroParede + fila * 80;
          pedra(v.x + Math.cos(a) * off, v.y + Math.sin(a) * off, off, r);
        }
      }
    }
    const out = [];
    for (const p of cand) {
      if (pertoDaPista(p).d < p.off - 3) continue; // invadiria o corredor
      if (p.x < MAPA.praia - 20 || p.x > MAPA.w + 40 || p.y < -40 || p.y > MAPA.h + 40) continue;
      // pedras bem juntas (0,4 da soma dos raios): com 0,62 sobravam recortes de água entre elas na beira da pista
      if (out.some((q) => dist(p, q) < (p.r + q.r) * 0.4)) continue;
      out.push({ x: Math.round(p.x), y: Math.round(p.y), r: Math.round(p.r), v: Math.floor(rng() * 4) });
    }
    return out;
  }

  // um ponto qualquer da pista, a até `perto` do caminho
  function pontoNaPista(rng, perto, folga) {
    for (let tent = 0; tent < 500; tent++) {
      const p = { x: MAPA.praia + rng() * (MAPA.w - MAPA.praia), y: rng() * MAPA.h };
      if (naAgua(p, folga) && pertoDaPista(p).d < perto) return p;
    }
    return { x: MAPA.largada.x, y: MAPA.largada.y };
  }

  // águas-vivas perto do caminho (senão ninguém encontra) e longe das boias e da largada
  function sortearAguasVivas(rng, n) {
    const pts = trilho();
    const out = [];
    let tent = 0;
    while (out.length < n && tent++ < 5000) {
      const p = pontoNaPista(rng, 300, 90);
      if (pts.some((q) => dist(p, q) < 380)) continue;
      if (out.some((q) => dist(p, q) < 260)) continue;
      out.push({ x: p.x, y: p.y, cx: p.x, cy: p.y, bx: p.x, by: p.y, fase: rng() * Math.PI * 2, caca: -1, descanso: 0 });
    }
    return out;
  }

  // rajadas nascem em qualquer ponto da pista, cada uma soprando para um lado
  function novaRajada(rng, t) {
    const p = pontoNaPista(rng, MAPA.pista, 0), ang = rng() * Math.PI * 2;
    return { x: p.x, y: p.y, dx: Math.cos(ang), dy: Math.sin(ang), ang, nasce: t };
  }
  function sortearRajadas(rng, n) {
    const out = [];
    for (let i = 0; i < n; i++) out.push(novaRajada(rng, -10));
    return out;
  }

  function novaCorrida(opts) {
    const seed = opts.semente || Math.floor(Math.random() * 1e9);
    const rng = rngDe(seed);
    const alvo0 = MAPA.boias[0];
    return {
      seed, rng, voltas: opts.voltas || 3, t: 0, vencedor: null,
      aguasVivas: sortearAguasVivas(rng, opts.aguasVivas == null ? 20 : opts.aguasVivas),
      rajadas: sortearRajadas(rng, opts.rajadas == null ? 8 : opts.rajadas),
      kites: [0, 1].map((k) => {
        const p = MAPA.partida[k];
        return {
          x: p.x, y: p.y, ang: Math.atan2(alvo0.y - p.y, alvo0.x - p.x), vel: 0,
          estado: 'velejando', // velejando | nadando | amarrando
          pipa: null, // { x, y, de: {x,y}, t } quando a linha foi cortada
          amarra: 0,
          volta: 0, ponto: 0, // próxima boia (índice em pontosDaVolta)
          arrancada: 0, recArrancada: 0, recCorte: 0, cortes: FIS.corte.max,
          lento: 0, imune: 0, rajada: 0, // rajada: -1..1 (contra..a favor) no quadro atual
          raspando: false, // encostada no paredão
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
    moverAguasVivas(c, dt, ev);
    // rajadas andam; a que sai da pista some e nasce em outro ponto dela
    for (const [n, r] of c.rajadas.entries()) {
      r.x += r.dx * FIS.rajada.deriva * dt; r.y += r.dy * FIS.rajada.deriva * dt;
      if (pertoDaPista(r).d > MAPA.pista + 80) c.rajadas[n] = novaRajada(c.rng, c.t);
    }
    for (const k of c.kites) {
      k.recArrancada = Math.max(0, k.recArrancada - dt);
      k.recCorte = Math.max(0, k.recCorte - dt);
      k.arrancada = Math.max(0, k.arrancada - dt);
      k.lento = Math.max(0, k.lento - dt);
      k.imune = Math.max(0, k.imune - dt);
    }
    // tesouradas: as duas são decididas com o estado do começo do quadro e só depois aplicadas. Antes,
    // a do índice 0 vinha primeiro e, se as duas apertavam B juntas, só ela cortava (o Time A levava).
    const corta = c.kites.map((k, i) => querCortar(c, k, i, cmds[i] || {}, ev));
    corta.forEach((sim, i) => { if (sim) cortar(c, c.kites[i], i, c.kites[1 - i], ev); });
    c.kites.forEach((k, i) => moverUm(c, k, i, dt, cmds[i] || {}, ev));
    // chegada: vence o menor tempo exato (com a fração do quadro em que cruzou a linha, como um
    // photo finish), não quem o laço processou primeiro. Tempos idênticos: empate (vencedor -1).
    if (c.vencedor == null) {
      const ch = c.kites.map((k, i) => i).filter((i) => c.kites[i].chegou != null);
      if (ch.length === 2 && c.kites[0].chegou === c.kites[1].chegou) { c.vencedor = -1; ev.push({ t: 'empate' }); }
      else if (ch.length) c.vencedor = ch.reduce((a, b) => (c.kites[b].chegou < c.kites[a].chegou ? b : a));
    }
    // a pipa cortada voa com o vento e cai na água
    for (const [i, k] of c.kites.entries()) {
      if (k.pipa && k.pipa.t < FIS.corte.dura) {
        k.pipa.t = Math.min(FIS.corte.dura, k.pipa.t + dt);
        if (k.pipa.t >= FIS.corte.dura) ev.push({ t: 'pipaCaiu', k: i });
      }
    }
    return ev;
  }

  // águas-vivas balançam em volta de uma base; a base vai devagar atrás da velejadora mais perto
  // (sem sair de uma coleira em volta de casa) e, sem ninguém por perto, volta para casa
  function moverAguasVivas(c, dt, ev) {
    const C = FIS.aguaViva.caca;
    for (const j of c.aguasVivas) {
      j.descanso = Math.max(0, j.descanso - dt);
      let alvo = -1, perto = C.raio;
      if (j.descanso <= 0) {
        c.kites.forEach((k, i) => {
          if (k.chegou != null || k.estado === 'amarrando' || k.imune > 0) return;
          // quem já está sendo seguida precisa se afastar mais para a água-viva desistir
          const d = Math.hypot(k.x - j.bx, k.y - j.by) - (i === j.caca ? C.raio * 0.4 : 0);
          if (d < perto && Math.hypot(k.x - j.cx, k.y - j.cy) < C.coleira) { perto = d; alvo = i; }
        });
      }
      const para = alvo >= 0 ? c.kites[alvo] : { x: j.cx, y: j.cy };
      const v = alvo >= 0 ? C.vel : C.volta;
      const dx = para.x - j.bx, dy = para.y - j.by, d = Math.hypot(dx, dy);
      if (d > 1) { const m = Math.min(d, v * dt); j.bx += dx / d * m; j.by += dy / d * m; }
      // não sai da pista nem entra nas pedras
      const q = paraDentro({ x: j.bx, y: j.by }, 90);
      j.bx = q.x; j.by = q.y;
      for (const r of MAPA.pedras) {
        const e = Math.hypot(j.bx - r.x, j.by - r.y), min = r.r + 60;
        if (e < min) { j.bx = r.x + (j.bx - r.x) / (e || 1) * min; j.by = r.y + (j.by - r.y) / (e || 1) * min; }
      }
      if (alvo >= 0 && j.caca !== alvo) ev.push({ t: 'aguaVivaVem', k: alvo });
      j.caca = alvo;
      j.x = j.bx + Math.cos(c.t * 0.5 + j.fase) * 40;
      j.y = j.by + Math.sin(c.t * 0.7 + j.fase) * 30;
    }
  }

  function moverUm(c, k, i, dt, cmd, ev) {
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
    const x0 = k.x, y0 = k.y;
    andar(k, dt, ev, i);

    // águas-vivas
    if (k.imune <= 0) {
      for (const j of c.aguasVivas) {
        if (Math.hypot(k.x - j.x, k.y - j.y) < FIS.aguaViva.raio + 14) {
          k.lento = FIS.aguaViva.dura; k.imune = FIS.aguaViva.imune;
          j.descanso = FIS.aguaViva.dura; j.caca = -1;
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
            // o instante em que cruzou a linha, dentro do quadro (o vencedor sai disso, em passo)
            k.chegou = c.t - dt * (1 - entrada({ x: x0, y: y0 }, k, MAPA.largada, MAPA.largada.r));
            ev.push({ t: 'chegou', k: i });
          } else ev.push({ t: 'volta', k: i, volta: k.volta });
        } else {
          k.ponto++;
          ev.push({ t: 'boia', k: i, boia: k.ponto });
        }
      }
    }
  }

  // B: cortar a linha da rival. Só decide (e avisa); quem aplica é passo, depois de decidir as duas
  function querCortar(c, k, i, cmd, ev) {
    if (!cmd.b || k.chegou != null || k.estado !== 'velejando') return false;
    const outro = c.kites[1 - i], C = FIS.corte;
    if (k.cortes <= 0) { ev.push({ t: 'semCorte', k: i }); return false; }
    if (k.recCorte > 0) { ev.push({ t: 'corteRecarga', k: i, falta: k.recCorte }); return false; }
    if (C.retaFinal && naRetaFinal(c, outro)) { ev.push({ t: 'corteRetaFinal', k: i }); return false; }
    if (C.largada && naLargada(outro)) { ev.push({ t: 'corteLargada', k: i }); return false; }
    if (C.soAtras && progresso(k) > progresso(outro)) { ev.push({ t: 'corteNaFrente', k: i }); return false; }
    const acertou = outro.estado === 'velejando' && outro.chegou == null && dist(k, outro) < C.alcance;
    ev.push({ t: 'tesourada', k: i, acertou }); // a tela anima a tesoura, acertando ou não
    if (!acertou) ev.push({ t: 'corteLonge', k: i });
    return acertou;
  }
  // rumo à chegada na última volta
  const naRetaFinal = (c, k) => k.volta === c.voltas - 1 && k.ponto === pontosDaVolta().length - 1;
  // rumo à boia 1 na primeira volta
  const naLargada = (k) => k.volta === 0 && k.ponto === 0;

  // fração (0..1) do caminho a -> b em que ele entra no círculo (centro o, raio r); 0 se a já está dentro
  function entrada(a, b, o, r) {
    const dx = b.x - a.x, dy = b.y - a.y, fx = a.x - o.x, fy = a.y - o.y;
    const cc = fx * fx + fy * fy - r * r;
    if (cc <= 0) return 0;
    const aa = dx * dx + dy * dy, bb = 2 * (fx * dx + fy * dy), disc = bb * bb - 4 * aa * cc;
    if (aa === 0 || disc < 0) return 1;
    return Math.max(0, Math.min(1, (-bb - Math.sqrt(disc)) / (2 * aa)));
  }

  function andar(k, dt, ev, i) {
    const nx = k.x + Math.cos(k.ang) * k.vel * dt, ny = k.y + Math.sin(k.ang) * k.vel * dt;
    k.x = Math.max(MAPA.praia + 20, Math.min(MAPA.w - 20, nx));
    k.y = Math.max(20, Math.min(MAPA.h - 20, ny));
    // paredão: volta para dentro da pista. De frente, freia quase tudo; de lado, desliza
    const q = pertoDaPista(k), lim = MAPA.pista - 18;
    if (q.d > lim) {
      const ux = (k.x - q.x) / q.d, uy = (k.y - q.y) / q.d;
      k.x = q.x + ux * lim; k.y = q.y + uy * lim;
      const frente = Math.max(0, Math.cos(k.ang) * ux + Math.sin(k.ang) * uy);
      if (!k.raspando) {
        if (frente > 0.5 && k.vel > 60 && ev) ev.push({ t: 'bateu', k: i, parede: true });
        k.vel *= 1 - (1 - FIS.batida) * frente;
      } else k.vel *= Math.max(0, 1 - FIS.raspar * frente * dt);
      k.raspando = true;
    } else k.raspando = false;
    let tocou = false;
    for (const r of MAPA.pedras) {
      const d = Math.hypot(k.x - r.x, k.y - r.y), min = r.r + 18;
      if (d < min) {
        const ux = (k.x - r.x) / (d || 1), uy = (k.y - r.y) / (d || 1);
        k.x = r.x + ux * min; k.y = r.y + uy * min;
        // batida cheia só ao encostar; colada na pedra, atrito por segundo (antes freava a cada quadro:
        // quase parava, e mais ainda em tela de 120/144 Hz)
        if (!(k.naPedra > 0)) { if (k.vel > 60 && ev) ev.push({ t: 'bateu', k: i, ilha: !!r.ilha }); k.vel *= FIS.batida; }
        else k.vel *= Math.max(0, 1 - FIS.raspar * dt);
        tocou = true;
      }
    }
    k.naPedra = tocou ? 0.25 : Math.max(0, (k.naPedra || 0) - dt);
  }

  function cortar(c, k, i, outro, ev) {
    k.recCorte = FIS.corte.recarga;
    k.cortes--;
    const de = posPipa(outro, c.t);
    // a pipa voa com o vento; se cair fora da pista (ou numa pedra), chega mais perto até achar
    // água; se nem assim, cai na beira de dentro do paredão; se nem assim, junto de quem a perdeu
    const voo = (d) => ({ x: de.x + Math.cos(MAPA.vento) * d, y: de.y + Math.sin(MAPA.vento) * d });
    let d = FIS.corte.voo, p;
    do { p = voo(d); d -= 40; } while (!naAgua(p, 80) && d > 0);
    if (!naAgua(p, 80)) p = paraDentro(voo(FIS.corte.voo), 100);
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
      return (i === 0 ? ca <= cb : cb <= ca) ? 0 : 1; // empatadas, as duas aparecem em 1º
    }
    const pa = progresso(a), pb = progresso(b);
    return (i === 0 ? pa >= pb : pb >= pa) ? 0 : 1;
  }

  MAPA.paredes = gerarParedes();

  const api = { MAPA, FIS, novaCorrida, passo, posPipa, pipaNaAgua, posicao, progresso, naRetaFinal, naLargada, pontosDaVolta, trilho, naAgua, naPista, pertoDaPista, distSeg, dist };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KiteRegras = api;
})(typeof window !== 'undefined' ? window : globalThis);
