// JORNADA DO NEGO — só o Nego edita este arquivo (assim ninguém briga no merge).
// Como escrever: veja maridos/LEIAME.md. Para testar só esta jornada:
//   index.html?testar=Nego

marido({
  esposa: 'Isa', // aparece no título, para o grupo dela escolher o lado
  nome: 'Nego', time: 1, foto: 'fotos/mateus-lima.png', premio: 'tocha',
  visual: {"rosto": "nego", "pele": "#e99d6e", "cabelo": "cacheado", "corCabelo": "#281614", "barba": "curta", "corBarba": "#684232", "oculos": "nenhum", "chapeu": "nenhum", "corChapeu": "#d04848", "roupa": "semcamisa", "corRoupa": "#2e2e40", "corRoupa2": "#fbefe4", "calca": "bermuda", "corCalca": "#0b9c8e", "pes": "descalco", "corpo": "normal", "corrente": false, "mecha": false, "tatuagem": false}, // boneco por peças: edite pela página editor/
  premioReal: 'Um sushi por conta do Nego!',
  desculpas: ['Você deixou a toalha no meu banheiro!', 'Você trouxe as coisas?', 'FUSCA AZUL!'],
  frasesDaEsposa: ['Tu usou minha toalha de novo, Mateus?!', 'Põe o fone de ouvido!', 'Cadê o controle, Mateus?', 'Ah, tá bom!'],
  aventura: [
    'Psiu! Fala baixo... tô escondido. Não sei qual versão da Isa chegou hoje.',
    'Amor?! É você... Antes de sair daqui, preciso ver se é seguro.',
    { pergunta: 'Quando eu uso a tua toalha... a culpa é minha, amor?', certa: 2, acertou: 'Ainda bem que concordamos', errou: 'Tente de novo' },
    { pergunta: 'De que cor era o teu vestido na formatura em que a gente se conheceu?', opcoes: ['Verde', 'Preto', 'Vermelho', 'Azul'], certa: 1, acertou: 'Verde! E tu não parava de me olhar.', errou: 'Tava de olho em mim e nem lembra do vestido?' },
    { pergunta: 'Onde foi que eu te pedi em noivado?', opcoes: ['Noronha', 'Ilhabela', 'Cumbuco', 'Vale do Pati'], certa: 1, errou: 'Ah, tá bom! Vou pedir o anel de volta.' },
    { pergunta: 'Em Ataque ao Titã, a mãe de quem virou titã e não conseguia se mexer?', opcoes: ['Connie Springer', 'Sasha Blouse', 'Jean Kirstein', 'Armin Arlert'], certa: 1 },
    { pergunta: 'Quem prende Feyre e Tamlin Sob a Montanha?', opcoes: ['Amarantha', 'Ianthe', 'Nestha', 'Morrigan'], certa: 1, acertou: 'Essa tu sabe, né? Já achar o controle...' },
    'Hmm... acertou demais. Isso tá suspeito. Não saio sem lutar!',
    { luta: true },
    'Tá bom, me rendo. Pega essa TOCHA e me leva pra casa, amor!',
  ],
  // obstáculo: fica no caminho e só sai com este marido junto (veja maridos/LEIAME.md)
  obstaculo: {
    imagem: 'toalha',
    bloqueado: ['Uma TOALHA MOLHADA largada no meio do caminho!', 'É a toalha da Isa... e alguém andou usando.'],
    resolve: [
      'Ela tava junto com as minhas coisas',
      { narrador: 'O Nego pendura a toalha no banheiro da Isa e faz cara de inocente.' },
      'Que não se repita',
    ],
  },
});
