// =====================================================================
//  CONFIGURAÇÃO DO JOGO — tudo que dá pra personalizar está aqui.
//  Mude só o que está entre aspas ou os números. Salve e recarregue.
// =====================================================================
window.CONFIG = {
  titulo: 'Caça ao Marido',
  nomeDaNoiva: 'Esposa', // nome que aparece na versão de celular (uma esposa só)

  times: [
    { nome: 'Time A', cor: '#ff6f9c' }, // lado esquerdo da tela
    { nome: 'Time B', cor: '#a98bff' }, // lado direito da tela
  ],

  // ---------------------------------------------------------------------
  //  MARIDOS — cada marido tem o seu arquivo em maridos/ (um por pessoa, para
  //  cada um editar a sua jornada sem conflito). Como escrever: maridos/LEIAME.md.
  //  A lista abaixo é preenchida por esses arquivos; não escreva maridos aqui.
  // ---------------------------------------------------------------------
  noivos: [],

  // ---------------------------------------------------------------------
  //  FRASES DA ESPOSA — apertando o botão X do controle (ou Y), a esposa solta
  //  uma dessas frases num balão, sorteada. Pode pôr quantas quiser. Estas valem para os dois
  //  times; as de cada casal ficam no arquivo do marido (frasesDaEsposa) e só aparecem no time dele.
  //  Teclado: E (time da esquerda) e O (time da direita). Celular: botão 💬.
  // ---------------------------------------------------------------------
  frasesDaNoiva: [
    'Vamos pra praia!',
    'Amor, abre um vinho pra mim!',
    'Sai do Claude!',
  ],

  // Desculpas que os maridos usam como "ataque" nas lutas.
  ataquesDosNoivos: [
    'Esqueci, amor...',
    'Só mais uma partida!',
    'Tava no futebol.',
    'Não vi a mensagem.',
    'Pergunta pra tua mãe.',
    'Cara de cachorro abandonado',
    'Já tô saindo!',
  ],

  // Magos: ficam em becos sem saída (opcionais). Acertou a pergunta, ganha o prêmio.
  magos: [
    { nome: 'Mago Cupido', recompensa: 'bussola' },
    { nome: 'Mago Véu', recompensa: 'tocha' },
  ],

  // Perguntas dos magos. "certa" é o número da alternativa correta (1, 2, 3 ou 4).
  perguntas: [
    { pergunta: 'Bodas de 25 anos de casamento são bodas de...', alternativas: ['Ouro', 'Prata', 'Diamante', 'Papel'], certa: 2 },
    { pergunta: 'Bodas de 50 anos de casamento são bodas de...', alternativas: ['Ouro', 'Prata', 'Cristal', 'Linho'], certa: 1 },
    { pergunta: 'Bodas de 1 ano de casamento são bodas de...', alternativas: ['Algodão', 'Couro', 'Papel', 'Madeira'], certa: 3 },
    { pergunta: 'No Brasil, depois do casamento, a aliança vai em qual mão?', alternativas: ['Direita', 'Esquerda', 'Tanto faz', 'No pé'], certa: 2 },
    { pergunta: 'Quem tradicionalmente joga o buquê?', alternativas: ['O noivo', 'A sogra', 'A noiva', 'O padre'], certa: 3 },
    { pergunta: 'Quem entra por último na cerimônia tradicional?', alternativas: ['O noivo', 'As daminhas', 'A noiva', 'Os padrinhos'], certa: 3 },
  ],

  regras: {
    noivosParaSair: 'todos', // quantos maridos precisam seguir a esposa para a saída abrir ('todos' ou um número)
    // tamanho em "salas": 0 = automático, cresce com os maridos e itens de busca da escalação
    // (Maze.tamanhoPara em src/maze.js); um número fixa o tamanho. Confira com: node tools/duracao.js
    tamanhoLabirinto: 0,
    // raio de visão em quadradinhos: sem tocha, com 1 tocha, 2 tochas... (a última vale para o resto)
    visao: [1.6, 2.1, 2.6, 3.1, 3.6, 4.2, 5],
    tochasNoChao: 12, // tochas espalhadas pelo labirinto para as esposas coletarem
    esperaAoErrar: 3, // segundos de espera depois de uma resposta errada
    semente: 0, // 0 = labirinto novo a cada partida; outro número = sempre o mesmo labirinto
    // AJUDAS AUTOMÁTICAS: se um time ainda estiver no labirinto, ganha ajudas nestes minutos (apague
    // uma linha para desligar a ajuda). Os minutos valem para 3 maridos; com mais, as ajudas esperam
    // mais (Maze.fatorAjudas, pelo time com mais maridos: 4 = 1,17x, 5 = 1,33x, 6 = 1,5x). O time com
    // mais trabalho estimado (Maze.estimativa) recebe as ajudas antes (Maze.AJUDA). Na última ajuda, os
    // maridos que faltam vêm um por vez, e só para quem não está na frente.
    // Nenhuma ajuda muda a regra: vence quem encontrar todos os maridos e chegar à saída.
    ajudas: {
      bussola: 12, // bússola: a seta aponta para o próximo marido
      visao: 13, // todas as tochas acesas
      maridos: 14.5, // os maridos que faltam vêm até a esposa (e os obstáculos somem)
    },
  },

  // Botões do controle (números do navegador). Ajustamos quando soubermos o modelo.
  controle: {
    confirmar: [0], // botão "A"
    voltar: [1], // botão "B"
    start: [9],
    falar: [2, 3], // botões X e Y: a esposa fala uma frase
    festa: [4, 5], // gatilhos L1 e R1: modo festa (globo de discoteca)
    vibrar: true, // false = controles não vibram
    // radar do coração: com um marido a até tantas casas, o controle pulsa como um coração,
    // mais forte e mais rápido quanto mais perto (0 = desliga)
    radar: 7,
  },

  // MODO FESTA — SURPRESA: nada no jogo conta que existe; as esposas descobrem apertando botões.
  // Liga e desliga com L1 ou R1 no controle, P no teclado, ou A e B juntos no celular.
  // musica = arquivo em assets/ ('' = batida padrão). bpm = batidas por minuto da música,
  // para as luzes e a dança irem no ritmo (MC Poze nos anos 80 ≈ 128; a batida padrão é 120).
  festa: { musica: 'musica_festa_poze.mp3', nome: 'MC Poze anos 80', bpm: 128 },

  // CRÉDITOS: rolam quando um time escapa do templo. musica = arquivo em assets/
  // ('' = música do título). As músicas são easter eggs: o título não mostra os nomes.
  // Os times, os maridos e os magos entram sozinhos; aqui vão as linhas extras: ['função', 'nome'].
  creditos: {
    musica: 'musica_creditos_predador.mp3',
    nome: 'Predador (1982)',
    linhas: [
      ['Ideia e direção', 'Nego'],
      ['Roteiros das aventuras', 'Os maridos'],
      ['Programação e desenhos', 'Claude'],
    ],
    final: 'Feito com muito amor para as nossas esposas ♥',
  },
};

// Cada arquivo de maridos/ chama marido({...}) para entrar no jogo (ativo: false = fica de fora).
window.TESTAR = ((typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('testar')) || '').trim().toLowerCase();
window.marido = (m) => {
  if (!m || m.ativo === false || !m.nome) return;
  const sc = typeof document !== 'undefined' && document.currentScript;
  if (sc && sc.getAttribute('src')) m._arquivo = sc.getAttribute('src').replace(/^(\.\.\/)+/, ''); // a página de edição grava aqui
  window.CONFIG.noivos.push(m);
};
