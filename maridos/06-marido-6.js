// JORNADA DO KITCAO (marido da Gabriela, a Doutora) — só o Kitcao edita este arquivo.
// Como escrever: veja maridos/LEIAME.md. Para testar só esta jornada:
//   index.html?testar=Kitcao

marido({
  esposa: 'Doutora', // aparece no título, para o grupo dela escolher o lado
  nome: 'Kitcao', time: 2, foto: 'fotos/heik.png', premio: 'tocha',
  visual: {"rosto": "kitcao", "pele": "#fba365", "cabelo": "curto", "corCabelo": "#362521", "barba": "cheia", "corBarba": "#362521", "oculos": "nenhum", "chapeu": "nenhum", "corChapeu": "#d04848", "roupa": "regata", "corRoupa": "#f4eee2", "corRoupa2": "#0b8488", "calca": "bermuda", "corCalca": "#2b3a68", "pes": "tenis", "corpo": "normal", "corrente": false, "mecha": false, "tatuagem": false}, // boneco por peças: edite pela página editor/
  premioReal: 'Uma taça de vinho no fim do dia de trabalho',
  desculpas: ['Tava trabalhando no home office!', 'Mas já limpamos semana passada!', 'Faço com calma!'],
  frasesDaEsposa: ['Bora fazer uma sopa!', 'Tô subindo lá pra ir dormir.', 'Tô com dor nas costas.'],
  aventura: [
    { narrador: 'Na calçada do bar Meu Escritório, Kitcao conversa com Shrek e Lauro sobre ir ao Space Food.' },
    'Estávamos falando de ir comer um hot dog...',
    '...quando uma garota resolveu se intrometer na conversa!',
    { pergunta: 'Quem estava com Kitcao naquela noite?', opcoes: ['Shrek e Lauro', 'Só o Shrek', 'Só o Lauro', 'Outros amigos'], certa: 1,
      acertou: 'Isso! Minha dupla de resenha estava completa.', errou: 'Como assim não lembram dos meus parceiros? Tenta de novo!' },
    { narrador: 'Gabriela aparece na conversa com uma opinião nada solicitada sobre o hot dog do Space Food.' },
    { pergunta: 'Qual foi a primeira contribuição da Gabriela para essa conversa?', opcoes: ['Elogiou o hot dog', 'Criticou a gordura dele', 'Pediu uma cerveja', 'Chamou para jantar'], certa: 2,
      acertou: 'Já chegou dando opinião! Foi assim que começou.', errou: 'Nada disso! Ela já chegou criticando meu futuro jantar.' },
    { pergunta: 'Onde aconteceu o primeiro beijo de Kitcao e Gabriela?', opcoes: ['Space Food', 'Meu Escritório', 'Festa Pato Louco (UFSC)', 'Em Pipa'], certa: 3,
      acertou: 'Isso! A Doutora estava de azul e com seu sapatinho clássico.', errou: 'Errou! Foi na Pato Louco, na UFSC!' },
    { pergunta: 'O hot dog do Space Food era uma opção saudável?', certa: 2,
      acertou: 'Exatamente! A Doutora já sabia dos perigos daquele hot dog.', errou: 'Não mesmo! A primeira crítica dela foi justamente essa!' },
    { pergunta: 'O que aconteceu quando Gabriela entrou no mar com os golfinhos em Pipa?', opcoes: ['Nadou por horas', 'Ficou enjoada e saiu', 'Quis alimentar os bichos', 'Dormiu na praia'], certa: 2,
      acertou: 'Isso! A aventura com os golfinhos durou pouco!', errou: 'Errou! A Doutora não aguentou o mar!' },
    { narrador: 'Depois de tantas histórias, Kitcao aparece de camiseta verde-limão, pronto pra se defender.' },
    { narrador: 'Mas será que as equipes estão preparadas?' },
    { luta: true },
    'Vocês venceram! O prêmio é uma taça de vinho para a Doutora...',
    '...no fim de um longo dia de trabalho!',
  ],
  // desafio: o portão só abre com o Kitcao junto e as duas RATAZANAS encontradas
  obstaculo: {
    imagem: 'portao',
    buscar: [
      { imagem: 'shiva', nome: 'Shiva' },
      { imagem: 'buda', nome: 'Buda' },
    ],
    bloqueado: ['Um PORTÃO fechado no meio do caminho!', 'Dá pra ouvir um latido bem longe...'],
    falta: 'Não saio daqui sem as minhas RATAZANAS!',
    resolve: ['Minhas RATAZANAS! Agora a família tá completa.', { narrador: 'A Shiva e o Buda latem, o portão range e o caminho se abre.' }],
  },
});
