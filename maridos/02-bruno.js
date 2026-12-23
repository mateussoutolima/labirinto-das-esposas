// JORNADA DO BRUNO — só o Bruno edita este arquivo (assim ninguém briga no merge).
// Como escrever: veja maridos/LEIAME.md. Para testar só esta jornada:
//   index.html?testar=Bruno

marido({
  esposa: 'Nick', // aparece no título, para o grupo dela escolher o lado
  nome: 'Bruno', time: 1, foto: 'fotos/bruno.png', premio: 'tocha', premioReal: 'Uma dança com o Bruno!',
  visual: {"rosto": "bruno", "pele": "#fbb582", "cabelo": "volumoso", "corCabelo": "#6a4438", "barba": "cavanhaque", "corBarba": "#30201c", "oculos": "nenhum", "chapeu": "nenhum", "corChapeu": "#d04848", "roupa": "camiseta", "corRoupa": "#cc6248", "corRoupa2": "#f4f0e8", "calca": "comprida", "corCalca": "#50505f", "pes": "tenis", "corpo": "magro", "corrente": false, "mecha": false, "tatuagem": false}, // boneco por peças: edite pela página editor/
  // desculpas que ele usa como "ataque" na luta (se não tiver, usa a lista geral lá embaixo)
  // frases que a Nick vive falando: vão para o botão que faz a esposa falar
  frasesDaEsposa: [
    'Bruno, se eu for na cozinha e a louça não tiver lavada, tu vai panhar!',
    'Bruno, não deu descarga!',
    'Bruno, esqueceu a louça!',
  ],
  desculpas: ['Eu esqueci!', 'Comecei outra coisa...', 'É o TDAH!', 'Já ia lavar!'],
  aventura: [
    { narrador: 'Praia do Rosa, dezembro de 2018. Na festa, um cara de camisa azul vem cambaleando até a equipe.' },
    'Oi, eu sou o Bruno! Minha dança é nível 1, mas a chegaceira é nível 9. Bora dançar?',
    { pergunta: 'A Nick recusou a dança. O que o Bruno fez em seguida?', opcoes: ['Foi embora triste', 'Pediu o número dela', 'Dançou sozinho', 'Fingiu um desmaio'], certa: 2,
      acertou: 'Dança nível 1, chegaceira nível 9. Funcionou!', errou: 'Que nada! Eu não desisto fácil assim. Tenta de novo.' },
    { narrador: 'Toda sexta-feira o celular apita. É o Bruno: "Vai fazer alguma coisa hoje?"' },
    { pergunta: 'Mais uma sexta, mais uma mensagem do Bruno. Aceitar o convite?', certa: 1,
      acertou: 'Finalmente! Foram só 3 meses de mensagens.', errou: 'Tudo bem, sexta que vem eu pergunto de novo. Vai fazer algo hoje?' },
    { pergunta: 'Onde foi o primeiro beijo do Bruno e da Nick?', opcoes: ['Na Praia do Rosa', 'Numa pracinha em Floripa', 'Num barco na Indonésia', 'Na cozinha de casa'], certa: 2,
      acertou: 'Isso! Do lado do escorregador, no meio dos universitários.', errou: 'Errou! Dica: tinha escorregador e universitário bebendo na rua.' },
    { pergunta: 'Quem recebe as visitas lá em casa tentando morder?', opcoes: ['O Bruno', 'A Nick', 'O Dino', 'O vizinho'], certa: 3,
      acertou: 'O Dino! Bravo, mas é o nosso cachorrinho.', errou: 'Eu não mordo ninguém! Tenta de novo.' },
    { pergunta: 'O Bruno lavou a louça antes de vir pra esta festa?', certa: 2,
      acertou: 'Como vocês sabem? Comecei outra coisa e esqueci...', errou: 'Quem dera! Eu esqueci. Tenta de novo.' },
    { narrador: 'A Nick viu a pia cheia de louça. O Bruno já vem com as desculpas prontas!' },
    { luta: true },
    'Vocês venceram! O prêmio é uma dança comigo. Nível 1, mas com muito amor!',
  ],
  // obstáculo: fica no caminho e só sai com este marido junto (veja maridos/LEIAME.md)
  obstaculo: {
    imagem: 'louca',
    bloqueado: ['Uma pilha enorme de LOUÇA SUJA bloqueia o corredor!', 'Tem até um prato com molho de três dias...'],
    resolve: [
      'Eu ia lavar, juro! Só comecei outra coisa antes...',
      { narrador: 'O Bruno arregaça as mangas e lava a louça inteira. Até o copo do canto!' },
      'Pronto, amor. Brilhando! Pode passar.',
    ],
  },
});
