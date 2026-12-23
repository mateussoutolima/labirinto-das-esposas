// JORNADA DO JUREG (marido da Tati; antiga vaga do Shrek) — só o Jureg edita este arquivo.
// Como escrever: veja maridos/LEIAME.md. Para testar só esta jornada:
//   index.html?testar=Jureg

marido({
  esposa: 'Tati', // aparece no título, para o grupo dela escolher o lado
  nome: 'Jureg', time: 2, foto: 'fotos/artur.png', premio: 'tocha',
  visual: {"rosto": "jureg", "pele": "#fbab78", "cabelo": "raspado", "corCabelo": "#382828", "barba": "bigode", "corBarba": "#382828", "oculos": "nenhum", "chapeu": "nenhum", "corChapeu": "#f0b81c", "roupa": "camisa", "corRoupa": "#c6cdee", "corRoupa2": "#f4f0e8", "calca": "comprida", "corCalca": "#8c7656", "pes": "sapato", "corpo": "largo", "corrente": false, "mecha": false, "tatuagem": false}, // boneco por peças: edite pela página editor/
  premioReal: 'Praia no Campeche e jantar no Bonomi!',
  desculpas: ['Fico pronto em 5 minutos!', 'Já faço!', 'Fechando o computador pra descer!', 'Só mais um chocolate!', 'Não vi o celular!'],
  frasesDaEsposa: ['Chero, vamos nos atrasar.', 'Tu não atende este celular.', 'Se atrasou dnv.', 'Não fez o que eu te pedi né?', 'Tá exagerando hoje.'],
  aventura: [
    { narrador: 'Jureg aparece numa trilha do Campeche, cercado pela natureza e por três gatos misteriosos.' },
    'Chêro! Sonho com nossa casa incrível, perto da praia...',
    '...com filhos, piscina, natureza e nossos PITOTOS!',
    { pergunta: 'Onde Jureg e Tati se conheceram?', opcoes: ['Na praia', 'Na universidade', 'No Bonomi', 'Em Caraíva'], certa: 2,
      acertou: 'Boa! A Engenharia Civil construiu muito mais que prédios!', errou: 'Como assim? Nem a Betonada vocês conhecem?!' },
    'Nosso primeiro encontro foi no Bugio. Era só amizade... pelo menos oficialmente.',
    'Eu já estava apaixonado!',
    { pergunta: 'O encontro no Bugio foi oficialmente um encontro romântico?', certa: 2,
      acertou: 'Isso! Era amizade... mas meu coração já tinha outros planos!', errou: 'Era amizade! Mas eu já estava caidinho!' },
    { pergunta: 'Onde aconteceu o primeiro beijo de Jureg e Tati?', opcoes: ['No Bugio', 'Em Caraíva', 'No esquenta da Betonada', 'Na praia'], certa: 3,
      acertou: 'Acertou! Caipirinha, sertanejo e um beijo nada planejado!', errou: 'Foi no esquenta da Fields! A caipirinha ajudou!' },
    { narrador: 'Em Caraíva, Jureg preparava um segundo pedido de casamento. Mas Tati chegou primeiro!' },
    { pergunta: 'Quem pediu o outro em casamento em Caraíva?', opcoes: ['Jureg', 'Tati', 'Os dois juntos', 'Um dos PITOTOS'], certa: 2,
      acertou: 'Ela foi mais rápida! Fiquei noivo e fui surpreendido!', errou: 'Perdi a vez! A Tati me pediu primeiro!' },
    'Agora preciso encontrar meus três PITOTOS! A MAMAZINHA, a Maria Pretinha e o Zé Gatinho!',
    'E depois uma dormidinha sagrada com a Tati!',
    { pergunta: 'Qual dos PITOTOS é o famoso Hiroshimo?', opcoes: ['Matilda', 'Kief', 'Theo', 'Jureg'], certa: 3,
      acertou: 'HIROOOOO! Esse é o nosso Zé Gatinho!', errou: 'Não conhece nem os PITOTOS? Essa foi feia!' },
    { luta: true },
    'Vocês venceram! Agora merecem um dia de praia no Campeche e um jantar no Bonomi!',
    'Porque a vida é isso: praia, comidinhas gostosas e aproveitar cada momento juntos.',
    'E lembrem: nossa melhor aventura ainda está por vir!',
  ],
  // desafio: o portão só abre com o Jureg junto e os três PITOTOS encontrados
  obstaculo: {
    imagem: 'portao',
    buscar: [
      { imagem: 'gato_preto', nome: 'Maria Pretinha' },
      { imagem: 'gato_laranja', nome: 'Zé Gatinho' },
      { imagem: 'gato_cinza', nome: 'Mamazinha' },
    ],
    bloqueado: ['Um PORTÃO fechado! Do outro lado está a trilha pro Campeche.', 'Dá pra ouvir um miado bem longe...'],
    falta: 'Não saio daqui sem os meus PITOTOS!',
    resolve: ['Os três juntos! Agora sim a família tá completa.', { narrador: 'Os PITOTOS miam, o portão range e o caminho se abre.' }],
  },
});
