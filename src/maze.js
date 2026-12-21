// Gera o labirinto (igual para os dois times) com magos, pedras, flores e saída.
(function () {
  const T = { FLOOR: 0, FLOOR2: 1, WALL: 2, FLOWERS: 3, ROCK: 4, EXIT: 5, EXIT_OPEN: 6, START: 7, RUBBLE: 8 };

  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  // passos a pé que um marido tenta manter dos outros (acima disso, a distância não pesa mais)
  const ESPACO = 24;

  function bfs(tiles, w, h, sx, sy, passable) {
    const dist = new Array(w * h).fill(-1);
    const prev = new Array(w * h).fill(-1);
    const q = [sy * w + sx];
    dist[q[0]] = 0;
    for (let i = 0; i < q.length; i++) {
      const c = q[i], x = c % w, y = (c / w) | 0;
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy, n = ny * w + nx;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || dist[n] >= 0) continue;
        if (!passable(tiles[ny][nx], nx, ny)) continue;
        dist[n] = dist[c] + 1;
        prev[n] = c;
        q.push(n);
      }
    }
    return { dist, prev };
  }

  // obstáculos do config.js com o índice do marido responsável (pelo nome); ignora os sem marido
  function resolveObstacles(obstaclesCfg, groomsCfg, inTeam) {
    const norm = (s) => String(s || '').trim().toLowerCase();
    return (obstaclesCfg || []).map((o, idx) => ({ idx, groomIdx: groomsCfg.findIndex((g, k) => inTeam(k) && norm(g.nome) === norm(o.marido)) }))
      .filter((o, k, all) => o.groomIdx >= 0 && all.findIndex((p) => p.groomIdx === o.groomIdx) === k);
  }

  // time do marido: 1 ou 2 = só nesse time; null (sem time) = nos dois; 0 = fora do labirinto.
  // Na TV, a tela de escalação (src/escalacao.js) decide antes da partida e a partida usa a escolha.
  function timeDe(cfg) {
    return cfg.time == null || cfg.time === '' ? null : Number(cfg.time);
  }

  // marido k está no labirinto deste time? team null = versão de celular (todos, menos os de fora)
  function groomInTeam(cfg, team) {
    const t = timeDe(cfg);
    if (t === 0) return false;
    return team == null || t == null || t === team + 1;
  }

  // team: 0 ou 1 (cada time tem os seus maridos); null = todos os maridos (versão de celular).
  // Com a mesma semente, a planta do labirinto é igual para os dois times.
  // opts.tochas: quantas tochas ficam espalhadas pelo chão para as esposas coletarem
  function generate(cells, seed, wizardsCfg, groomsCfg, obstaclesCfg, team, opts) {
    groomsCfg = groomsCfg || [];
    const inTeam = (k) => groomInTeam(groomsCfg[k], team);
    const obsList = resolveObstacles(obstaclesCfg, groomsCfg, inTeam);
    const sideIdx = new Set(obsList.map((o) => o.groomIdx)); // maridos que ficam num corredor lateral
    const r = rng(seed);
    const pick = (arr) => arr[Math.floor(r() * arr.length)];
    const w = cells * 2 + 1, h = w;
    const tiles = [];
    for (let y = 0; y < h; y++) tiles.push(new Array(w).fill(T.WALL));

    // labirinto perfeito (busca em profundidade)
    const seen = new Set();
    const stack = [[0, 0]];
    seen.add('0,0');
    tiles[1][1] = T.FLOOR;
    while (stack.length) {
      const [cx, cy] = stack[stack.length - 1];
      const opts = DIRS.filter(([dx, dy]) => {
        const nx = cx + dx, ny = cy + dy;
        return nx >= 0 && ny >= 0 && nx < cells && ny < cells && !seen.has(nx + ',' + ny);
      });
      if (!opts.length) { stack.pop(); continue; }
      const [dx, dy] = pick(opts);
      const nx = cx + dx, ny = cy + dy;
      tiles[cy * 2 + 1 + dy][cx * 2 + 1 + dx] = T.FLOOR;
      tiles[ny * 2 + 1][nx * 2 + 1] = T.FLOOR;
      seen.add(nx + ',' + ny);
      stack.push([nx, ny]);
    }

    const isFloor = (t) => t !== T.WALL;
    const start = { x: 1, y: 1 };
    const d0 = bfs(tiles, w, h, start.x, start.y, isFloor);
    // saída = sala mais distante da entrada
    let exit = null, best = -1;
    for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) {
      const x = cx * 2 + 1, y = cy * 2 + 1, d = d0.dist[y * w + x];
      if (d > best) { best = d; exit = { x, y }; }
    }
    // caminho certo até a saída
    const path = [];
    for (let c = exit.y * w + exit.x; c >= 0; c = d0.prev[c]) path.unshift({ x: c % w, y: (c / w) | 0 });

    // noivos ficam no caminho certo, espalhados do começo ao fim (sempre numa "sala").
    // Quem é responsável por um obstáculo vai para um corredor lateral (mais abaixo).
    const centers = path.map((p, i) => ({ ...p, i })).filter((p) => p.x % 2 === 1 && p.y % 2 === 1);
    const grooms = [];
    const onPathCfg = groomsCfg.map((cfg, k) => k).filter((k) => inTeam(k) && !sideIdx.has(k));
    const n = onPathCfg.length;
    onPathCfg.forEach((k, pos) => {
      const frac = n === 1 ? 0.5 : 0.14 + (0.8 * pos) / (n - 1);
      let target = Math.round(path.length * frac);
      target = Math.min(Math.max(target, 6), path.length - 3);
      let best = null;
      for (const c of centers) {
        if (grooms.some((g) => Math.abs(g.i - c.i) < 4) || c.i < 5 || c.i > path.length - 3) continue;
        if (!best || Math.abs(c.i - target) < Math.abs(best.i - target)) best = c;
      }
      if (!best) return;
      const prev = path[best.i - 1];
      const facing = prev.y < best.y ? 'up' : prev.y > best.y ? 'down' : prev.x < best.x ? 'left' : 'right';
      grooms.push({ x: best.x, y: best.y, i: best.i, facing, idx: k });
    });
    grooms.sort((a, b) => a.i - b.i);

    let gate = null, pickaxe = null;
    const onPath = new Set(path.map((p) => p.x + ',' + p.y));
    const key = (p) => p.x + ',' + p.y;

    // alcance a partir da entrada sem passar por pedras nem pelos obstáculos em "blocked"
    const reach = (blocked) => bfs(tiles, w, h, start.x, start.y, (t, x, y) => isFloor(t) && t !== T.ROCK && !blocked.has(x + ',' + y)).dist;

    // OBSTÁCULOS (louça suja, toalha molhada...): ficam no caminho certo e só saem da frente quando
    // o marido responsável estiver seguindo a esposa. Ele fica numa sala fora do caminho, que dá
    // para alcançar antes desse obstáculo (o time esbarra no obstáculo e precisa ir buscá-lo).
    const obstacles = [];
    if (obsList.length) {
      // distância de cada casa até o caminho certo, e em que ponto do caminho o corredor sai
      const dPath = new Array(w * h).fill(-1), attach = new Array(w * h).fill(-1);
      const q = path.map((p, i) => { const c = p.y * w + p.x; dPath[c] = 0; attach[c] = i; return c; });
      for (let k = 0; k < q.length; k++) {
        const c = q[k], x = c % w, y = (c / w) | 0;
        for (const [dx, dy] of DIRS) {
          const nx = x + dx, ny = y + dy, nc = ny * w + nx;
          if (dPath[nc] >= 0 || !isFloor(tiles[ny][nx])) continue;
          dPath[nc] = dPath[c] + 1; attach[nc] = attach[c]; q.push(nc);
        }
      }
      const taken = (i) => grooms.some((g) => !g.side && Math.abs(g.i - i) < 3) || 
        obstacles.some((o) => Math.abs(o.i - i) < 5);
      const usedRooms = new Set();
      obsList.forEach((o, j) => {
        const target = Math.round(path.length * (0.2 + (0.6 * (j + 1)) / (obsList.length + 1)));
        let oi = -1;
        for (let d = 0; d < path.length && oi < 0; d++) {
          for (const i of [target + d, target - d]) {
            if (i < 8 || i > path.length - 4 || taken(i)) continue;
            if (path[i].x % 2 === 1 && path[i].y % 2 === 1) continue; // num corredor, não numa sala
            oi = i; break;
          }
        }
        if (oi < 0) return; // labirinto pequeno demais: este obstáculo fica de fora
        const ob = { ...path[oi], i: oi, idx: o.idx, groomIdx: o.groomIdx };
        // sala do marido: fora do caminho, alcançável sem passar por este obstáculo (os seguintes ficam
        // depois dele no caminho). Os anteriores já estarão resolvidos: bloqueá-los espremia todos os
        // maridos no trecho antes do primeiro obstáculo.
        const blocked = new Set([key(ob)]);
        const dist = reach(blocked);
        const prevI = obstacles.length ? obstacles[obstacles.length - 1].i : 0;
        // distância a pé até o marido mais perto já colocado: sem isso, todos caíam no mesmo galho
        // fundo, em salas vizinhas, e achar um era achar todos
        const perto = new Array(w * h).fill(Infinity);
        for (const g of grooms) {
          const dg = bfs(tiles, w, h, g.x, g.y, isFloor).dist;
          for (let k = 0; k < perto.length; k++) if (dg[k] >= 0 && dg[k] < perto[k]) perto[k] = dg[k];
        }
        let best = null, bestScore = -1;
        for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) {
          const x = cx * 2 + 1, y = cy * 2 + 1, c = y * w + x;
          if (onPath.has(x + ',' + y) || dist[c] < 0 || usedRooms.has(x + ',' + y) || dPath[c] < 2) continue;
          const open = DIRS.filter(([dx, dy]) => isFloor(tiles[y + dy][x + dx]));
          // prefere, nesta ordem: longe dos outros maridos (ESPACO passos a pé); corredor que sai do
          // caminho entre o obstáculo anterior e este; fundo; beco sem saída
          const espaco = Math.min(perto[c], ESPACO);
          const score = espaco * 1000 + dPath[c] + (open.length === 1 ? 4 : 0) + (attach[c] >= prevI && attach[c] < oi ? 100 : 0);
          if (score > bestScore) { bestScore = score; best = { x, y, i: attach[c], open: open[0] }; }
        }
        if (!best) return;
        usedRooms.add(key(best));
        const [ox, oy] = best.open;
        const facing = oy < 0 ? 'up' : oy > 0 ? 'down' : ox < 0 ? 'left' : 'right';
        grooms.push({ x: best.x, y: best.y, i: best.i, facing, idx: o.groomIdx, side: true, obstacle: obstacles.length });
        obstacles.push(ob);
      });
      grooms.sort((a, b) => a.i - b.i);
    }
    // PEDRA E PICARETA: todo labirinto tem as duas. A picareta fica no chão perto da pedra (nem
    // colada, nem longe: uns 6 a 14 passos, de preferência num corredor que sai do caminho), sempre
    // do lado de cá: dá para pegar sem quebrar pedra nem passar por obstáculo. Por isso a pedra do
    // caminho conta como passagem nas contas de alcance abaixo.
    const ocupada = (x, y) => grooms.some((g) => g.x === x && g.y === y) || obstacles.some((o) => o.x === x && o.y === y);
    const alvo = Math.floor(path.length * 0.3);
    const noCaminho = new Set(path.map((p) => p.x + ',' + p.y));
    for (let d = 0; d < path.length && !gate; d++) {
      for (const i of [alvo + d, alvo - d]) {
        if (i < 10 || i > path.length - 4 || (path[i].x % 2 === 1 && path[i].y % 2 === 1) || ocupada(path[i].x, path[i].y)) continue;
        // distância a pé a partir da casa logo antes da pedra, sem passar por ela nem por obstáculos
        const antes = path[i - 1];
        const dist = bfs(tiles, w, h, antes.x, antes.y, (t, x, y) => isFloor(t) && !(x === path[i].x && y === path[i].y) &&
          !obstacles.some((o) => o.x === x && o.y === y)).dist;
        if (dist[start.y * w + start.x] < 0) continue; // há um obstáculo antes: a pedra ficaria atrás dele
        const salas = [];
        for (let y = 1; y < h - 1; y += 2) for (let x = 1; x < w - 1; x += 2) {
          const n = dist[y * w + x];
          if (n < 4 || (x === start.x && y === start.y) || ocupada(x, y)) continue;
          // quanto menor, melhor: perto de 9 passos e fora do caminho
          salas.push({ x, y, nota: Math.abs(n - 9) + (noCaminho.has(x + ',' + y) ? 5 : 0), n });
        }
        salas.sort((p, q) => p.nota - q.nota);
        if (!salas.length || salas[0].n > 14) continue;
        gate = path[i]; pickaxe = { x: salas[0].x, y: salas[0].y };
        tiles[gate.y][gate.x] = T.ROCK;
        break;
      }
    }
    const semPedraSolta = (t, x, y) => isFloor(t) && (t !== T.ROCK || (gate && x === gate.x && y === gate.y));

    const sideGroomsOk = () => grooms.filter((g) => g.side).every((g) => {
      const blocked = new Set(obstacles.slice(g.obstacle).map(key));
      const dist = bfs(tiles, w, h, start.x, start.y, (t, x, y) => semPedraSolta(t, x, y) && !blocked.has(x + ',' + y)).dist;
      return dist[g.y * w + g.x] >= 0;
    });

    const noRock = semPedraSolta;
    const regionA = bfs(tiles, w, h, start.x, start.y, noRock).dist;

    // becos sem saída (lugar dos magos)
    const deadEnds = [];
    for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) {
      const x = cx * 2 + 1, y = cy * 2 + 1;
      if ((x === start.x && y === start.y) || (x === exit.x && y === exit.y)) continue;
      const open = DIRS.filter(([dx, dy]) => isFloor(tiles[y + dy][x + dx]));
      if (open.length === 1) deadEnds.push({ x, y, open: open[0], dist: d0.dist[y * w + x], inA: regionA[y * w + x] >= 0 });
    }

    const wizards = [];
    // salas dos maridos laterais e a casa da picareta não viram lugar de mago
    const used = new Set(grooms.filter((g) => g.side).map(key).concat(pickaxe ? [key(pickaxe)] : []));
    const farEnough = (c) => wizards.every((m) => Math.abs(m.x - c.x) + Math.abs(m.y - c.y) >= 6);
    let torchCount = 0;
    wizardsCfg.forEach((cfg, idx) => {
      let wantA = true, prefer = 'near';
      if (cfg.recompensa === 'picareta') prefer = 'far';
      if (cfg.recompensa === 'tocha') { wantA = torchCount === 0; torchCount++; }
      let cands = deadEnds.filter((c) => !used.has(c.x + ',' + c.y) && c.inA === wantA && c.dist > 6);
      if (!cands.length) cands = deadEnds.filter((c) => !used.has(c.x + ',' + c.y) && (c.inA || cfg.recompensa !== 'picareta'));
      if (!cands.length) return;
      const spaced = cands.filter(farEnough);
      if (spaced.length) cands = spaced;
      cands.sort((a, b) => a.dist - b.dist);
      const half = Math.max(1, Math.ceil(cands.length / 2));
      const pool = prefer === 'far' ? cands.slice(cands.length - half) : cands.slice(0, half);
      const c = pick(pool);
      used.add(c.x + ',' + c.y);
      const facing = c.open[1] < 0 ? 'up' : c.open[1] > 0 ? 'down' : c.open[0] < 0 ? 'left' : 'right';
      wizards.push({ x: c.x, y: c.y, facing, idx, ...cfg });
    });
    const wizardAt = new Set(wizards.map(key).concat(grooms.map(key), obstacles.map(key), pickaxe ? [key(pickaxe)] : []));

    // pedras extras em corredores laterais (sem prender o mago da picareta)
    const corridors = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      if (tiles[y][x] !== T.FLOOR || onPath.has(x + ',' + y) || (x % 2 === 1 && y % 2 === 1)) continue;
      if (Math.abs(x - start.x) + Math.abs(y - start.y) < 5) continue;
      if (DIRS.some(([dx, dy]) => wizardAt.has(x + dx + ',' + (y + dy)))) continue;
      corridors.push({ x, y });
    }
    const pickWiz = wizards.find((m) => m.recompensa === 'picareta');
    const extra = Math.max(2, Math.round(cells / 3));
    for (let i = 0, tries = 0; i < extra && tries < 200 && corridors.length; tries++) {
      const c = pick(corridors);
      if (tiles[c.y][c.x] !== T.FLOOR) continue;
      tiles[c.y][c.x] = T.ROCK;
      // a pedra não pode prender o mago da picareta nem um marido que abre um obstáculo
      const blocksWizard = pickWiz && bfs(tiles, w, h, start.x, start.y, noRock).dist[pickWiz.y * w + pickWiz.x] < 0;
      const blocksPickaxe = pickaxe && bfs(tiles, w, h, start.x, start.y, (t, x, y) => isFloor(t) && t !== T.ROCK && !obstacles.some((o) => o.x === x && o.y === y)).dist[pickaxe.y * w + pickaxe.x] < 0;
      if (blocksWizard || blocksPickaxe || !sideGroomsOk()) { tiles[c.y][c.x] = T.FLOOR; continue; }
      i++;
    }

    // TOCHAS NO CHÃO: espalhadas pelas salas, longe da entrada e umas das outras. Usam um sorteio
    // próprio (só da semente), para ficarem nos mesmos lugares nos dois labirintos.
    const torches = [];
    const want = (opts && opts.tochas) || 0;
    if (want > 0) {
      const tr = rng((seed ^ 0x51ed27) >>> 0);
      const rooms = [];
      for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) rooms.push({ x: cx * 2 + 1, y: cy * 2 + 1 });
      for (let i = rooms.length - 1; i > 0; i--) { const j = Math.floor(tr() * (i + 1)); [rooms[i], rooms[j]] = [rooms[j], rooms[i]]; }
      const minGap = Math.max(4, Math.floor(cells * 0.4));
      for (const c of rooms) {
        if (torches.length >= want) break;
        if (d0.dist[c.y * w + c.x] < 8 || (c.x === exit.x && c.y === exit.y)) continue;
        if (wizardAt.has(key(c)) || tiles[c.y][c.x] !== T.FLOOR) continue;
        if (torches.some((t) => Math.abs(t.x - c.x) + Math.abs(t.y - c.y) < minGap)) continue;
        torches.push(c);
      }
      for (const t of torches) wizardAt.add(key(t)); // sem flores em cima
    }

    // BICHOS PERDIDOS (obstáculo com "buscar"): o obstáculo só abre depois de achá-los. Eles ficam
    // em salas alcançáveis sem passar por pedras, por este obstáculo ou pelos seguintes (assim a
    // partida sempre tem solução), perto do marido responsável e separados uns dos outros.
    const bichos = [];
    obstacles.forEach((o, oi) => {
      const lista = obstaclesCfg[o.idx].buscar || [];
      if (!lista.length) return;
      const dono = grooms.find((g) => g.idx === o.groomIdx);
      const blocked = new Set(obstacles.slice(oi).map(key));
      const dist = bfs(tiles, w, h, dono.x, dono.y, (t, x, y) => semPedraSolta(t, x, y) && !blocked.has(x + ',' + y)).dist;
      const salas = [];
      for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) {
        const x = cx * 2 + 1, y = cy * 2 + 1, d = dist[y * w + x];
        if (d < 3 || (x === start.x && y === start.y) || (x === exit.x && y === exit.y) || wizardAt.has(x + ',' + y)) continue;
        salas.push({ x, y, d });
      }
      salas.sort((a, b) => a.d - b.d);
      lista.forEach((b, k) => {
        const longe = (c, gap) => bichos.every((p) => Math.abs(p.x - c.x) + Math.abs(p.y - c.y) >= gap);
        const livres = salas.filter((c) => !wizardAt.has(key(c)));
        let cands = livres.filter((c) => c.d >= 6 && longe(c, 6));
        if (!cands.length) cands = livres;
        if (!cands.length) return; // sem lugar: este bicho fica de fora (não é exigido)
        const c = cands[(seed + 7 * k) % Math.min(cands.length, 8)];
        bichos.push({ x: c.x, y: c.y, ob: o.idx, k, imagem: b.imagem, nome: b.nome });
        wizardAt.add(key(c));
      });
    });

    // canteiros de flores (onde aparecem os noivos)
    const floorTiles = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      if (tiles[y][x] !== T.FLOOR || wizardAt.has(x + ',' + y)) continue;
      if (Math.abs(x - start.x) + Math.abs(y - start.y) < 4) continue;
      if (Math.abs(x - exit.x) + Math.abs(y - exit.y) < 2) continue;
      floorTiles.push({ x, y });
    }
    const patches = Math.round(cells * cells * 0.16);
    for (let i = 0; i < patches; i++) {
      let c = pick(floorTiles);
      const len = 2 + Math.floor(r() * 3);
      for (let k = 0; k < len && c; k++) {
        if (tiles[c.y][c.x] === T.FLOOR && !wizardAt.has(c.x + ',' + c.y)) tiles[c.y][c.x] = T.FLOWERS;
        const nexts = DIRS.map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy }))
          .filter((n) => tiles[n.y][n.x] === T.FLOOR && !wizardAt.has(n.x + ',' + n.y) &&
            Math.abs(n.x - start.x) + Math.abs(n.y - start.y) >= 4);
        c = nexts.length ? pick(nexts) : null;
      }
    }

    // variação no chão
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (tiles[y][x] === T.FLOOR && r() < 0.3) tiles[y][x] = T.FLOOR2;
    tiles[start.y][start.x] = T.START;
    tiles[exit.y][exit.x] = T.EXIT;

    for (const o of obstacles) if (tiles[o.y][o.x] === T.FLOOR2) tiles[o.y][o.x] = T.FLOOR;
    return { w, h, tiles, start, exit, wizards, grooms, obstacles, torches, bichos, gate, pickaxe, pathLength: path.length };
  }

  // obstáculos vêm dentro de cada marido (campo "obstaculo" no arquivo dele em maridos/)
  function obstaclesOf(noivos) {
    return (noivos || []).filter((n) => n.obstaculo).map((n) => Object.assign({}, n.obstaculo, { marido: n.nome }));
  }

  // TAMANHO AUTOMÁTICO, pela escalação: a planta é a mesma para os dois times, então decide o time
  // com mais trabalho. Com 3 maridos e até 3 itens de busca, fica em TAMANHO.base salas; cada marido a
  // mais soma TAMANHO.porMarido e cada 3 itens de busca (bichos, cartas...) somam 1, para os maridos
  // terem onde ficar espalhados. teams: [0, 1] na TV; [null, null] no celular.
  const TAMANHO = { base: 13, porMarido: 2, min: 9, max: 25 };
  function tamanhoPara(groomsCfg, teams) {
    const carga = (team) => {
      const meus = (groomsCfg || []).filter((g) => groomInTeam(g, team));
      const itens = meus.reduce((a, g) => a + ((g.obstaculo && g.obstaculo.buscar) || []).length, 0);
      return TAMANHO.porMarido * (meus.length - 3) + Math.ceil(itens / 3);
    };
    const c = TAMANHO.base + Math.max(...teams.map(carga));
    return Math.max(TAMANHO.min, Math.min(TAMANHO.max, c));
  }

  // as ajudas por tempo (CONFIG.regras.ajudas) valem para 3 maridos; com mais, a partida espera mais,
  // meio a meio: 6 maridos = 1,5x o tempo (o dobro deixaria a partida longa demais). Quem chama passa
  // o número do time com mais maridos, o mesmo fator para os dois (a diferença entre os times fica
  // com o handicap, adiantoAjudas)
  function fatorAjudas(maridos) {
    return Math.max(1, (maridos + 3) / 6);
  }

  // ESTIMATIVA DE TRABALHO de cada time, em segundos, sem ajudas: para a tela de escalação avisar
  // quando um time tem bem mais a fazer, e para as ajudas chegarem antes para esse time. É uma
  // conta de papel (nada de simular): o tempo de ler e responder as aventuras, como no
  // tools/duracao.js, mais o tempo de andar, que cresce com o labirinto, os maridos e os itens de
  // busca. Os números de ANDAR foram ajustados contra o tools/duracao.js (rode-o para ver o erro).
  const ANDAR = { fixo: -105, porSala: 21.5, porMarido: 13.5, porItem: 4.5 };
  function leitura(s) { return 1.2 + String(s || '').length * (0.018 + 1 / 16); }
  function aventuraSeg(n, espera) {
    let t = 2;
    for (const s of n.aventura || []) {
      if (typeof s === 'string') t += leitura(n.nome + ': ' + s);
      else if (s.narrador) t += leitura(s.narrador);
      else if (s.luta) t += 50;
      else if (s.pergunta) {
        const alt = !!s.opcoes, p = alt ? 0.3 : 0.15;
        const decidir = alt ? 9 + s.opcoes.join(' ').length / 16 : 4;
        // erros esperados: p / (1 - p) voltas de errar, esperar e decidir de novo
        t += leitura(s.pergunta) + decidir + p / (1 - p) * (leitura(s.errou || 'Hmm... não foi isso! Tenta de novo.') + espera + decidir) + leitura(s.acertou || 'Muito bem!');
      }
    }
    return t + (n.premio ? 8 : 0) + (n.premioReal ? 8 : 0) + 6;
  }
  // groomsCfg: CONFIG.noivos com o time de cada um já resolvido; teams: [0, 1]. Devolve um número
  // por time (segundos).
  function estimativa(groomsCfg, teams, regras) {
    const espera = ((regras && regras.esperaAoErrar) || 0) * 0.88;
    const cells = (regras && regras.tamanhoLabirinto) || tamanhoPara(groomsCfg, teams);
    return teams.map((team) => {
      const meus = (groomsCfg || []).filter((g) => groomInTeam(g, team));
      const itens = meus.reduce((a, g) => a + ((g.obstaculo && g.obstaculo.buscar) || []).length, 0);
      const ler = meus.reduce((a, g) => a + aventuraSeg(g, espera), 0);
      return ler + ANDAR.fixo + ANDAR.porSala * cells + ANDAR.porMarido * meus.length + ANDAR.porItem * itens;
    });
  }

  // AJUDAS POR TEMPO, iguais no jogo (src/ui.js, src/world.js) e no tools/duracao.js.
  // - O time com mais trabalho estimado ganha as ajudas antes (handicap automático): ADIANTO
  //   minutos para cada minuto de trabalho a mais que o outro time, até ADIANTO_MAX.
  // - Na última ajuda os maridos que faltam vêm um por vez, VINDA_S segundos depois de acabar a
  //   aventura do anterior. Quem está na frente (progresso: maridos, obstáculos abertos e itens
  //   achados, em proporção) não recebe nada da última ajuda enquanto estiver na frente: ela serve
  //   para alcançar, não para decidir a partida (como os itens do Mario Kart, que dependem da posição).
  //   Quem está atrás sempre recebe, então os dois acabam completos e a partida sempre termina.
  // ADIANTO 3: minutos de adianto por minuto a mais de trabalho estimado. Na escalação padrão dá 54% x 46%
  // no tools/duracao.js (2000 partidas; sem handicap, 76% x 24%). 2,5 dava 62% x 38%; 3,5 já bate no teto
  const AJUDA = { ADIANTO: 3, ADIANTO_MAX: 4, VINDA_S: 40 };
  // minutos que as ajudas deste time chegam antes (est: o que estimativa() devolveu)
  function adiantoAjudas(est, k) {
    if (!est || est.length < 2) return 0;
    const extra = (est[k] - Math.min(...est)) / 60;
    return Math.min(AJUDA.ADIANTO_MAX, AJUDA.ADIANTO * extra);
  }
  // progresso de um time, de 0 a 1: o que já fez entre maridos, obstáculos e itens de busca
  // quanto um time já fez: primeiro os maridos (contando os que vieram com a ajuda), depois os obstáculos
  // e itens que o próprio time resolveu. Em proporção, porque os times podem ter tamanhos diferentes.
  // Uma conta só, misturando tudo, deixava o time que recebeu a ajuda cedo com um teto baixo para sempre
  // (o que a ajuda abre não conta) e o outro "na frente" mesmo com menos maridos
  function progresso(maridos, need, feitos, total) {
    return { m: need > 0 ? maridos / need : 1, f: total > 0 ? feitos / total : 1 };
  }
  // o time está na frente do outro? Maridos decidem; só no empate de maridos contam obstáculos e itens
  // (empate nos dois: nenhum está, e os dois recebem)
  function naFrente(meu, outro) {
    if (Math.abs(meu.m - outro.m) > 1e-9) return meu.m > outro.m;
    return meu.f > outro.f + 1e-9;
  }

  // os labirintos de uma partida. Nem toda planta comporta todos os maridos, obstáculos e bichos
  // (um marido que não coubesse ficaria de fora): nesse caso sorteia outra, igual para os dois times.
  // teams: [0, 1] na TV; [null, null] no celular.
  function generatePair(cells, seed, wizardsCfg, groomsCfg, obstaclesCfg, teams, opts) {
    const completo = (mz, team) => {
      const meus = (groomsCfg || []).map((g, k) => k).filter((k) => groomInTeam(groomsCfg[k], team));
      const obs = resolveObstacles(obstaclesCfg, groomsCfg, (k) => meus.includes(k));
      const bichos = obs.reduce((a, o) => a + (obstaclesCfg[o.idx].buscar || []).length, 0);
      return mz.grooms.length === meus.length && mz.obstacles.length === obs.length && mz.bichos.length === bichos && !!mz.gate && !!mz.pickaxe;
    };
    let mazes;
    // se nenhuma planta deste tamanho comportar tudo (tamanho fixo pequeno demais no config.js), cresce
    // o labirinto em vez de deixar marido de fora (com 0 maridos, a saída nunca abria)
    for (let c = cells; c <= cells + 6; c++) {
      for (let i = 0; i < 50; i++) {
        const s = (seed + i * 7919) >>> 0;
        mazes = teams.map((t) => generate(c, s, wizardsCfg, groomsCfg, obstaclesCfg, t, opts));
        if (mazes.every((mz, k) => completo(mz, teams[k]))) return mazes;
      }
    }
    return mazes;
  }

  window.Maze = { T, generate, generatePair, groomInTeam, timeDe, obstaclesOf, tamanhoPara, fatorAjudas, estimativa, ANDAR, AJUDA, adiantoAjudas, progresso, naFrente };
})();
