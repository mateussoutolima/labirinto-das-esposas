// Regras do Ringue dos Maridos: luta 2D em tempo real, um contra um. Sem nada de tela: o mesmo
// arquivo roda no jogo (src/modo-luta.js desenha o que acontece aqui) e no simulador (node tools/luta.js).
//
// Tudo anda em quadros fixos de 1/60 s. A cada quadro, passo(est, entradas) lê os botões dos dois
// times e devolve a lista de eventos (acerto, defesa, K.O....) para a tela animar e tocar sons.
// Todos os lutadores têm a mesma vida, os mesmos passos e os mesmos golpes comuns. O que muda entre os
// maridos é o visual, o tema dos especiais e o golpe próprio de cada um (ASSINATURAS), feito com o comando
// de um golpe clássico de jogo de luta e equilibrado pelo simulador. Coordenadas em pixels da tela (960 x 540); x e y são os pés do lutador.
(function (root) {
  const W = 960;
  const CHAO = 471;
  const PAREDE = [70, 890]; // o centro do lutador não passa daqui (o canto)
  const LARGURA = 92; // dois corpos não se sobrepõem: distância mínima entre os centros
  const VIDA = 1000;
  const SUPER = 1000;
  const TEMPO = 60; // segundos por round (com 99, dois na retranca empatavam por 10 minutos)
  const MAX_ROUNDS = 5; // sem ninguém com 2 rounds até aqui, decide quem bateu mais na partida
  const FPS = 60;
  const VENCE = 2; // rounds para vencer a partida

  const MOV = {
    anda: 3.4, recua: 2.6,
    puloVy: -17, gravidade: 0.78, puloVx: 4.2, puloPrep: 3, aterrissa: 4,
    corrida: { quadros: 16, vx: 7.5 }, passoTras: { quadros: 18, vx: -6.5, invul: 6 },
    toqueDuplo: 16, // quadros entre os dois toques da corrida (no teclado, os toques saem a 13-16 quadros)
  };

  // Caixas relativas aos pés, para quem olha para a direita: x, y (topo, negativo = para cima), w, h.
  const CORPO = {
    pe: { x: -34, y: -222, w: 68, h: 222 },
    baixo: { x: -36, y: -140, w: 72, h: 140 },
    ar: { x: -32, y: -200, w: 64, h: 170 },
  };

  // Golpes. ini: quadros de preparo (o primeiro ativo é o ini+1); ativo; rec: recuperação depois do
  // ativo. dano; atord: quadros atordoado no acerto; bloq: quadros na defesa; nivel: alto (só em pé
  // defende), medio, baixo (só agachado defende); empurra: px que o atingido recua; derruba;
  // cancela: pode virar especial no acerto ou na defesa; parada: congelamento do impacto.
  const GOLPES = {
    soco: { pose: ['socoPrep', 'soco'], ini: 4, ativo: 3, rec: 7, dano: 40, atord: 14, bloq: 10, nivel: 'medio', empurra: 20, cancela: true, parada: 7, caixa: { x: 10, y: -196, w: 92, h: 34 }, superGanho: 30, som: 'soco' },
    chute: { pose: ['chutePrep', 'chute'], ini: 8, ativo: 4, rec: 15, dano: 75, atord: 18, bloq: 12, nivel: 'medio', empurra: 34, cancela: true, parada: 10, caixa: { x: 16, y: -170, w: 120, h: 44 }, superGanho: 50, som: 'chute' },
    socoBaixo: { pose: ['agachado', 'socoBaixo'], baixo: true, ini: 4, ativo: 3, rec: 8, dano: 35, atord: 13, bloq: 9, nivel: 'medio', empurra: 18, cancela: true, parada: 7, caixa: { x: 10, y: -124, w: 90, h: 30 }, superGanho: 30, som: 'soco' },
    rasteira: { pose: ['agachado', 'rasteira'], baixo: true, ini: 9, ativo: 4, rec: 20, dano: 65, atord: 0, bloq: 12, nivel: 'baixo', empurra: 26, derruba: true, parada: 10, caixa: { x: 10, y: -42, w: 126, h: 40 }, superGanho: 50, som: 'chute' },
    socoAr: { pose: ['socoAr', 'socoAr'], ar: true, ini: 5, ativo: 10, rec: 0, dano: 55, atord: 17, bloq: 12, nivel: 'alto', empurra: 18, parada: 8, caixa: { x: 4, y: -150, w: 84, h: 56 }, superGanho: 40, som: 'soco' },
    chuteAr: { pose: ['chuteAr', 'chuteAr'], ar: true, ini: 7, ativo: 10, rec: 0, dano: 75, atord: 19, bloq: 13, nivel: 'alto', empurra: 22, parada: 10, caixa: { x: 6, y: -112, w: 108, h: 52 }, superGanho: 50, som: 'chute' },
    agarrao: { pose: ['agarra', 'agarra'], ini: 3, ativo: 2, rec: 22, dano: 100, alcance: 124, agarra: true, superGanho: 60, som: 'chute' },
    // especiais
    projetil: { pose: ['lancar', 'lancar'], especial: true, ini: 12, ativo: 1, rec: 32, dano: 80, atord: 18, bloq: 14, nivel: 'medio', empurra: 30, parada: 8, lanca: { vx: 7.5, y: -150, w: 54, h: 40, dur: 200 }, superGanho: 60, som: 'chute' },
    subida: { pose: ['subida', 'subida'], especial: true, ini: 3, ativo: 12, rec: 26, dano: 110, bloq: 16, nivel: 'medio', empurra: 30, derruba: true, parada: 12, invul: [1, 7], vy: -13, vx: 2.4, caixa: { x: 0, y: -260, w: 74, h: 140 }, superGanho: 60, som: 'chute' },
    investida: { pose: ['investida', 'investida'], especial: true, ini: 10, ativo: 15, rec: 18, dano: 90, atord: 22, bloq: 12, para: true, nivel: 'medio', empurra: 40, parada: 10, vx: 9, caixa: { x: 14, y: -200, w: 60, h: 130 }, superGanho: 60, som: 'chute' },
    super: { pose: ['super', 'investida'], especial: true, super: true, ini: 6, ativo: 24, rec: 38, dano: 64, golpes: 5, intervalo: 5, atord: 24, bloq: 14, nivel: 'medio', empurra: 14, derruba: true, parada: 6, vx: 10, invul: [1, 12], congela: 45, caixa: { x: 10, y: -210, w: 90, h: 150 }, superGanho: 0, som: 'chute' },
    // golpes próprios (assinatura), um por marido
    // surfe: atravessa a tela; quem defende pune
    surfe: { pose: ['preparo', 'preparo'], especial: true, assina: true, ini: 12, ativo: 26, rec: 20, dano: 95, bloq: 15, para: true, nivel: 'medio', empurra: 44, derruba: true, parada: 11, vx: 12, caixa: { x: 0, y: -190, w: 78, h: 180 }, superGanho: 60, som: 'chute' },
    // espuma: um jato parado, comprido, de 3 acertos
    espuma: { pose: ['lancar', 'lancar'], especial: true, assina: true, ini: 14, ativo: 18, rec: 24, dano: 32, golpes: 3, intervalo: 6, atord: 20, bloq: 14, nivel: 'medio', empurra: 16, derruba: true, parada: 5, caixa: { x: 34, y: -190, w: 190, h: 84 }, superGanho: 22, som: 'soco' },
    // martelo: muitos golpes curtos, avançando devagar (o dano cai dentro do combo)
    martelo: { pose: ['socoPrep', 'soco'], alterna: true, especial: true, assina: true, ini: 4, ativo: 25, rec: 22, dano: 44, golpes: 5, intervalo: 6, atord: 18, bloq: 17, nivel: 'medio', empurra: 16, derruba: true, parada: 4, vx: 1.6, caixa: { x: 10, y: -200, w: 104, h: 110 }, superGanho: 12, som: 'soco' },
    // mortal: chute dando um mortal para trás; o melhor contra quem pula
    mortal: { pose: ['agachado', 'chute'], especial: true, assina: true, ini: 4, ativo: 13, rec: 18, dano: 74, bloq: 21, nivel: 'medio', empurra: 34, derruba: true, parada: 12, invul: [1, 4], vy: -13.5, vx: 0.8, caixa: { x: -10, y: -250, w: 112, h: 200 }, superGanho: 60, som: 'chute' },
    // cortada: a bola sobe e cai; quem defende agachado apanha
    cortada: { pose: ['lancar', 'socoAr'], especial: true, assina: true, ini: 15, ativo: 1, rec: 33, dano: 80, atord: 20, bloq: 14, nivel: 'alto', empurra: 30, parada: 8, lanca: { vx: 5.4, vy: -7, g: 0.36, y: -200, w: 38, h: 38, dur: 200 }, superGanho: 60, som: 'chute' },
    // ciclo: agarrão que não dá para defender nem escapar; só pulando ou batendo antes
    ciclo: { pose: ['agarra', 'agarra'], especial: true, assina: true, ini: 5, ativo: 2, rec: 32, dano: 154, alcance: 142, agarra: true, semEscape: true, superGanho: 60, som: 'chute' },
    // sumico: some e reaparece atrás do rival, chutando
    sumico: { pose: ['preparo', 'chute'], especial: true, assina: true, ini: 28, ativo: 4, rec: 24, dano: 75, atord: 20, bloq: 13, nivel: 'medio', empurra: 34, parada: 10, invul: [5, 18], some: [7, 18], caixa: { x: 10, y: -176, w: 124, h: 56 }, superGanho: 60, som: 'chute' },
    // voadora: para quem ainda não tem golpe próprio
    voadora: { pose: ['chutePrep', 'chuteAr'], especial: true, assina: true, ini: 12, ativo: 14, rec: 20, dano: 104, atord: 22, bloq: 13, para: true, nivel: 'medio', empurra: 40, parada: 10, vx: 8, caixa: { x: 14, y: -180, w: 80, h: 110 }, superGanho: 60, som: 'chute' },
  };
  // o golpe próprio de cada marido: nome e desenhos para a tela, e o comando (parecido com o do golpe
  // clássico que o inspirou) como aparece na tela, para quem olha para a direita
  const ASSINATURAS = {
    Nego: { golpe: 'surfe', nome: 'ONDA PERFEITA!', itens: ['duelo_prancha'], comando: 'segure ←, depois → + B' },
    Bruno: { golpe: 'espuma', nome: 'BANHO DE ESPUMA!', itens: ['duelo_garrafa'], comando: '← ↙ ↓ ↘ → + A' },
    Jureg: { golpe: 'martelo', nome: 'CEM MARTELADAS!', itens: ['luta_martelo'], comando: 'A sem parar, bem rápido' },
    Castelo: { golpe: 'mortal', nome: 'MORTAL NEON!', itens: [], comando: 'segure ↓, depois ↑ + B' },
    Kitcao: { golpe: 'cortada', nome: 'SAQUE VIAGEM!', itens: ['duelo_volei'], comando: '↓ ↘ → + B' },
    Sulei: { golpe: 'ciclo', nome: 'CICLO COMPLETO!', itens: ['pano'], comando: '→ ↘ ↓ ↙ ← + A (colado)' },
    Braulio: { golpe: 'sumico', nome: 'TRUQUE DE MÁGICA!', itens: ['duelo_carta_vermelha', 'duelo_carta_azul', 'duelo_carta_verde'], comando: '→ ↓ ↘ + B' },
  };
  const SEM_ASSINATURA = { golpe: 'voadora', nome: 'VOADORA!', itens: [], comando: '↓ ↘ → + B' };
  const assinaturaDe = (nome) => (Object.prototype.hasOwnProperty.call(ASSINATURAS, nome) ? ASSINATURAS[nome] : SEM_ASSINATURA);
  const CARGA = 36; // quadros segurando a direção nos golpes de carga (0,6 s)
  const CARGA_SURFE = 50; // o surfe atravessa a tela: carga maior, para não virar o único golpe da luta
  const SOLTA = 14; // depois de soltar, quadros para a direção contrária e para o botão
  const RECENTE = 22; // o botão vem até tantos quadros depois de chegar na última direção do comando
  const TOQUES = { n: 6, janela: 40, recarga: 200 }; // apertos de A do martelo, em quantos quadros
  // dano dos especiais feitos pelo botão Especial (o comando de meia-lua dá o dano cheio)
  const FACIL = 0.8;
  const RECARGA_FACIL = 75; // quadros até o botão Especial soltar outro projétil (o comando de meia-lua não espera)
  const RASPAO = 1 / 6; // dano que os especiais tiram mesmo na defesa
  // dano a cada golpe do mesmo combo (o super nunca cai abaixo de 50%)
  const ESCALA = [1, 1, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3];
  const escala = (n, g) => Math.max(g.super ? 0.5 : 0, ESCALA[Math.min(ESCALA.length - 1, n - 1)]);
  const CHAO_QUADROS = 34; // derrubado: quadros deitado
  const LEVANTA = 18; // levantando (invulnerável)
  const ESCAPE = 22; // quadros para escapar do agarrão (A + B; a tela avisa)
  const LEVANTA_AGARRAO = 8; // depois de levantar, mais tantos quadros sem poder ser agarrado
  const BUFFER = 9; // um botão apertado fica valendo por tantos quadros (o relógio da luta para no impacto)
  // A e B com até 3 quadros de diferença (50 ms) contam como apertados juntos, por dois caminhos:
  // com o lutador livre, o primeiro botão já começa o soco/chute e o outro, até o quadro KARA desse
  // golpe, o troca pelo agarrão; com os dois guardados (ele ainda não podia agir), vale JUNTOS.
  // Os dois são o mesmo número de propósito: antes JUNTOS era 4, mas na prática valia o 3 do KARA.
  const JUNTOS = 3;
  const KARA = JUNTOS;
  const CADEIA = { soco: ['soco', 'chute', 'socoBaixo'], socoBaixo: ['socoBaixo', 'rasteira', 'soco'] }; // soco encadeia
  const CONTRA = { dano: 1.2, atord: 4, parada: 14 }; // acertar o rival no meio do golpe dele
  const PASSO = 12; // cada direção da meia-lua vale por tantos quadros

  // ---------------------------------------------------------------- comandos
  // Direções no teclado numérico, relativas a quem olha para a direita: 6 = frente, 4 = trás,
  // 8 = cima, 2 = baixo, 3 = baixo-frente... 5 = parado.
  function direcao(e, lado) {
    const fr = lado > 0 ? e.right : e.left, tr = lado > 0 ? e.left : e.right;
    const h = fr && !tr ? 1 : tr && !fr ? -1 : 0;
    const v = e.up && !e.down ? 1 : e.down && !e.up ? -1 : 0;
    return 5 + h + v * 3;
  }
  const BAIXOS = [1, 2, 3], CIMAS = [7, 8, 9];
  // procura, de trás para frente no histórico, cada passo (lista de direções aceitas) em até PASSO quadros
  // cada direção conta pelo quadro em que terminou (segurar ↓ agachado e depois fazer ↘→ vale)
  function achou(hist, agora, passos, janela) {
    let i = hist.length - 1, limite = agora - (janela || PASSO);
    for (let p = passos.length - 1; p >= 0; p--) {
      let ok = false;
      for (; i >= 0; i--) {
        const fim = i + 1 < hist.length ? hist[i + 1].q : agora;
        if (fim < limite) return false;
        if (passos[p].includes(hist[i].d)) {
          // chegou na última direção há muito tempo e segue com ela: é alguém andando ou defendendo, não um comando
          if (p === passos.length - 1 && hist[i].q < agora - RECENTE) return false;
          ok = true; limite = hist[i].q - PASSO; i--; break;
        }
      }
      if (!ok) return false;
    }
    return true;
  }
  const MEIA = [[2, 1, 3], [3, 6], [6]]; // ↓ ↘ → (o ↘ pode ficar de fora)
  const COMANDOS = {
    super: [[2, 1, 3], [6, 3], [2, 1, 3], [6, 3]],
    subida: [[6], [2, 3], [3]],
    projetil: [[2, 1], [3], [6, 9]],
    projetilCurto: [[2, 1], [6, 9]],
    investida: [[2, 3], [1, 4], [4, 7]],
    investidaCurta: [[2], [4, 7]], // ↓ ← sem a diagonal
    espuma: [[4, 1], [2, 1, 3], [6, 9]], // meia-volta: ← ↙ ↓ ↘ → (as diagonais podem ficar de fora)
    ciclo: [[6, 3], [2, 1, 3], [4, 7]],
  };
  const DEFESA_LONGA = 24;
  // carga: segurou uma das direções de 'segura' por CARGA quadros e foi para 'solta' há pouco
  function carregou(hist, agora, segura, solta, carga) {
    let i = hist.length - 1;
    const fim = (k) => (k + 1 < hist.length ? hist[k + 1].q : agora);
    while (i >= 0 && !solta.includes(hist[i].d)) i--;
    // chegou na direção contrária há pouco (quem segura → andando e chuta quer o chute); virar de lado com a
    // mesma direção apertada (o rival passou por cima) não conta como soltar a carga
    if (i < 0 || fim(i) < agora - SOLTA || hist[i].q < agora - RECENTE || hist[i].virou) return false;
    const foi = hist[i--].q;
    while (i >= 0 && !segura.includes(hist[i].d)) i--;
    if (i < 0 || fim(i) < foi - SOLTA) return false;
    const ate = fim(i);
    while (i > 0 && segura.includes(hist[i - 1].d)) i--;
    return ate - hist[i].q >= (carga || CARGA);
  }
  // o golpe próprio do marido, pelo comando dele
  function assinaturaDoComando(f, botao, agora) {
    const h = f.hist;
    if (botao === 'b') {
      if (f.assina === 'surfe') return carregou(h, agora, [4, 1, 7], [6, 3, 9], CARGA_SURFE);
      if (f.assina === 'mortal') return carregou(h, agora, [2, 1, 3], [8, 7, 9]);
      if (f.assina === 'cortada' || f.assina === 'voadora') return achou(h, agora, COMANDOS.projetil, 18) || achou(h, agora, COMANDOS.projetilCurto, 14);
      if (f.assina === 'sumico') return achou(h, agora, COMANDOS.subida, 18);
      return false;
    }
    if (f.assina === 'ciclo') return achou(h, agora, COMANDOS.ciclo, 18);
    if (f.assina === 'martelo') return agora - f.marteloEm > TOQUES.recarga && f.toques.length >= TOQUES.n && agora - f.toques[f.toques.length - TOQUES.n] <= TOQUES.janela;
    if (f.assina === 'espuma') {
      if (!achou(h, agora, COMANDOS.espuma, 18)) return false;
      // quem estava só defendendo (← por muito tempo) e fez ↓↘→ quer o projétil
      let i = h.length - 1;
      while (i > 0 && !(h[i].d === 4 || h[i].d === 1)) i--;
      const fim = i + 1 < h.length ? h[i + 1].q : agora;
      while (i > 0 && (h[i - 1].d === 4 || h[i - 1].d === 1)) i--;
      return fim - h[i].q <= DEFESA_LONGA;
    }
    return false;
  }
  // botão de golpe apertado agora com uma meia-lua antes: devolve o especial (ou null)
  function especialDoComando(f, botao, agora) {
    const h = f.hist;
    if (botao === 'a') {
      if (f.super >= SUPER && achou(h, agora, COMANDOS.super, 44)) return 'super';
      if (f.assina !== 'martelo' && assinaturaDoComando(f, 'a', agora)) return f.assina;
      const sub = achou(h, agora, COMANDOS.subida, 18);
      const proj = achou(h, agora, COMANDOS.projetil, 18) || achou(h, agora, COMANDOS.projetilCurto, 14);
      if (sub && proj) {
        // os dois cabem (andou para frente e fez ↓↘→): vale o projétil se a frente veio depois do último baixo
        let i = h.length - 1;
        while (i >= 0 && !BAIXOS.includes(h[i].d)) i--;
        const frenteDepois = h.slice(i + 1).some((x) => x.d === 6 || x.d === 9);
        return frenteDepois ? 'projetil' : 'subida';
      }
      if (sub) return 'subida';
      if (proj) return 'projetil';
      if (f.assina === 'martelo' && assinaturaDoComando(f, 'a', agora)) return f.assina; // as meias-luas valem antes
    }
    if (botao === 'b' && assinaturaDoComando(f, 'b', agora)) return f.assina;
    if (botao === 'b' && (achou(h, agora, COMANDOS.investida, 18) || achou(h, agora, COMANDOS.investidaCurta, 14))) return 'investida';
    return null;
  }
  // botão Especial: a direção escolhe o golpe
  function especialFacil(f, d) {
    if (BAIXOS.includes(d)) return f.super >= SUPER ? 'super' : 'projetil';
    if (CIMAS.includes(d)) return 'subida';
    if (d === 6) return 'investida';
    return 'projetil';
  }

  // ---------------------------------------------------------------- estado
  function lutador(t, assina) {
    return {
      t, assina: assina || null, toques: [], marteloEm: -999, x: 0, y: CHAO, vx: 0, vy: 0, lado: t === 0 ? 1 : -1,
      vida: VIDA, vidaVermelha: VIDA, super: 0, rounds: 0,
      estado: 'livre', q: 0, golpe: null, gq: 0, acertos: 0, proxAcerto: 0, facil: false,
      agachado: false, noAr: false, puloVx: 0, golpeNoAr: false, defende: false,
      combo: 0, invul: 0, agarradoPor: null,
      hist: [{ d: 5, q: 0 }], ant: {}, pend: {}, pendDir: {}, cadeia: 0, karaBotao: null, querAgarrar: false, ultimoFrente: -99, ultimoTras: -99, ultimaDir: 5,
      dano: 0, // dano tomado neste round (para o "PERFEITO!")
    };
  }

  // opts.assinaturas: o golpe próprio de cada time (assinaturaDe(nome).golpe); sem isso, ninguém tem
  function nova(opts) {
    opts = opts || {};
    const est = {
      q: 0, round: 0, fase: 'intro', faseQ: 0, relogio: TEMPO * FPS, parada: 0, congela: 0, congelaDe: null,
      lutadores: [0, 1].map((t) => lutador(t, (opts.assinaturas || [])[t])), proj: [], vencedor: undefined, vencedorRound: null,
      rng: opts.rng || Math.random,
    };
    novoRound(est);
    return est;
  }

  function novoRound(est) {
    est.round++;
    est.fase = 'intro'; est.faseQ = 0; est.relogio = TEMPO * FPS; est.proj = []; est.parada = 0; est.congela = 0;
    est.vencedorRound = null;
    est.lutadores.forEach((f, i) => {
      Object.assign(f, {
        x: i === 0 ? 300 : W - 300, y: CHAO, vx: 0, vy: 0, lado: i === 0 ? 1 : -1, vida: VIDA, vidaVermelha: VIDA,
        estado: 'livre', q: 0, golpe: null, gq: 0, agachado: false, noAr: false, combo: 0, invul: 0, agarradoPor: null,
        defende: false, golpeNoAr: false, dano: 0, pend: {}, toques: [], marteloEm: -999, preso: null, querAgarrar: false, semAgarrao: 0, recargaFacil: 0, recuo: null, cadeia: 0, karaBotao: null, golpe: null,
      });
    });
  }

  // ---------------------------------------------------------------- caixas
  function corpoDe(f) {
    if (f.estado === 'deitado' || f.estado === 'levantando' || f.estado === 'ko') return null;
    const c = f.noAr ? CORPO.ar : (f.agachado || (f.golpe && f.golpe.baixo) ? CORPO.baixo : CORPO.pe);
    return mundo(f, c);
  }
  function mundo(f, c) {
    const x = f.lado > 0 ? f.x + c.x : f.x - c.x - c.w;
    return { x, y: f.y + c.y, w: c.w, h: c.h };
  }
  // encostar exatamente na borda não conta. A folga EPS evita que o arredondamento decida a borda
  // (x num lado, W - x no outro): sem ela, o mesmo lance acertava de um lado e não do outro.
  const EPS = 1e-6;
  // distância na horizontal arredondada, pelo mesmo motivo: de um lado dava 124 e do outro 124,0000001
  const distX = (a, b) => Math.round(Math.abs(a.x - b.x) * 1e6) / 1e6;
  const cruza = (a, b) => a && b && a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS && a.y < b.y + b.h - EPS && b.y < a.y + a.h - EPS;
  const ativo = (f) => f.golpe && f.gq > f.golpe.ini && f.gq <= f.golpe.ini + f.golpe.ativo;

  // ---------------------------------------------------------------- golpes
  function comecarGolpe(est, f, nome, facil, ev) {
    const g = GOLPES[nome];
    f.estado = 'golpe'; f.golpe = Object.assign({ nome }, g); f.gq = 0; f.acertos = 0; f.proxAcerto = 0; f.facil = !!facil;
    f.golpeLancado = false;
    if (facil && nome === 'projetil') f.recargaFacil = RECARGA_FACIL + g.ini + g.rec;
    if (facil && nome === 'subida') f.golpe.invul = null; // pelo botão Especial não fura golpes (senão vira botão de pânico)
    if (g.ar) f.golpeNoAr = true;
    else f.agachado = !!g.baixo; // em pé, mesmo que o comando termine em ↓ ou ↘
    if (!g.ar && !g.vy) f.vx = 0;
    if (g.especial) ev.push({ tipo: 'especial', t: f.t, golpe: nome, facil: !!facil });
    if (g.super) {
      f.super = 0;
      est.congela = g.congela; est.congelaDe = f.t;
      ev.push({ tipo: 'super', t: f.t });
    }
    if (!g.especial && !g.agarra) ev.push({ tipo: 'whoosh', t: f.t });
  }

  // o lutador pode começar um golpe agora? (livre no chão, ou no ar sem ter golpeado neste pulo)
  function podeAgir(f) {
    if (f.estado === 'livre') return true;
    if (f.estado === 'pulo' && f.q > 0) return true; // no ar (golpe aéreo)
    return false;
  }
  // cancelamento: golpe normal que encostou (acerto ou defesa) pode virar especial
  const podeCancelar = (f) => f.estado === 'golpe' && f.golpe.cancela && f.acertos > 0 && f.gq <= f.golpe.ini + f.golpe.ativo + 6;
  const normal = (nome) => ['soco', 'chute', 'socoBaixo', 'rasteira'].includes(nome);

  function lerEntrada(est, f, e) {
    const d = direcao(e, f.lado), tecla = direcao(e, 1);
    if (d !== f.ultimaDir) {
      f.hist.push({ d, q: est.q, virou: f.lado !== f.ladoLido && f.tecla === tecla }); // virou: só mudou o lado
      if (f.hist.length > 32) f.hist.shift();
      // toques duplos (corrida e passo para trás)
      if (d === 6 && f.ultimaDir === 5) { if (est.q - f.ultimoFrente <= MOV.toqueDuplo) f.pend.corrida = est.q; f.ultimoFrente = est.q; }
      if (d === 4 && f.ultimaDir === 5) { if (est.q - f.ultimoTras <= MOV.toqueDuplo) f.pend.passoTras = est.q; f.ultimoTras = est.q; }
      f.ultimaDir = d;
    }
    for (const b of ['a', 'b', 'esp']) {
      if (e[b] && !f.ant[b]) { f.pend[b] = est.q; f.pendDir[b] = d; if (b === 'a') f.toques = f.toques.concat(est.q).slice(-TOQUES.n); } // apertou agora (e com que direção)
      if (f.pend[b] != null && est.q - f.pend[b] > BUFFER) delete f.pend[b];
    }
    for (const k of ['corrida', 'passoTras']) if (f.pend[k] != null && est.q - f.pend[k] > BUFFER) delete f.pend[k];
    f.ant = { a: !!e.a, b: !!e.b, esp: !!e.esp };
    f.ladoLido = f.lado; f.tecla = tecla;
    f.dir = d;
    return d;
  }

  // decide o que o lutador faz com os botões guardados
  function decidir(est, f, o, ev) {
    const d = f.dir;
    const p = f.pend;
    const consumir = (...ks) => ks.forEach((k) => delete p[k]);
    const juntos = p.a != null && p.b != null && Math.abs(p.a - p.b) <= JUNTOS;
    // escapar do agarrão
    if (f.estado === 'agarrado') {
      if (juntos && f.q <= ESCAPE && !(o.preso && o.preso.semEscape)) { escapar(est, f, o, ev); consumir('a', 'b'); }
      return;
    }
    // apertou o outro botão logo depois do soco/chute: vira agarrão
    if (f.estado === 'golpe' && f.golpe && normal(f.golpe.nome) && f.gq <= KARA && !f.noAr && f.karaBotao && p[f.karaBotao === 'a' ? 'b' : 'a'] != null && distX(o, f) <= GOLPES.agarrao.alcance) {
      consumir('a', 'b');
      comecarGolpe(est, f, 'agarrao', false, ev);
      return;
    }
    // o botão veio um nada antes da última seta (→ + B com o B adiantado): o soco ou chute que mal começou vira o especial
    if (f.estado === 'golpe' && f.golpe && normal(f.golpe.nome) && f.gq <= KARA && !f.noAr && f.karaBotao && f.hist[f.hist.length - 1].q >= est.q - f.gq) {
      const esp = especialDoComando(f, f.karaBotao, est.q);
      if (esp && esp !== 'martelo' && !(esp === 'ciclo' && ['atordoado', 'defendendo'].includes(o.estado)) && !(GOLPES[esp].lanca && est.proj.some((pr) => pr.dono === f.t))) { consumir('a', 'b'); comecarGolpe(est, f, esp, false, ev); return; }
    }
    const cancelar = podeCancelar(f);
    // ↑ + B: o pulo sai no ↑, então o mortal ainda vale no comecinho dele
    if (f.assina === 'mortal' && p.b != null && (f.estado === 'preparo' || (f.estado === 'pulo' && f.q <= 12)) && assinaturaDoComando(f, 'b', est.q)) {
      consumir('a', 'b');
      comecarGolpe(est, f, 'mortal', false, ev);
      return;
    }
    if (!podeAgir(f) && !cancelar) return;
    const noChao = !f.noAr;
    // especiais (comando ou botão Especial)
    if (noChao) {
      let esp = null, facil = false;
      if (p.esp != null) {
        esp = especialFacil(f, d); facil = true;
        if (esp === 'projetil' && f.recargaFacil > 0) { esp = null; consumir('esp'); }
      }
      else if (p.a != null) esp = especialDoComando(f, 'a', est.q);
      else if (p.b != null) esp = especialDoComando(f, 'b', est.q);
      if (esp === 'ciclo' && cancelar) esp = null; // quem está apanhando não pode ser agarrado: sairia no vazio
      if (esp && GOLPES[esp].lanca && est.proj.some((pr) => pr.dono === f.t)) esp = null; // um projétil por vez
      if (esp) { consumir('a', 'b', 'esp'); comecarGolpe(est, f, esp, facil, ev); return; }
    }
    // agarrão: A + B juntos, colado no rival
    const perto = distX(o, f) <= GOLPES.agarrao.alcance;
    if (noChao && juntos && !cancelar && perto) {
      consumir('a', 'b');
      comecarGolpe(est, f, 'agarrao', false, ev);
      return;
    }
    if (juntos && !perto) delete p.a; // de longe, A + B é só o chute
    if (p.a != null || p.b != null) {
      const qual = p.a != null && (p.b == null || p.a <= p.b) ? 'a' : 'b';
      const dd = f.pendDir[qual] != null ? f.pendDir[qual] : d; // a direção de quando o botão foi apertado
      let nome;
      if (!noChao) { if (f.golpeNoAr) return; nome = qual === 'a' ? 'socoAr' : 'chuteAr'; }
      else if (BAIXOS.includes(dd)) nome = qual === 'a' ? 'socoBaixo' : 'rasteira';
      else nome = qual === 'a' ? 'soco' : 'chute';
      // durante um soco que encostou: só encadeia golpes da lista (soco > soco > chute)
      if (cancelar) {
        if (!(CADEIA[f.golpe.nome] || []).includes(nome) || f.cadeia >= 3) return;
        f.cadeia++;
      } else f.cadeia = 1;
      delete p[qual];
      comecarGolpe(est, f, nome, false, ev);
      f.karaBotao = qual;
      return;
    }
    if (cancelar) return;
    if (f.estado !== 'livre') return;
    // corrida e passo para trás
    if (p.corrida != null) { consumir('corrida'); f.estado = 'corrida'; f.q = 0; ev.push({ tipo: 'poeira', t: f.t, x: f.x, y: CHAO }); return; }
    if (p.passoTras != null) { consumir('passoTras'); f.estado = 'passoTras'; f.q = 0; f.invul = MOV.passoTras.invul; return; }
    // pulo
    if (CIMAS.includes(d)) {
      f.estado = 'preparo'; f.q = 0; f.puloVx = d === 9 ? MOV.puloVx : d === 7 ? -MOV.puloVx : 0;
      return;
    }
    // andar, agachar, defender
    f.agachado = BAIXOS.includes(d);
    f.defende = d === 4 || d === 1;
    if (f.agachado) f.vx = 0;
    else if (d === 6) f.vx = MOV.anda * f.lado;
    else if (d === 4) f.vx = -MOV.recua * f.lado;
    else f.vx = 0;
    // defesa de perto: segurando para trás com golpe do rival vindo, fica parado em guarda
    // (o rival como estava no começo do quadro: senão só o Time B via o golpe que o A começou agora)
    if (d === 4 && ameaca(est, f, (est.antes && est.antes[o.t]) || o)) f.vx = 0;
  }
  function ameaca(est, f, o) {
    if (o.estado === 'golpe' && o.golpe && o.gq <= o.golpe.ini + o.golpe.ativo && distX(o, f) < 260) return true;
    return est.proj.some((pr) => pr.dono !== f.t && distX(pr, f) < 220);
  }

  function escapar(est, f, o, ev) {
    for (const x of [f, o]) { x.estado = 'livre'; x.q = 0; x.golpe = null; x.agarradoPor = null; x.invul = 0; }
    f.vx = -8 * f.lado; o.vx = -8 * o.lado;
    f.estado = 'empurrado'; o.estado = 'empurrado'; f.q = 0; o.q = 0;
    ev.push({ tipo: 'escapou', t: f.t, x: (f.x + o.x) / 2, y: CHAO - 160 });
  }

  // ---------------------------------------------------------------- física de cada estado
  function mover(est, f, o, ev) {
    f.q++;
    if (f.invul > 0) f.invul--;
    if (f.semAgarrao > 0) f.semAgarrao--;
    if (f.recargaFacil > 0) f.recargaFacil--;
    switch (f.estado) {
      case 'livre':
        f.x += f.vx;
        break;
      case 'corrida':
        f.x += MOV.corrida.vx * f.lado * (1 - f.q / (MOV.corrida.quadros + 4));
        if (f.q >= MOV.corrida.quadros) f.estado = 'livre';
        break;
      case 'passoTras':
        f.x += MOV.passoTras.vx * f.lado * (1 - f.q / (MOV.passoTras.quadros + 4));
        if (f.q >= MOV.passoTras.quadros) f.estado = 'livre';
        break;
      case 'empurrado':
        f.x += f.vx; f.vx *= 0.8;
        if (f.q >= 12) { f.estado = 'livre'; f.vx = 0; }
        break;
      case 'preparo':
        if (f.q >= MOV.puloPrep) { f.estado = 'pulo'; f.q = 0; f.noAr = true; f.vy = MOV.puloVy; f.vx = f.puloVx * f.lado; f.golpeNoAr = false; f.agachado = false; ev.push({ tipo: 'pulo', t: f.t }); }
        break;
      case 'pulo':
        f.x += f.vx; f.y += f.vy; f.vy += MOV.gravidade;
        if (f.y >= CHAO) aterrissar(f, ev, MOV.aterrissa);
        break;
      case 'aterrissa':
        if (f.q >= f.espera) { f.estado = 'livre'; f.vx = 0; }
        break;
      case 'golpe': moverGolpe(est, f, o, ev); break;
      case 'atordoado':
        f.x += f.vx; f.vx *= 0.82;
        if (f.q >= f.espera) { f.estado = 'livre'; f.combo = 0; f.vx = 0; }
        break;
      case 'defendendo':
        f.x += f.vx; f.vx *= 0.82;
        if (f.q >= f.espera) { f.estado = 'livre'; f.vx = 0; }
        break;
      case 'caindo':
        f.x += f.vx; f.y += f.vy; f.vy += MOV.gravidade;
        if (f.y >= CHAO) {
          f.y = CHAO; f.vy = 0; f.vx = 0; f.noAr = false; f.q = 0;
          f.estado = f.vida <= 0 ? 'ko' : 'deitado';
          ev.push({ tipo: 'queda', t: f.t, x: f.x, y: CHAO });
        }
        break;
      case 'deitado':
        if (f.q >= CHAO_QUADROS) { f.estado = 'levantando'; f.q = 0; f.invul = LEVANTA + 2; }
        break;
      case 'levantando':
        if (f.q >= LEVANTA) { f.estado = 'livre'; f.combo = 0; f.agachado = false; f.semAgarrao = LEVANTA_AGARRAO; }
        break;
      case 'agarrado':
        // quem agarra cuida (moverAgarrando); se ele levou um golpe no meio, solta
        if (o.estado !== 'agarrando') { f.estado = 'livre'; f.agarradoPor = null; f.q = 0; }
        break;
      case 'ko': case 'vitoria': case 'derrota':
        break;
    }
  }

  function aterrissar(f, ev, espera) {
    f.y = CHAO; f.vy = 0; f.noAr = false; f.vx = 0; f.golpe = null;
    f.estado = 'aterrissa'; f.q = 0; f.espera = espera;
    ev.push({ tipo: 'poeira', t: f.t, x: f.x, y: CHAO });
  }

  function moverGolpe(est, f, o, ev) {
    const g = f.golpe;
    f.gq++;
    if (g.nome === 'martelo') { f.toques = []; f.marteloEm = est.q; } // para repetir, tem de bater de novo depois que acabar
    if (g.invul && f.gq >= g.invul[0] && f.gq <= g.invul[1]) f.invul = Math.max(f.invul, 1);
    if (g.ar) { // golpe no ar: continua o pulo; acaba ao tocar o chão
      f.x += f.vx; f.y += f.vy; f.vy += MOV.gravidade;
      if (f.y >= CHAO) { aterrissar(f, ev, MOV.aterrissa); return; }
      if (f.gq > g.ini + g.ativo) { f.estado = 'pulo'; f.golpe = null; f.q = 1; }
      return;
    }
    if (g.vy) { // golpe para cima: sobe nos ativos e cai na recuperação
      if (f.gq === g.ini + 1) {
        // saindo do comecinho de um pulo (o mortal), só o impulso que falta para a altura de sempre: senão passa por cima de todos
        const falta = Math.max(0, g.vy * g.vy / (2 * MOV.gravidade) - (CHAO - f.y));
        f.vy = f.noAr ? -Math.sqrt(2 * MOV.gravidade * falta) : g.vy; f.vx = g.vx * f.lado; f.noAr = true;
      }
      if (f.noAr) {
        f.x += f.vx; f.y += f.vy; f.vy += MOV.gravidade;
        if (f.y >= CHAO && f.gq > g.ini + 1) { f.y = CHAO; f.vy = 0; f.vx = 0; f.noAr = false; ev.push({ tipo: 'poeira', t: f.t, x: f.x, y: CHAO }); }
      }
      if (f.gq > g.ini + g.ativo + g.rec && !f.noAr) { f.estado = 'livre'; f.golpe = null; }
      return;
    }
    if (g.some && f.gq === g.some[1]) { // reaparece atrás do rival (sem espaço atrás dele, na frente)
      const xo = est.xs[o.t]; // onde ele estava no começo do quadro: não depende de quem move primeiro
      const s = Math.abs(xo - f.x) < 1 ? f.lado : xo > f.x ? 1 : -1; // o rival pode ter pulado por cima
      let x = xo + 104 * s;
      if (x < PAREDE[0] || x > PAREDE[1]) { x = xo - 104 * s; f.lado = s; } else f.lado = -s;
      f.x = x;
      ev.push({ tipo: 'reaparece', t: f.t, x: f.x, y: f.y });
    }
    if (g.vx && f.gq > g.ini && f.gq <= g.ini + g.ativo) f.x += g.vx * f.lado;
    if (g.lanca && f.gq === g.ini + 1 && !f.golpeLancado && est.fase === 'luta') {
      f.golpeLancado = true;
      const l = g.lanca;
      est.proj.push({ dono: f.t, x: f.x + 70 * f.lado, y: CHAO + l.y, vx: l.vx * f.lado, vy: l.vy || 0, g: l.g || 0, w: l.w, h: l.h, dur: l.dur, facil: f.facil, golpe: g.nome, q: 0 });
      ev.push({ tipo: 'projetil', t: f.t });
    }
    if (g.agarra && f.gq === g.ini + 1) f.querAgarrar = true; // resolvido depois, os dois juntos
    if (f.estado === 'agarrando') return;
    if (f.gq > g.ini + g.ativo + g.rec) { f.estado = 'livre'; f.golpe = null; f.vx = 0; }
  }

  // ---------------------------------------------------------------- agarrão
  function agarravel(o) {
    return !o.noAr && o.invul <= 0 && !(o.semAgarrao > 0) && ['livre', 'golpe', 'corrida', 'aterrissa', 'preparo'].includes(o.estado) && !(o.golpe && o.golpe.vy);
  }
  function tentarAgarrar(est, f, o, ev) {
    const g = f.golpe;
    if (distX(o, f) > g.alcance || !agarravel(o)) return; // errou: segue a recuperação
    f.estado = 'agarrando'; f.q = 0; f.preso = g; // preso: o golpe com que ele segura o rival
    o.estado = 'agarrado'; o.q = 0; o.golpe = null; o.agarradoPor = f.t; o.vx = 0;
    o.pend = {};
    ev.push({ tipo: 'agarrou', t: f.t, golpe: g.nome, semEscape: !!g.semEscape });
  }
  function moverAgarrando(est, f, o, ev) {
    f.q++;
    if (o.estado !== 'agarrado') { f.estado = 'livre'; f.golpe = null; return; } // escapou
    if (f.q === ESCAPE + 1) {
      // joga para trás de si
      const g = f.preso || GOLPES.agarrao;
      const dano = Math.round(g.dano);
      aplicarDano(est, o, f, dano, ev, false);
      o.estado = 'caindo'; o.q = 0; o.noAr = true; o.vy = -9; o.vx = -4.6 * f.lado; o.y = CHAO - 40;
      o.x = f.x - 40 * f.lado; o.combo = 1;
      f.super = Math.min(SUPER, f.super + g.superGanho);
      ev.push({ tipo: 'acerto', t: f.t, alvo: o.t, dano, forte: true, x: o.x, y: CHAO - 150, golpe: g.nome || 'agarrao' });
      est.parada = 10;
    }
    if (f.q >= ESCAPE + 18) { f.estado = 'livre'; f.golpe = null; }
  }

  // ---------------------------------------------------------------- acertos
  function aplicarDano(est, o, f, dano, ev, raspao) {
    if (raspao) dano = Math.min(dano, o.vida - 1); // raspão não derruba
    dano = Math.max(0, dano);
    o.vida = Math.max(0, o.vida - dano);
    o.dano += dano;
    f.danoFeito = (f.danoFeito || 0) + dano;
    o.super = Math.min(SUPER, o.super + Math.round(dano * 0.3));
    return dano;
  }

  function defendeu(o, a, g, deOndeX) {
    if (o.noAr || o.invul > 0) return false;
    if (!['livre', 'defendendo'].includes(o.estado)) return false;
    // travado na defesa, continua defendendo sozinho (só a altura depende de estar agachado)
    if (o.estado === 'defendendo') {
      const ag = BAIXOS.includes(o.dir);
      return !(g.nivel === 'baixo' && !ag) && !(g.nivel === 'alto' && ag);
    }
    // segurando para o lado contrário de onde vem o golpe
    const segura = o.lado > 0 ? (deOndeX > o.x ? o.dir === 4 || o.dir === 1 : o.dir === 6 || o.dir === 3)
      : (deOndeX < o.x ? o.dir === 4 || o.dir === 1 : o.dir === 6 || o.dir === 3);
    if (!segura) return false;
    const agachado = o.dir === 1 || o.dir === 3;
    if (g.nivel === 'baixo' && !agachado) return false;
    if (g.nivel === 'alto' && agachado) return false;
    return true;
  }

  // um golpe (corpo a corpo ou projétil) encostou em o
  function contato(est, a, o, g, deOndeX, ev, proj) {
    // para onde o atingido é empurrado; no mesmo x (os dois no canto), para onde quem bate olha
    // (antes ia sempre para a esquerda, e o canto da esquerda não funcionava como o da direita)
    const dir = Math.abs(deOndeX - o.x) < EPS ? a.lado : deOndeX < o.x ? 1 : -1;
    // investida: ao encostar, para de avançar e vai direto para a recuperação
    if (!proj && g.para && a.golpe) a.gq = a.golpe.ini + a.golpe.ativo;
    const facil = proj ? proj.facil : a.facil;
    const mult = g.especial && facil ? FACIL : 1;
    if (defendeu(o, a, g, deOndeX)) {
      o.estado = 'defendendo'; o.q = 0; o.espera = g.bloq; o.agachado = o.dir === 1 || o.dir === 3; o.combo = 0;
      o.vx = (g.empurra / 7) * dir;
      let dano = 0;
      if (g.especial) dano = aplicarDano(est, o, a, Math.round(g.dano * mult * RASPAO), ev, true);
      a.super = Math.min(SUPER, a.super + Math.round(g.superGanho / 2));
      if (!proj && !est.troca) recuoNoCanto(a, o, g, dir);
      est.parada = Math.max(est.parada, proj ? 5 : g.parada - 2);
      ev.push({ tipo: 'defesa', t: a.t, alvo: o.t, dano, x: o.x - 40 * dir, y: CHAO - 150, golpe: g.nome });
      return;
    }
    o.combo = ['atordoado', 'caindo'].includes(o.estado) ? o.combo + 1 : 1;
    // contra-ataque: o rival foi pego no preparo ou no meio do próprio golpe
    const contra = o.combo === 1 && o.estado === 'golpe' && o.golpe && o.gq <= o.golpe.ini + o.golpe.ativo;
    const dano = aplicarDano(est, o, a, Math.round(g.dano * mult * escala(o.combo, g) * (contra ? CONTRA.dano : 1)), ev, false);
    a.super = Math.min(SUPER, a.super + g.superGanho);
    o.golpe = null; o.agarradoPor = null;
    const cai = o.vida <= 0 || o.noAr || g.derruba;
    const forte = g.dano >= 70 || cai;
    if (cai) {
      o.estado = 'caindo'; o.q = 0; o.noAr = true; o.agachado = false;
      o.vy = o.vida <= 0 ? -11 : g.vy ? -12 : -7.5; o.vx = (o.vida <= 0 ? 5 : 3.2) * dir;
      if (o.y >= CHAO) o.y = CHAO - 2;
    } else {
      // atordoamento menor em combos longos (nada de combo infinito)
      o.estado = 'atordoado'; o.q = 0; o.espera = Math.max(8, g.atord + (contra ? CONTRA.atord : 0) - Math.max(0, o.combo - 6)); o.agachado = o.agachado && !o.noAr;
      o.vx = (g.empurra / 7) * dir;
    }
    if (!proj && !est.troca) recuoNoCanto(a, o, g, dir);
    est.parada = Math.max(est.parada, o.vida <= 0 ? 40 : proj ? 6 : contra ? CONTRA.parada : g.parada);
    ev.push({ tipo: 'acerto', t: a.t, alvo: o.t, dano, forte, combo: o.combo, contra, x: (a.x + o.x) / 2 + 20 * dir, y: CHAO - (g.nivel === 'baixo' ? 40 : 160), golpe: g.nome, facil: !!(g.especial && facil) });
  }
  // no canto, quem bate é que recua
  function recuoNoCanto(a, o, g, dir) {
    const noCanto = (dir > 0 && o.x >= PAREDE[1] - 2) || (dir < 0 && o.x <= PAREDE[0] + 2);
    if (noCanto && !a.noAr && a.estado === 'golpe') a.recuo = { vx: -(g.empurra / 7) * dir, q: 8 };
  }

  // o golpe de a encosta em o neste quadro? (só olha; quem aplica é aplicarGolpe, depois dos dois)
  function encostou(a, o) {
    if (a.estado !== 'golpe' || !ativo(a)) return false;
    const g = a.golpe;
    if (g.agarra || g.lanca) return false;
    if (g.golpes) { if (a.acertos >= g.golpes || a.gq < a.proxAcerto) return false; }
    else if (a.acertos) return false;
    if (o.invul > 0 || ['deitado', 'levantando', 'ko', 'agarrado'].includes(o.estado)) return false;
    if (o.estado === 'caindo' && !(g.golpes && a.acertos)) return false; // sem malabarismo, só o super continua
    return cruza(mundo(a, g.caixa), corpoDe(o));
  }
  function aplicarGolpe(est, a, o, g, ev) {
    a.acertos++;
    a.proxAcerto = a.gq + (g.intervalo || 0);
    // o super: os primeiros golpes seguram, o último derruba
    const ultimo = !g.golpes || a.acertos >= g.golpes;
    const gg = g.golpes ? Object.assign({}, g, { derruba: ultimo && g.derruba }) : g;
    if (g.golpes && o.estado === 'caindo') { o.estado = 'atordoado'; o.noAr = false; o.y = CHAO; }
    contato(est, a, o, gg, a.x, ev, null);
  }

  function moverProjeteis(est, ev) {
    for (const p of est.proj) { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.q++; }
    // dois projéteis se anulam
    for (let i = 0; i < est.proj.length; i++) for (let j = i + 1; j < est.proj.length; j++) {
      const a = est.proj[i], b = est.proj[j];
      if (a.dono !== b.dono && Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2) { a.morto = b.morto = true; ev.push({ tipo: 'choque', x: (a.x + b.x) / 2, y: a.y }); }
    }
    for (const p of est.proj) {
      if (p.morto) continue;
      const o = est.lutadores[1 - p.dono], a = est.lutadores[p.dono];
      const caixa = { x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h };
      const podeAcertar = o.invul <= 0 && !['deitado', 'levantando', 'ko', 'agarrado', 'caindo'].includes(o.estado);
      if (podeAcertar && cruza(caixa, corpoDe(o))) {
        p.morto = true;
        contato(est, a, o, Object.assign({ nome: p.golpe }, GOLPES[p.golpe]), p.x - p.vx * 3, ev, p);
      }
      if (p.x < -60 || p.x > W + 60 || p.q > p.dur) p.morto = true;
      if (!p.morto && p.g && p.y > CHAO - p.h / 2) { p.morto = true; ev.push({ tipo: 'poeira', t: p.dono, x: p.x, y: CHAO }); } // a bola quicou
    }
    est.proj = est.proj.filter((p) => !p.morto);
  }

  // corpos não se atravessam; paredes; virar para o rival
  // os dois no mesmo x: quem fica à esquerda? (+1: o Time A). Pelo lado para onde olham, e não pelo
  // índice: virados um para o outro, cada um fica do lado que olha; virados para o mesmo lado (um
  // caído, por exemplo), quem está golpeando fica atrás do outro; senão, quem estava caído fica do
  // lado da parede mais perto e o outro vai para fora.
  function desempateLado(a, b) {
    if (a.lado !== b.lado) return a.lado > 0 ? 1 : -1;
    const ga = a.estado === 'golpe', gb = b.estado === 'golpe';
    if (ga !== gb) return (ga ? 1 : -1) * a.lado;
    const caido = (f) => ['deitado', 'levantando', 'ko'].includes(f.estado);
    if (caido(a) !== caido(b)) return caido(a) === (a.x < W / 2) ? 1 : -1;
    return a.lado > 0 ? 1 : -1; // tudo igual: não há como decidir sem o índice
  }
  function separar(est) {
    const [a, b] = est.lutadores;
    const pertoV = Math.abs(a.y - b.y) < 150;
    if (pertoV && !['deitado', 'ko'].includes(a.estado) && !['deitado', 'ko'].includes(b.estado)) {
      const d = b.x - a.x, falta = LARGURA - Math.abs(d);
      if (falta > 0) {
        const s = d === 0 ? desempateLado(a, b) : Math.sign(d);
        a.x -= (falta / 2) * s; b.x += (falta / 2) * s;
      }
    }
    for (const f of est.lutadores) {
      if (f.recuo) { f.x += f.recuo.vx; f.recuo.vx *= 0.8; if (--f.recuo.q <= 0) f.recuo = null; }
      f.x = Math.max(PAREDE[0], Math.min(PAREDE[1], f.x));
    }
    // se um ficou na parede e o outro colado, empurra o de fora
    const d = b.x - a.x;
    const deitado = ['deitado', 'ko'].includes(a.estado) || ['deitado', 'ko'].includes(b.estado);
    if (pertoV && !deitado && Math.abs(d) < LARGURA) {
      // os dois na parede: quem fica nela sai do desempate, não do índice
      const aDentro = (p) => (a.x === b.x ? (desempateLado(a, b) > 0) === (p === PAREDE[0]) : Math.abs(a.x - p) < Math.abs(b.x - p));
      if (a.x <= PAREDE[0] || b.x <= PAREDE[0]) { const den = aDentro(PAREDE[0]) ? a : b, fora = den === a ? b : a; fora.x = den.x + LARGURA; }
      else if (a.x >= PAREDE[1] || b.x >= PAREDE[1]) { const den = aDentro(PAREDE[1]) ? a : b, fora = den === a ? b : a; fora.x = den.x - LARGURA; }
    }
    for (const f of est.lutadores) {
      const o = est.lutadores[1 - f.t];
      if (['livre', 'aterrissa', 'atordoado', 'defendendo', 'levantando', 'preparo'].includes(f.estado) && !f.noAr && distX(o, f) > 4) f.lado = o.x > f.x ? 1 : -1;
    }
  }

  // ---------------------------------------------------------------- fim de round
  function checarFim(est, ev) {
    const [a, b] = est.lutadores;
    const ko = [a.vida <= 0, b.vida <= 0];
    let venc;
    if (ko[0] || ko[1]) {
      venc = ko[0] && ko[1] ? -1 : ko[0] ? 1 : 0;
      ev.push({ tipo: 'ko', vencedor: venc });
    } else if (est.relogio <= 0) {
      const pa = a.vida, pb = b.vida;
      venc = pa === pb ? -1 : pa > pb ? 0 : 1;
      ev.push({ tipo: 'tempo', vencedor: venc });
    } else return;
    est.fase = 'fimRound'; est.faseQ = 0; est.vencedorRound = venc;
    est.proj = [];
    // agarrão no meio: acaba sem dano (o round já tem dono)
    for (const f of est.lutadores) {
      f.querAgarrar = false;
      if (f.estado === 'agarrando' || f.estado === 'agarrado') { f.estado = 'livre'; f.golpe = null; f.agarradoPor = null; f.q = 0; }
    }
    if (venc >= 0) est.lutadores[venc].rounds++; // empate não dá o round a ninguém
    if (venc >= 0 && est.lutadores[venc].dano === 0) ev.push({ tipo: 'perfeito', t: venc });
  }

  function vencedorDaPartida(est) {
    const [a, b] = est.lutadores;
    if (Math.max(a.rounds, b.rounds) >= VENCE && a.rounds !== b.rounds) return a.rounds > b.rounds ? 0 : 1;
    if (est.round >= MAX_ROUNDS) { // empates seguidos: mais rounds; depois, quem bateu mais na partida
      if (a.rounds !== b.rounds) return a.rounds > b.rounds ? 0 : 1;
      const da = a.danoFeito || 0, db = b.danoFeito || 0;
      return da === db ? null : da > db ? 0 : 1;
    }
    return undefined;
  }

  // ---------------------------------------------------------------- um quadro
  // ordem de mover: quem agarra por último. Quem arremessa põe o outro em 'caindo'; se o arremessado
  // ainda fosse mover depois, andaria um quadro de queda a mais, e só quando o Time A arremessa.
  const naOrdem = (est) => {
    const [a, b] = est.lutadores;
    return a.estado === 'agarrando' ? [b, a] : [a, b];
  };
  // entradas: [ {up,down,left,right,a,b,esp}, {...} ] (o que está apertado agora em cada time)
  function passo(est, entradas) {
    const ev = [];
    est.q++;
    const [a, b] = est.lutadores;
    if (est.fase === 'fim') return ev;
    if (est.fase === 'intro') {
      est.faseQ++;
      if (est.faseQ === 1) ev.push({ tipo: 'round', round: est.round });
      if (est.faseQ === 100) ev.push({ tipo: 'lutem' });
      if (est.faseQ >= 100) { est.fase = 'luta'; est.lutadores.forEach((f) => { f.toques = []; }); } // apertos do "ROUND 1" não valem
      // lê os botões só para guardar o histórico (nada de golpe antes do LUTEM)
      for (const f of est.lutadores) { lerEntrada(est, f, entradas[f.t] || {}); f.pend = {}; }
      return ev;
    }
    if (est.fase === 'fimRound') {
      est.faseQ++;
      for (const f of naOrdem(est)) {
        const o = est.lutadores[1 - f.t];
        if (f.estado === 'agarrando') moverAgarrando(est, f, o, ev); else mover(est, f, o, ev);
        if (f.estado === 'livre' || f.estado === 'aterrissa' || f.estado === 'atordoado' || f.estado === 'defendendo' || f.estado === 'golpe') {
          if (f.estado === 'livre' || f.estado === 'aterrissa') {
            f.estado = est.vencedorRound === f.t ? 'vitoria' : (est.vencedorRound === -1 || f.vida > 0 ? 'derrota' : f.estado);
            f.q = 0; f.vx = 0;
          }
        }
      }
      separar(est);
      for (const f of est.lutadores) if (f.vidaVermelha > f.vida) f.vidaVermelha = Math.max(f.vida, f.vidaVermelha - 8);
      if (est.faseQ >= 200) {
        const v = vencedorDaPartida(est);
        if (v !== undefined) { est.fase = 'fim'; est.vencedor = v; ev.push({ tipo: 'fim', vencedor: v }); }
        else novoRound(est);
      }
      return ev;
    }
    // luta
    // super e impacto: tudo congela, inclusive o relógio da luta (os botões guardados não vencem)
    if (est.congela > 0) {
      est.congela--; est.q--;
      for (const f of est.lutadores) lerEntrada(est, f, entradas[f.t] || {});
      return ev;
    }
    if (est.parada > 0) {
      est.parada--; est.q--;
      for (const f of est.lutadores) lerEntrada(est, f, entradas[f.t] || {});
      for (const f of est.lutadores) { const o = est.lutadores[1 - f.t]; if (podeCancelar(f)) decidir(est, f, o, ev); }
      return ev;
    }
    if (est.relogio > 0) est.relogio--;
    for (const f of est.lutadores) lerEntrada(est, f, entradas[f.t] || {});
    est.antes = est.lutadores.map((f) => ({ estado: f.estado, golpe: f.golpe, gq: f.gq, x: f.x }));
    for (const f of est.lutadores) decidir(est, f, est.lutadores[1 - f.t], ev);
    est.antes = null;
    est.xs = est.lutadores.map((f) => f.x);
    for (const f of naOrdem(est)) {
      const o = est.lutadores[1 - f.t];
      if (f.estado === 'agarrando') moverAgarrando(est, f, o, ev); else mover(est, f, o, ev);
    }
    // agarrões: se os dois agarram no mesmo quadro, os dois escapam
    if (a.querAgarrar && b.querAgarrar) { a.querAgarrar = b.querAgarrar = false; escapar(est, a, b, ev); }
    for (const f of est.lutadores) if (f.querAgarrar) { f.querAgarrar = false; if (f.estado === 'golpe') tentarAgarrar(est, f, est.lutadores[1 - f.t], ev); }
    separar(est);
    // golpes: os dois são vistos antes de aplicar, para uma troca valer para os dois lados
    const ga = encostou(a, b) ? a.golpe : null, gb = encostou(b, a) ? b.golpe : null;
    est.troca = !!(ga && gb); // numa troca, ninguém recua do canto (senão o Time A levaria vantagem)
    if (ga) aplicarGolpe(est, a, b, ga, ev);
    if (gb) aplicarGolpe(est, b, a, gb, ev);
    est.troca = false;
    moverProjeteis(est, ev);
    // a barra vermelha da vida segue a de verdade devagar, só quando o combo acaba
    for (const f of est.lutadores) {
      if (!['atordoado', 'caindo'].includes(f.estado) && f.vidaVermelha > f.vida) f.vidaVermelha = Math.max(f.vida, f.vidaVermelha - 8);
    }
    checarFim(est, ev);
    return ev;
  }

  // ---------------------------------------------------------------- pose para a tela
  // nome da pose (em Lutadores.POSES) e o índice dentro dela (para animações com vários quadros)
  function pose(est, f) {
    const q = est.q;
    switch (f.estado) {
      case 'livre':
        if (f.agachado) return f.defende ? 'defesaBaixa' : 'agachado';
        if (f.dir === 4 && ameaca(est, f, est.lutadores[1 - f.t])) return 'defesa';
        if (f.vx !== 0) return ['andar', Math.floor(q / 7) % 4];
        return ['parado', Math.floor(q / 10) % 4];
      case 'corrida': case 'passoTras': case 'empurrado': return ['andar', Math.floor(q / 4) % 4];
      case 'preparo': case 'aterrissa': return 'preparo';
      case 'pulo': return f.vy < -6 ? 'subindo' : f.vy < 6 ? 'alto' : 'caindo';
      case 'golpe': {
        const g = f.golpe;
        if (!g) return 'parado';
        if (g.alterna && f.gq > g.ini && f.gq <= g.ini + g.ativo) return g.pose[Math.floor(f.gq / 3) % 2];
        return f.gq <= g.ini ? g.pose[0] : g.pose[1];
      }
      case 'atordoado': return f.agachado ? 'atingidoBaixo' : 'atingido';
      case 'defendendo': return f.agachado ? 'defesaBaixa' : 'defesa';
      case 'caindo': return 'voando';
      case 'deitado': case 'ko': return 'deitado';
      case 'levantando': return 'levantando';
      case 'agarrando': return f.q <= ESCAPE ? 'agarra' : 'joga';
      case 'agarrado': return 'atingido';
      case 'vitoria': return ['vitoria', Math.floor(f.q / 14) % 2];
      case 'derrota': return f.vida > 0 ? 'derrota' : 'deitado';
    }
    return 'parado';
  }

  const api = {
    W, CHAO, PAREDE, VIDA, SUPER, TEMPO, MAX_ROUNDS, ESCAPE, RECARGA_FACIL, FPS, VENCE, GOLPES, MOV, FACIL, RASPAO, ESCALA, CORPO, ASSINATURAS, assinaturaDe, CARGA,
    nova, passo, pose, direcao, corpoDe, mundo, ativo, especialDoComando, assinaturaDoComando, vencedorDaPartida,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LutaRegras = api;
})(typeof window !== 'undefined' ? window : globalThis);
