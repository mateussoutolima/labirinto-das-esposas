// Tela de comandos e objetivos: aparece ao entrar em cada modo, antes da tela inicial dele.
// O texto de cada modo fica em window.Instrucoes[id] (id do modo em window.Modos).
// Teclado: time da esquerda W A S D, F (A), G (B), E (falar), 1 (Start);
//          time da direita setas, K ou Enter (A), L (B), O (falar), 2 (Start).
(function () {
  const { W, H, txt } = G;

  const Instrucoes = {
    labirinto: {
      objetivo: [
        'Achem todos os maridos do labirinto do seu time e cheguem à saída antes do outro time.',
        'Cada marido tem uma aventura: acertem as perguntas para ele seguir vocês.',
        'Alguns caminhos estão bloqueados e só abrem com o marido certo junto.',
      ],
      comandos: [['Direcional', 'andar'], ['A', 'falar, confirmar e usar a picareta'], ['B', 'voltar'], ['Falar', 'a esposa solta uma frase'], ['Start', 'pausar']],
    },
    duelo: {
      objetivo: [
        'Cada time monta um trio de maridos, um de cada vez.',
        'Na luta, cada time joga na sua vez, como no Pokémon: escolham golpes e trocas.',
        'Quem começa abre só com o golpe certeiro, pela metade (para ninguém sair na frente só pelo sorteio).',
        'Vence quem derrubar os três maridos do outro time.',
      ],
      comandos: [['Direcional', 'escolher marido ou golpe'], ['A', 'confirmar'], ['B', 'desfazer a última escolha'], ['Start', 'pausar']],
    },
    kite: {
      objetivo: [
        'Contornem as boias na ordem, deem as voltas e cruzem a chegada primeiro.',
        'Quem está atrás pode cortar a linha da rival (depois da boia 1 e fora da reta final): ela nada até a pipa e amarra de novo.',
        'Fujam das águas-vivas (deixam lento) e peguem as rajadas a favor.',
      ],
      comandos: [['Esq. / dir.', 'virar'], ['Baixo', 'frear'], ['A', 'arrancada (e amarrar a pipa)'], ['B', 'cortar a linha (só quem está atrás)'], ['Start', 'pausar']],
    },
    ringue: {
      objetivo: [
        'Luta de videogame, um marido contra o outro: melhor de 3 rounds, 60 segundos cada.',
        'Segure para trás para defender (agachado defende a rasteira). Especiais tiram um pouco mesmo na defesa.',
        'Encha a barra de SUPER batendo e solte o golpe mais forte. Comando de meia-lua (↓↘→ + A) dá mais dano que o botão Especial.',
      ],
      comandos: [['Direcional', 'andar, pular, agachar; para trás defende'], ['A / B', 'soco / chute'], ['A + B colado', 'agarrão (e escapar dele)'], ['Especial (X)', 'parado: projétil'], ['X + direção', 'frente, cima ou baixo (SUPER)'], ['Start', 'pausar']],
    },
    torneio: {
      objetivo: [
        'Escolham quantas partidas de cada jogo. Eles são jogados um depois do outro.',
        'Cada partida vencida vale 1 ponto. Quem tiver mais pontos no fim é a campeã.',
        'Deu empate? Uma partida rápida de desempate decide (a montagem mostra qual). Número ímpar de partidas evita o empate.',
      ],
      comandos: [['Cima / baixo', 'escolher o jogo'], ['Esq. / dir.', 'quantas partidas'], ['A', 'começar o torneio'], ['B', 'voltar']],
    },
    mercado: {
      objetivo: [
        'Lista à mão: peguem tudo da lista e passem no caixa primeiro.',
        'Lista de memória: decorem a lista no começo. +1 por produto da lista, -1 por produto de fora e bônus por terminar antes. Mais pontos vence.',
      ],
      comandos: [['Direcional', 'andar'], ['A', 'pegar o produto e pagar no caixa'], ['B', 'abrir a lista (parado)'], ['Falar', 'na escolha: lista à mão ou de memória'], ['Start', 'pausar']],
    },
  };
  const TECLAS = { 'Cima / baixo': 'W S / ↑ ↓', Direcional: 'W A S D / setas', 'Esq. / dir.': 'A D / ← →', Baixo: 'S / ↓', A: 'F / K', B: 'G / L', Falar: 'E / O', Start: '1 / 2 ou Esc', 'A / B': 'F G / K L', 'A + B colado': 'F+G / K+L', 'Especial (X)': 'E / O', 'X + direção': 'E / O + direção' };

  class Tela extends Phaser.Scene {
    constructor() { super('instrucoes'); }
    create(data) {
      this.dados = data || {};
      const m = (window.Modos || []).find((x) => x.id === this.dados.modo) || {};
      const info = Instrucoes[this.dados.modo] || { objetivo: [], comandos: [] };
      this.leaving = false;
      this.cameras.main.setBackgroundColor('#1a1426');
      const g = this.add.graphics();
      for (let i = 0; i < 60; i++) { g.fillStyle(0xffffff, Math.random() * 0.5 + 0.2); g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
      if (m.icone && this.textures.exists(m.icone)) this.add.image(W / 2 - 230, 44, m.icone).setScale(3);
      txt(this, W / 2, 44, (m.nome || '').toUpperCase(), 20, '#ffd6e6', { pixel: true, stroke: '#702040', strokeThickness: 7 }).setOrigin(0.5);

      // objetivo (esquerda) e comandos (direita)
      const caixa = (x, y, w, h, titulo) => {
        this.add.rectangle(x + w / 2, y + h / 2, w, h, 0x2a2140).setStrokeStyle(3, 0x5a4a80);
        txt(this, x + 18, y + 14, titulo, 12, '#ff8fb8', { pixel: true });
      };
      const y0 = 92, h = 378;
      caixa(24, y0, 440, h, 'OBJETIVO');
      let y = y0 + 46;
      for (const linha of info.objetivo) {
        txt(this, 42, y, '•', 26, '#fff27a');
        const t = txt(this, 64, y, linha, 26, '#ffffff', { wordWrap: { width: 380 } });
        y += t.height + 12;
      }
      caixa(484, y0, 452, h, 'COMANDOS');
      y = y0 + 48;
      for (const [botao, acao] of info.comandos) {
        txt(this, 502, y, botao, 11, '#fff27a', { pixel: true });
        txt(this, 502, y + 18, TECLAS[botao] || '', 19, '#8a80a8');
        txt(this, 652, y + 2, acao, 25, '#ffffff', { wordWrap: { width: 270 } });
        y += 56;
      }
      txt(this, W / 2, 500, 'A ou Enter: começar   •   B ou Esc: voltar', 26, '#fff27a').setOrigin(0.5);
      this.since = this.time.now + 400; // o aperto que trouxe até aqui não pula esta tela
    }
    update(time) {
      if (this.leaving || time < this.since) return;
      if (Input.anyJustDown('b') || Input.keyTapped('Escape')) { this.leaving = true; this.scene.start(Torneio.volta()); return; }
      if (Input.anyJustDown('a') || Input.anyJustDown('start') || Input.keyTapped('Enter')) {
        this.leaving = true;
        // no torneio, as instruções de um modo aparecem uma vez só (depois o placar oferece revê-las).
        // Só conta como visto quem começou o modo daqui: voltar com B não marca
        if (window.Torneio && Torneio.ativo && this.dados.modo) Torneio.visto(this.dados.modo);
        this.scene.start(this.dados.cena || 'modos');
      }
    }
  }

  window.Instrucoes = Instrucoes;
  window.InstrucoesScene = Tela;
})();
