// JORNADA DO RIKE (vaga 6) — PROVISÓRIA: falta a entrevista (/config-marido).
// Como escrever: veja maridos/LEIAME.md. Para testar só esta jornada:
//   index.html?testar=Rike

marido({
  nome: 'Rike', time: 2, boneco: 4, foto: 'fotos/heik.png', premio: 'tocha',
  aventura: [
    'Amor! Que bom que você chegou, eu me perdi nesse labirinto.',
    { pergunta: 'Você casaria comigo de novo?', certa: 1, acertou: 'Ufa! Então me leva daqui.', errou: 'Como assim?! Pensa de novo...' },
    'Pega essa TOCHA e bora!',
  ],
});
