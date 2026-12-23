// JORNADA DO CASTELO (namorado da Sachi) — só o Castelo edita este arquivo.
// Como escrever: veja maridos/LEIAME.md. Para testar só esta jornada:
//   index.html?testar=Castelo
marido({
  esposa: 'Sachi', // aparece no título, para o grupo dela escolher o lado
  nome: 'Castelo', time: 1, foto: 'fotos/matheus.png', premio: 'bussola', premioReal: 'Uma dança com o Matheus!',
  visual: {"rosto": "castelo", "pele": "#f9b27e", "cabelo": "ondulado", "corCabelo": "#7a5a48", "barba": "bigode", "corBarba": "#241a18", "oculos": "redondo", "chapeu": "nenhum", "corChapeu": "#d04848", "roupa": "camiseta", "corRoupa": "#332e3c", "corRoupa2": "#f4f0e8", "calca": "comprida", "corCalca": "#3e64a8", "pes": "tenis", "corpo": "normal", "corrente": false, "mecha": true, "tatuagem": false}, // boneco por peças: edite pela página editor/
  desculpas: ['Foi sem querer!', 'Tava tudo misturado!', 'Achei que era uma toalha!', 'Mas ficou limpinho, né?'],
  aventura: [
    { narrador: 'Uma amiga em comum resolveu juntar os dois. A Sachi chama o Matheus pra sair...' },
    'Sair? Comigo? Hmm... deve ser só papo de amiga. Vou deixar quieto.',
    { pergunta: 'A Sachi chamou o Matheus pra sair. O que ele fez?', opcoes: ['Aceitou na hora', 'Não entendeu e ignorou', 'Mandou um áudio de 5 min', 'Fingiu que tava viajando'], certa: 2,
      acertou: 'Eu não tinha entendido que era um convite, juro!', errou: 'Quem dera! Eu nem percebi o convite. Tenta de novo.' },
    { narrador: 'Depois de tudo, saem pra tomar um vinho na rua. Não deu muito certo...' },
    { pergunta: 'Depois do vinho, o Matheus achou que ia rolar de novo?', certa: 2,
      acertou: 'Achei que tinha acabado ali! Até chegar uma mensagem dela...', errou: 'Nada! Eu já tinha desistido. Foi ela que mandou mensagem.' },
    { narrador: 'A Sachi estava cuidando do apartamento da Helena. O Matheus foi até lá... e cozinhou.' },
    { pergunta: 'Quem teve a iniciativa do primeiro beijo?', opcoes: ['O Matheus', 'A Sachi', 'A Helena empurrou', 'Ninguém, foi no susto'], certa: 2,
      acertou: 'Foi ela! Aí veio a pandemia e a gente nunca mais se largou.', errou: 'Eu?! Não, não. Foi a Sachi! Tenta de novo.' },
    { pergunta: 'Qual é o dia perfeito do Matheus?', opcoes: ['Maratona de série', 'Praia, sol e dormidinha', 'Acordar às 5h e correr', 'Shopping no domingo'], certa: 2,
      acertou: 'Isso! E se tiver vento em Cumbuco, um kite!', errou: 'Que isso! Pensa em sol, areia e soneca.' },
    { pergunta: 'Qual o apelido carinhoso do Matheus?', opcoes: ['Mozão', 'Xangô', 'Teteu', 'Bebê'], certa: 2,
      acertou: 'Xangô! Só ela me chama assim.', errou: 'Não é esse... dica: tem força de orixá.' },
    { narrador: 'A Sachi abre a máquina de lavar. As roupas claras saem... cinzas. O Matheus já vem com as desculpas!' },
    { luta: true },
    'Tá bom, tá bom, vocês venceram! O prêmio é uma dança comigo. Bora, Sachi!',
  ],
  obstaculo: {
    imagem: 'pano',
    bloqueado: ['Uma pilha de ROUPA LAVADA bloqueia o corredor... e no meio dela, o PANO DE CHÃO!', 'Tem pelinho de barba grudado também. Quem será?'],
    resolve: [
      'Ops... o pano tava no meio das roupas, foi sem querer!',
      { narrador: 'O Matheus separa o pano de chão, lava as roupas de novo e ainda limpa a pia da barba.' },
      'Pronto, Sachi! Tudo cheirosinho. Pode passar!',
    ],
  },
});
