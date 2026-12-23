// JORNADA DO BRAULIO (namorado da Isadora) — só o Braulio edita este arquivo.
// Como escrever: veja maridos/LEIAME.md. Para testar só esta jornada:
//   index.html?testar=Braulio
marido({
  esposa: 'Isadora', // aparece no título, para o grupo dela escolher o lado
  nome: 'Braulio', time: 0, foto: '', premio: 'tocha', premioReal: 'Um ramen delicioso!',
  visual: {"rosto": "braulio", "pele": "#faba8e", "cabelo": "medio", "corCabelo": "#5c3c2a", "barba": "curta", "corBarba": "#784c34", "oculos": "nenhum", "chapeu": "nenhum", "corChapeu": "#d04848", "roupa": "listrada", "corRoupa": "#4e3a32", "corRoupa2": "#deceb2", "calca": "comprida", "corCalca": "#6f90bc", "pes": "tenis", "corpo": "normal", "corrente": true, "mecha": false, "tatuagem": true}, // boneco por peças: edite pela página editor/
  desculpas: ['Óbvio que eu vou esquecer!', 'Quando você não tá certa...', 'Amor, aprende a jogar Magic comigo!', 'Tá dormindo ainda?', 'Você sempre fala "sempre"!'],
  frasesDaEsposa: ['Você esqueceu, né?', 'Tô de boa.', 'A gente precisa planejar com antecedência!', 'Tava dormindo.'],
  aventura: [
    { narrador: 'Uma sala de hospital... com um monte de provas voando pelo ar!' },
    'Essa semana de prova eu não tô suportando! Ainda tem PBL, comissão de formatura, academia...',
    { pergunta: 'Onde foi o nosso pedido de namoro? E o que a gente fez nesse dia?',
      opcoes: ['Montão de Trigo, barco', 'Ilhabela, jantamos', 'Ilhabela, mergulhamos', 'Maranhão, Lençóis'], certa: 3,
      acertou: 'Boaa! Tô te devendo um ramen.', errou: 'Vai ficar de exame sem vista!' },
    'No nosso primeiro encontro, a gente ficou no bar bebendo e depois...',
    { pergunta: 'A gente se beijou?', certa: 2,
      acertou: 'Boa, você lembra de tudo! O beijo foi só no Airbnb.', errou: 'Isso é coisa da sua imaginação!' },
    { pergunta: 'Qual dessas comidas a doutora Isa mais ama?', opcoes: ['Sushi', 'Ramen', 'Picanha'], certa: 2,
      acertou: 'Hmmmm, ramen!', errou: 'Eu que tô errado, você acertou de novo...' },
    { pergunta: 'Qual é a minha banda favorita?', opcoes: ['Charlie Brown Jr.', "Fat Freddy's Drop", 'Yago, o próprio', 'TOOL'], certa: 2,
      acertou: 'Boraaa! Ainda quero ir no show.', errou: 'Vamos aprender mais sobre o meu gosto musical!' },
    { pergunta: 'O meu hobby favorito é Magic?', certa: 2,
      acertou: 'Boa! Nem tudo é cartinha.', errou: 'E você achando que Magic é vida...' },
    { pergunta: 'Eu odeio quando você...', opcoes: ['Fica sem me responder', 'Diz "tô de boa" e não tá', 'Me chama de amigo'], certa: 3,
      errou: 'Amigo, amor? AMIGOOO?' },
    'Se não SKATEEE, eu vou fazer de um jeito que você não vai SKATEEE!',
    { luta: true },
    'A próxima eu vou lembrar!',
  ],
  obstaculo: {
    imagem: 'magic_mesa',
    bloqueado: ['Uma mesa de Magic tampa o corredor! O baralho do Braulio está incompleto.', 'Faltam cartas... elas devem estar espalhadas pelo labirinto.'],
    buscar: [
      { imagem: 'magic_carta_vermelha', nome: 'a carta vermelha' },
      { imagem: 'magic_carta_azul', nome: 'a carta azul' },
      { imagem: 'magic_carta_verde', nome: 'a carta verde' },
    ],
    falta: 'Ainda falta carta! Sem o deck completo eu não saio daqui.',
    resolve: [
      'Deck completo! Agora sim, dá pra jogar uma partidinha... depois.',
      { narrador: 'O Braulio guarda as cartas com todo o cuidado e libera o caminho.' },
    ],
  },
});
