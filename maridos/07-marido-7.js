// JORNADA DO SULEI (marido da Gabi; vaga 7) — só o Sulei edita este arquivo.
// Como escrever: veja maridos/LEIAME.md. Para testar só esta jornada:
//   index.html?testar=Sulei

marido({
  esposa: 'Gabriela', // aparece no título, para o grupo dela escolher o lado
  nome: 'Sulei', time: 2, foto: 'fotos/joao.png', premio: 'tocha',
  visual: {"rosto": "sulei", "pele": "#fab47a", "cabelo": "cacheado", "corCabelo": "#392621", "barba": "cheia", "corBarba": "#392621", "oculos": "nenhum", "chapeu": "nenhum", "corChapeu": "#d04848", "roupa": "camiseta", "corRoupa": "#322a34", "corRoupa2": "#f4f0e8", "calca": "comprida", "corCalca": "#4c6a9c", "pes": "tenis", "corpo": "normal", "corrente": false, "mecha": false, "tatuagem": false}, // boneco por peças: edite pela página editor/
  premioReal: 'Uma pizza por conta do Sulei!',
  desculpas: ['Hã? Fala de novo?', 'Juro que não ouvi!', 'Só mais um prompt no Claude!', 'Tá ventando, vou pro kite!', 'Tava pensando na Marvel!'],
  frasesDaEsposa: ['Você não prestou atenção, né?', 'Tô falando com a parede?', 'Mia, vem dormir com a mamãe!', 'Hoje é Outlander, sim!'],
  aventura: [
    { narrador: 'Uma cozinha surge no escuro. Cheiro de massa no ar... É o MasterChef da Gabi!' },
    'Bem-vindas! Hoje a chef é a Gabi. Eu sou só o ajudante... que não presta atenção.',
    { pergunta: 'No primeiro encontro, o que a Gabi cozinhou pra mim?', opcoes: ['Pizza', 'Massa', 'Ostra', 'Miojo'], certa: 2,
      acertou: 'Isso! Caprichou igual aquela noite!', errou: 'Errou! Ela fez uma massa daquelas!' },
    'Depois do jantar, ela disse que tinha bolado um baseado pra mim...',
    { pergunta: 'Foi a Gabi mesmo que bolou aquele baseado?', certa: 2,
      acertou: 'Isso! Pediu pronto pro amigo, achando que eu fumava!', errou: 'Que nada! Encomendou pronto com o amigo dela!' },
    { pergunta: 'Qual dessas comidas a chef Gabi mais ama?', opcoes: ['Sushi', 'Feijoada', 'Ostra'], certa: 3,
      acertou: 'Ostra! A chef aprova!', errou: 'Eliminadas da cozinha! Brincadeira, tenta de novo.' },
    { pergunta: 'Em que cidade eu pedi a Gabi em casamento?', opcoes: ['Paris', 'Roma', 'Barcelona', 'Lisboa'], certa: 3,
      acertou: 'No último dia de 3 meses de viagem!', errou: 'Errou! E ela já achando que eu não ia pedir...' },
    { pergunta: 'A Mia dorme abraçada comigo?', certa: 2,
      acertou: 'Pois é... a Mia só dorme abraçada com a Gabi.', errou: 'Quem dera! Ela troca o Sulei pela Gabi toda noite.' },
    'Antes da chef, deixa eu terminar um código no Claude... Me vençam!',
    { luta: true },
    'Tá bom, a chef manda! Levem o prêmio... e não contem que eu perdi!',
  ],
  // desafio: a geladeira só sai com o Sulei junto e o Toddynho dele encontrado
  obstaculo: {
    imagem: 'geladeira',
    buscar: [{ imagem: 'toddynho', nome: 'a caixinha de Toddynho' }],
    bloqueado: ['Uma GELADEIRA aberta e vazia tranca o caminho.', 'Está faltando uma coisa muito importante aqui dentro...'],
    falta: 'Sem o meu Toddynho eu não saio do lugar!',
    resolve: ['Meu Toddynho! Achei que nunca mais ia te ver.', { narrador: 'O Sulei guarda a caixinha, fecha a geladeira e o caminho se abre.' }],
  },
});
