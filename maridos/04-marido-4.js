// JORNADA DO MARIDO 4 — só o marido 4 edita este arquivo (assim ninguém briga no merge).
// Como escrever: veja maridos/LEIAME.md. Para testar só esta jornada:
//   index.html?testar=Marido 4

marido({
  ativo: false, // jornada genérica, fora do jogo: são 3 maridos por time
  nome: 'Marido 4', foto: '', premio: 'Um brinde com as madrinhas!',
  aventura: [
    'Parou! Ninguém passa sem responder a pergunta final.',
    { pergunta: 'Você casaria comigo de novo?', certa: 1, acertou: 'SIM! A saída está logo ali!', errou: 'Como assim NÃO?! Pensa de novo...' },
    'Bora pra saída! Mas antes, um prêmio pra comemorar.',
  ],
});
