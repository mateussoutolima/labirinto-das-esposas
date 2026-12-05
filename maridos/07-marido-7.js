// JORNADA DO SULEI (vaga 7) — PROVISÓRIA: falta a entrevista (/config-marido).
// Como escrever: veja maridos/LEIAME.md. Para testar só esta jornada:
//   index.html?testar=Sulei

marido({
  esposa: 'Gabriela', // aparece no título, para o grupo dela escolher o lado
  nome: 'Sulei', time: 2, boneco: 5, foto: 'fotos/joao.png', premio: 'tocha',
  aventura: [
    'Amor! Que bom que você chegou, eu me perdi nesse labirinto.',
    { pergunta: 'Você casaria comigo de novo?', certa: 1, acertou: 'Ufa! Então me leva daqui.', errou: 'Como assim?! Pensa de novo...' },
    'Pega essa TOCHA, vai ajudar. Bora!',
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
