// Analytics DESLIGADO na versão PT-BR (Marco 1): no-op total, sem rede.
//
// O original contava visitas/eventos via GoatCounter. Nesta versão o jogo
// é 100% offline: este módulo não carrega script externo, não envia nada e
// não guarda nada. As chamadas GAME.track(...) espalhadas pelo jogo ficam
// como no-op de propósito — vários pontos chamam sem guarda
// (if (GAME.track)), então remover a função quebraria o jogo; mantê-la
// vazia preserva o comportamento sem custo.
GAME.analytics = { track: function () {} };
GAME.track = function () {};
