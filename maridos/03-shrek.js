// JORNADA DO SHREK — só o dono do Shrek edita este arquivo (assim ninguém briga no merge).
// Como escrever: veja maridos/LEIAME.md. Para testar só esta jornada:
//   index.html?testar=Shrek

marido({
  nome: 'Shrek', time: 2, boneco: 'ogro', foto: 'fotos/artur.png', premio: 'picareta',
  aventura: [
    { narrador: 'Um marido verde e enorme está sentado na lama, comendo uma cebola.' },
    'Ei! O que vocês estão fazendo no MEU pântano?!',
    { pergunta: 'Vocês vieram buscar o marido mais cheiroso da festa?', certa: 1, acertou: 'Cheiroso?! Ninguém nunca me disse isso...', errou: 'Então podem voltar por onde vieram!' },
    { pergunta: 'Ogros são cheios de camadas, que nem...', opcoes: ['Uma cebola', 'Um bolo de casamento', 'Um pavê', 'Um véu'], certa: 1, acertou: 'Isso! Camadas! Vocês entendem de ogro.', errou: 'Não, não... pensa em algo que faz chorar.' },
    { pergunta: 'Ele pode levar o burro falante pra morar com vocês?', certa: 2, acertou: 'Tá bom... ele ia falar o dia inteiro mesmo.', errou: 'Sério?! Ele não ia calar a boca nunca. Tenta de novo!' },
    'Tá bom, vocês venceram. Levem essa PICARETA: tem uma pedra enorme no caminho.',
  ],
});
