// Regras do Duelo dos Maridos: golpes, efeitos e turnos. Sem nada de tela: o mesmo arquivo roda
// no jogo (src/modo-duelo.js anima o que acontece aqui) e no simulador (node tools/duelo.js).
//
// Como na luta do Pokémon, vai um time por vez: o time da vez escolhe um golpe ou troca de marido,
// o golpe acontece e a vez passa para o outro time.
//
// Todos os maridos têm a mesma vida e 4 golpes feitos com os mesmos moldes (certeiro, forte, de
// efeito e especial). Os números são ajustados pelo simulador para ninguém levar vantagem.
(function (root) {
  const VIDA = 100;

  // Efeitos que ficam no marido atingido; duram 2 vezes dele (contam no fim da vez dele).
  const EFEITOS = {
    molhado: { nome: 'MOLHADO', cor: '#6ab0ff', texto: 'ficou MOLHADO e vai errar mais!' },
    confuso: { nome: 'CONFUSO', cor: '#ffb04a', texto: 'ficou CONFUSO e pode se atrapalhar!' },
    sono: { nome: 'COM SONO', cor: '#b08cff', texto: 'ficou COM SONO e pode perder a vez!' },
    encardido: { nome: 'ENCARDIDO', cor: '#a89a80', texto: 'ficou ENCARDIDO e vai bater mais fraco!' },
  };
  const DURACAO = 2;

  // tipo: certeiro | forte | efeito | especial (molde; serve para o equilíbrio e para a tela)
  // anim: como o golpe aparece na tela (src/modo-duelo.js); item/itens: o desenho dele, usado também nos
  // especiais do Ringue (src/modo-luta.js); sinal: um texto no lugar do desenho; de: de onde sai o raio
  const GOLPES = {
    Nego: [
      { nome: 'FUSCA AZUL!', tipo: 'certeiro', dano: [24, 28], acerto: 1, anim: 'soco', item: 'duelo_fusca', desc: 'soquinho no ombro' },
      { nome: 'GRAVATA BUMERANGUE', tipo: 'forte', dano: [36, 42], acerto: 0.75, anim: 'bumerangue', item: 'duelo_gravata', desc: 'a gravata gira e volta' },
      { nome: 'TOALHA MOLHADA', tipo: 'efeito', dano: [12, 16], acerto: 0.9, efeito: 'molhado', anim: 'cobre', item: 'toalha', desc: 'deixa o rival molhado' },
      { nome: 'SORRISÃO', tipo: 'especial', cura: 35, usos: 2, anim: 'brilho', dentes: true, desc: 'brilho nos dentes: cura' },
    ],
    Bruno: [
      { nome: 'REFLEXO DOS ÓCULOS', tipo: 'certeiro', dano: [24, 28], acerto: 1, anim: 'raio', de: 'olhos', item: 'duelo_oculos', cor: 0xfff27a, desc: 'raio de luz' },
      { nome: 'PILHA DE LOUÇA', tipo: 'forte', dano: [36, 42], acerto: 0.75, anim: 'chuva', item: 'louca', desc: 'pratos caem do alto' },
      { nome: 'É O TDAH!', tipo: 'efeito', dano: [12, 16], acerto: 0.9, efeito: 'confuso', anim: 'espiral', sinal: '?!', desc: 'deixa o rival confuso' },
      { nome: 'JÁ IA LAVAR!', tipo: 'especial', escudo: true, usos: 2, anim: 'escudo', item: 'louca', desc: 'o próximo golpe não pega' },
    ],
    Jureg: [
      { nome: 'JÁ FAÇO!', tipo: 'certeiro', dano: [24, 28], acerto: 1, anim: 'investida', item: 'duelo_capacete', desc: 'empurrão rápido' },
      { nome: 'ATAQUE DOS PITOTOS', tipo: 'forte', golpes: 3, dano: [13, 15], acerto: 0.8, anim: 'bando', itens: ['gato_preto', 'gato_laranja', 'gato_cinza'], desc: 'três gatos, um golpe cada' },
      { nome: '5 MINUTINHOS', tipo: 'efeito', carga: { dano: [48, 54], acerto: 1, meioEscudo: true }, anim: 'relogio', item: 'duelo_relogio', desc: 'carrega e, na vez seguinte, bate forte (o escudo só segura metade)' },
      { nome: 'SÓ MAIS UM CHOCOLATE', tipo: 'especial', cura: 35, usos: 2, anim: 'come', item: 'duelo_chocolate', desc: 'come um chocolate: cura' },
    ],
    Kitcao: [
      { nome: 'CAMISA NEON', tipo: 'certeiro', dano: [24, 28], acerto: 1, anim: 'raio', de: 'peito', item: 'duelo_camisa_neon', cor: 0xb8ff3a, desc: 'ofusca e acerta' },
      { nome: 'SHIVA E BUDA', tipo: 'forte', golpes: 2, dano: [18, 21], acerto: 0.8, anim: 'bando', itens: ['shiva', 'buda'], desc: 'dois cachorros, um golpe cada' },
      { nome: 'FAÇO COM CALMA', tipo: 'efeito', dano: [12, 16], acerto: 0.9, efeito: 'sono', anim: 'zzz', sinal: 'Zzz', desc: 'deixa o rival com sono' },
      { nome: 'HOME OFFICE', tipo: 'especial', escudo: true, usos: 2, anim: 'escudo', item: 'duelo_notebook', desc: 'entra em reunião: o próximo golpe não pega' },
    ],
    Sulei: [
      { nome: 'PANELA DE MASTERCHEF', tipo: 'certeiro', dano: [24, 28], acerto: 1, anim: 'arremesso', item: 'duelo_panela', desc: 'panelada certeira' },
      { nome: 'RASANTE DE KITE', tipo: 'forte', dano: [36, 42], acerto: 0.75, anim: 'rasante', item: 'duelo_pipa', desc: 'a pipa desce em rasante' },
      { nome: 'HÃ? FALA DE NOVO', tipo: 'efeito', dano: [12, 16], acerto: 0.9, contra: true, anim: 'onda', sinal: 'HÃ?', desc: 'devolve metade do próximo golpe' },
      { nome: 'PIZZA DO SULEI', tipo: 'especial', cura: 35, usos: 2, anim: 'come', item: 'duelo_pizza', desc: 'uma fatia de pizza: cura' },
    ],
    Castelo: [
      { nome: 'ACHEI QUE ERA TOALHA', tipo: 'certeiro', dano: [24, 28], acerto: 1, anim: 'arremesso', item: 'pano', desc: 'pano voando' },
      { nome: 'CENTRIFUGAÇÃO', tipo: 'forte', dano: [36, 42], acerto: 0.75, anim: 'gira', desc: 'gira o rival' },
      { nome: 'ROUPA ENCARDIDA', tipo: 'efeito', dano: [12, 16], acerto: 0.9, efeito: 'encardido', anim: 'mancha', item: 'pano', desc: 'o rival bate mais fraco' },
      { nome: 'MAS FICOU LIMPINHO', tipo: 'especial', cura: 35, limpa: true, usos: 2, anim: 'brilho', item: 'merc_sabao', desc: 'limpa os efeitos e cura' },
    ],
    Braulio: [
      { nome: 'SKATEEE!', tipo: 'certeiro', dano: [24, 28], acerto: 1, anim: 'soco', item: 'duelo_skate', desc: 'o skate atravessa a arena' },
      { nome: 'COMBO DE MAGIC', tipo: 'forte', dano: [36, 42], acerto: 0.72, anim: 'bando', itens: ['duelo_carta_vermelha', 'duelo_carta_azul', 'duelo_carta_verde'], desc: 'três cartas num golpe só' },
      { nome: 'TÁ DORMINDO AINDA?', tipo: 'efeito', dano: [12, 16], acerto: 0.9, efeito: 'sono', anim: 'zzz', sinal: 'Zzz', desc: 'deixa o rival com sono' },
      { nome: 'RAMEN QUENTINHO', tipo: 'especial', cura: 35, usos: 2, anim: 'come', item: 'duelo_ramen', desc: 'uma tigela de ramen: cura' },
    ],
  };
  // o que cada um levanta quando vence no Ringue (saiu do retrato ou da história dele)
  const TROFEUS = { Nego: 'duelo_prancha', Bruno: 'duelo_garrafa', Jureg: 'duelo_capacete', Castelo: 'duelo_carta_azul', Kitcao: 'duelo_volei', Sulei: 'duelo_pipa', Braulio: 'duelo_skate' };
  // marido sem golpes próprios (uma vaga nova): golpes genéricos, nos mesmos moldes
  const GENERICOS = [
    { nome: 'SÓ MAIS UMA PARTIDA!', tipo: 'certeiro', dano: [24, 28], acerto: 1, anim: 'investida', desc: 'empurrão rápido' },
    { nome: 'JÁ VOU!', tipo: 'forte', dano: [36, 42], acerto: 0.75, anim: 'investida', desc: 'golpe forte' },
    { nome: 'TÔ CANSADO', tipo: 'efeito', dano: [12, 16], acerto: 0.9, efeito: 'sono', anim: 'zzz', desc: 'deixa o rival com sono' },
    { nome: 'COCHILO', tipo: 'especial', cura: 35, usos: 2, anim: 'brilho', desc: 'cura' },
  ];

  // molhado/encardido: multiplicam acerto/dano; confuso/sono: chance de perder a vez; autodano: quanto
  // o confuso se machuca; contra: parte do golpe devolvida; escudoCura: vida que o escudo recupera
  // abertura: quanto bate o golpe da primeira vez da luta. Quem começa sai uma vez na frente e
  // vencia 56% no 3x3 e 61% no 1x1; como no Star Realms, que dá menos cartas a quem começa, a
  // compensação limita essa primeira vez: só o golpe certeiro (igual em todos, para não mexer nos
  // confrontos), pela metade. Com isso fica em 49% (node tools/duelo.js mostra).
  const MOD = { molhado: 0.6, encardido: 0.55, confuso: 0.33, autodano: 12, sono: 0.4, contra: 0.4, escudoCura: 8, abertura: 0.5 };

  function golpesDe(nome) { return GOLPES[nome] || GENERICOS; }

  function novoLutador(idx, nome) {
    const golpes = golpesDe(nome);
    return { idx, nome, hp: VIDA, max: VIDA, golpes, usos: golpes.map((g) => (g.usos == null ? Infinity : g.usos)), st: {}, escudo: false, ultEscudo: false, carga: null, contra: false };
  }

  // estado do duelo: times = [[idx...], [idx...]], nomes = CONFIG.noivos[idx].nome
  function novoDuelo(times, nomeDe, primeiro) {
    return {
      times: times.map((ids) => ({ lutadores: ids.map((i) => novoLutador(i, nomeDe(i))), ativo: 0 })),
      vez: primeiro || 0,
      abertura: true, // a primeira ação da luta (de quem começa) ainda não aconteceu
      vencedor: null,
    };
  }

  const ativo = (d, lado) => d.times[lado].lutadores[d.times[lado].ativo];
  const vivos = (d, lado) => d.times[lado].lutadores.filter((f) => f.hp > 0);
  const entre = (rng, [a, b]) => a + Math.floor(rng() * (b - a + 1));

  // Começo da vez de um time. Devolve { ev, perdeu }: perdeu = true quando a vez acaba sem escolha
  // (golpe carregado que sai sozinho, ou sono).
  function inicioDaVez(d, lado, rng) {
    const ev = [];
    const f = ativo(d, lado);
    f.escudo = false; // o escudo protege só durante a vez do outro
    f.contra = false;
    if (f.carga) {
      const g = f.carga;
      f.carga = null;
      ev.push({ t: 'texto', s: `Passaram os 5 minutinhos... ${f.nome} finalmente fez!` });
      golpear(d, lado, g, rng, ev);
      f.ultEscudo = false;
      fimDaVez(d, lado, ev);
      return { ev, perdeu: true };
    }
    if (f.st.sono && rng() < MOD.sono) {
      ev.push({ t: 'status', alvo: lado, efeito: 'sono' });
      ev.push({ t: 'texto', s: `${f.nome} cochilou e perdeu a vez!` });
      f.ultEscudo = false; // a vez perdida separa um escudo do outro
      fimDaVez(d, lado, ev);
      return { ev, perdeu: true };
    }
    return { ev, perdeu: false };
  }

  // Golpes que ainda dá para usar: os especiais têm um número de usos por luta, o escudo não
  // repete na vez seguinte e a primeira vez da luta só tem o certeiro. motivo diz por que não dá,
  // para o menu mostrar; '' quando dá. Sem d, não confere a primeira vez.
  function motivo(f, i, d) {
    if (d && d.abertura && f.golpes[i].tipo !== 'certeiro' && f.golpes.some((x) => x.tipo === 'certeiro')) return 'Na primeira vez da luta, só o golpe certeiro (e pela metade).';
    if (!(f.usos[i] > 0)) return 'Acabaram os usos deste golpe.';
    if (f.golpes[i].escudo && f.ultEscudo) return 'Não cola duas vezes seguidas: use outro golpe antes.';
    return '';
  }
  const podeUsar = (f, i, d) => !motivo(f, i, d);

  // O time da vez usa o golpe i do marido em campo.
  function usarGolpe(d, lado, i, rng) {
    const ev = [];
    const f = ativo(d, lado);
    if (!podeUsar(f, i, d)) i = f.golpes.findIndex((x, k) => podeUsar(f, k, d));
    let g = f.golpes[i];
    if (f.st.confuso && rng() < MOD.confuso) { // como no Pokémon: se atrapalha e se machuca
      f.hp = Math.max(0, f.hp - MOD.autodano);
      ev.push({ t: 'status', alvo: lado, efeito: 'confuso' });
      ev.push({ t: 'texto', s: `${f.nome} está confuso... se atrapalhou todo!` });
      ev.push({ t: 'dano', alvo: lado, hp: f.hp, v: MOD.autodano });
      f.ultEscudo = false;
      fimDaVez(d, lado, ev);
      return ev;
    }
    f.usos[i]--;
    ev.push({ t: 'texto', s: `${f.nome} usou ${g.nome}!` });
    const fator = d.abertura ? MOD.abertura : 1; // primeira vez da luta: bate mais fraco
    d.abertura = false;
    golpear(d, lado, g, rng, ev, fator);
    if (!g.escudo) f.ultEscudo = false;
    fimDaVez(d, lado, ev);
    return ev;
  }

  // O time da vez troca o marido em campo (gasta a vez).
  function trocar(d, lado, j) {
    const ev = [];
    const tm = d.times[lado];
    const sai = ativo(d, lado);
    sai.carga = null; sai.escudo = false; sai.contra = false; sai.ultEscudo = false;
    d.abertura = false; // trocar também gasta a primeira vez
    tm.ativo = j;
    ev.push({ t: 'troca', lado, sai: sai.idx, entra: tm.lutadores[j].idx });
    ev.push({ t: 'texto', s: `Volta, ${sai.nome}! Vai, ${tm.lutadores[j].nome}!` });
    fimDaVez(d, lado, ev);
    return ev;
  }

  // Marido derrubado: o time põe outro em campo, sem gastar a vez.
  function entrar(d, lado, j) {
    d.times[lado].ativo = j;
    const f = ativo(d, lado);
    return [{ t: 'entra', lado, idx: f.idx }, { t: 'texto', s: `Vai, ${f.nome}!` }];
  }

  // fator: multiplica o dano (a primeira vez da luta bate com MOD.abertura)
  function golpear(d, lado, g, rng, ev, fator) {
    fator = fator == null ? 1 : fator;
    const f = ativo(d, lado);
    const outro = 1 - lado;
    const alvo = ativo(d, outro);
    ev.push({ t: 'anim', de: lado, golpe: g });

    if (g.cura) {
      if (g.limpa) f.st = {};
      const antes = f.hp;
      f.hp = Math.min(f.max, f.hp + g.cura);
      ev.push({ t: 'cura', alvo: lado, hp: f.hp, v: f.hp - antes });
      ev.push({ t: 'texto', s: g.limpa ? `${f.nome} ficou limpinho e recuperou ${f.hp - antes}!` : `${f.nome} recuperou ${f.hp - antes} de vida!` });
      return;
    }
    if (g.escudo) {
      if (f.ultEscudo) {
        f.ultEscudo = false;
        ev.push({ t: 'falhou', alvo: lado });
        ev.push({ t: 'texto', s: 'Não cola duas vezes seguidas! Não deu certo.' });
        return;
      }
      f.escudo = true; f.ultEscudo = true;
      const antes = f.hp;
      f.hp = Math.min(f.max, f.hp + MOD.escudoCura);
      ev.push({ t: 'escudo', alvo: lado });
      if (f.hp > antes) ev.push({ t: 'cura', alvo: lado, hp: f.hp, v: f.hp - antes });
      ev.push({ t: 'texto', s: f.hp > antes ? `${f.nome} se protegeu e respirou fundo (+${f.hp - antes})!` : `${f.nome} se protegeu!` });
      return;
    }
    if (g.carga) {
      f.carga = Object.assign({ nome: g.nome + ' (FEITO!)', anim: 'investida', tipo: 'forte' }, g.carga);
      ev.push({ t: 'carga', alvo: lado });
      ev.push({ t: 'texto', s: `${f.nome}: "Faço em 5 minutinhos!" Vai bater forte na próxima vez.` });
      return;
    }
    let meio = false;
    if (alvo.escudo && g.meioEscudo) { // o golpe carregado passa pela metade
      alvo.escudo = false; meio = true;
      ev.push({ t: 'bloqueio', alvo: outro });
      ev.push({ t: 'texto', s: `${alvo.nome} se protegeu, mas metade passou!` });
    }
    if (alvo.escudo) {
      alvo.escudo = false;
      ev.push({ t: 'bloqueio', alvo: outro });
      ev.push({ t: 'texto', s: `${alvo.nome} estava protegido. Não pegou!` });
      return;
    }
    const acerto = (g.acerto == null ? 1 : g.acerto) * (f.st.molhado ? MOD.molhado : 1);
    const vezes = g.golpes || 1;
    let total = 0, acertos = 0;
    for (let k = 0; k < vezes && alvo.hp > 0 && f.hp > 0; k++) {
      if (rng() >= acerto) { ev.push({ t: 'erro', alvo: outro }); continue; }
      let v = Math.round(entre(rng, g.dano) * (f.st.encardido ? (g.meioEscudo ? (1 + MOD.encardido) / 2 : MOD.encardido) : 1) * (meio ? 0.5 : 1) * fator);
      if (alvo.contra) {
        alvo.contra = false;
        const volta = Math.round(v * MOD.contra);
        v -= volta;
        f.hp = Math.max(0, f.hp - volta);
        ev.push({ t: 'contra', alvo: lado, hp: f.hp, v: volta });
        ev.push({ t: 'texto', s: `"Hã? Fala de novo?" ${alvo.nome} devolveu ${volta}!` });
      }
      alvo.hp = Math.max(0, alvo.hp - v);
      total += v; acertos++;
      ev.push({ t: 'dano', alvo: outro, hp: alvo.hp, v });
    }
    if (!acertos) { ev.push({ t: 'texto', s: 'Mas errou!' }); return; }
    if (vezes > 1) ev.push({ t: 'texto', s: `Acertou ${acertos} de ${vezes}! ${total} de dano.` });
    if (g.efeito && alvo.hp > 0) {
      alvo.st[g.efeito] = DURACAO + 1; // +1: a vez do alvo que está para começar conta
      ev.push({ t: 'status', alvo: outro, efeito: g.efeito });
      ev.push({ t: 'texto', s: `${alvo.nome} ${EFEITOS[g.efeito].texto}` });
    }
    if (g.contra) {
      f.contra = true;
      ev.push({ t: 'texto', s: `${f.nome} fingiu que não ouviu... e está pronto para devolver!` });
    }
  }

  function fimDaVez(d, lado, ev) {
    // efeitos acabam com o tempo (em qualquer marido em campo)
    for (const l of [0, 1]) {
      const f = ativo(d, l);
      for (const k of Object.keys(f.st)) {
        if (l === lado || f.st[k] > DURACAO) f.st[k]--;
        if (f.st[k] <= 0) { delete f.st[k]; if (l === lado && f.hp > 0) ev.push({ t: 'texto', s: `${f.nome} não está mais ${EFEITOS[k].nome}.` }); }
      }
    }
    for (const l of [0, 1]) {
      const f = ativo(d, l);
      if (f.hp <= 0 && !f.caiu) {
        f.caiu = true; f.st = {}; f.carga = null; f.escudo = false; f.contra = false;
        ev.push({ t: 'desmaio', alvo: l });
        ev.push({ t: 'texto', s: `${f.nome} cansou e saiu da luta!` });
      }
    }
    const fora = [0, 1].map((l) => !vivos(d, l).length);
    // os dois últimos caíram juntos (golpe devolvido): vence quem levou o golpe, que devolveu por último
    if (fora[0] && fora[1]) d.vencedor = 1 - lado;
    else for (const l of [0, 1]) if (fora[l]) d.vencedor = 1 - l;
    if (d.vencedor == null) d.vez = 1 - lado;
  }

  const api = { VIDA, podeUsar, motivo, EFEITOS, GOLPES, GENERICOS, TROFEUS, MOD, golpesDe, novoDuelo, ativo, vivos, inicioDaVez, usarGolpe, trocar, entrar };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DueloRegras = api;
})(typeof window !== 'undefined' ? window : globalThis);
