# Multiplayer — M1 "interação" (relato)

Continuando `docs/MULTIPLAYER-M0.md` (commit `b172572`). Objetivo do marco:
tiro/dano/morte sincronizados, chat rápido, entrar/sair e reconexão.

## O que foi feito

- **Eventos `ev` sobre o mesmo WebSocket** (relayed pelos dois servidores com
  campos validados; tipo desconhecido é descartado):
  - `shot{x,y,z,dx,dz,amt,wpn,range,blk}` — cada pellet de `fireGun`
    (combat.js) vira um evento com o raio e o dano da arma, mais `blk`: a
    distância do bloqueio que o raycast local do atirador encontrou (parede/
    carro/ped), ou 0. A autoridade do dano é de quem recebe: o receptor testa
    o raio contra o próprio corpo a pé (círculo 0,55 m), piloto exposto de
    moto ou o próprio carro, e aplica `GAME.playerDamage` /
    `vehicles.damageCar(...,'remote-mp')` em si. A oclusão vem do mundo do
    atirador de propósito: o `segmentClear` local do receptor deu
    falso-negativo em teste (o mundo cliente pode divergir em props), então
    quem atira manda o bloqueio do próprio raycast, coerente com o traçador
    que ele viu. Sem anti-cheat, como manda o plano.
  - `punch{x,z,amt,wpn}` — soco/arma branca: o receptor aplica se estiver no
    alcance do ponto do golpe (e não dentro de carro fechado).
  - `chat{text}` — chat rápido: tecla **Y** abre a barra com 6 frases prontas
    (clique ou teclas 1–6; Esc/Y fecha e devolve o mouse ao jogo). Quem recebe
    vê `Nome: frase` na linha de mensagens.
- **Morte sincronizada**: o estado de 10 Hz ganhou `st` (`alive|wasted|
  busted` — whitelisted nos servidores). Remoto morto/preso cai no chão como
  ped; ao renascer, levanta.
- **Entrar/sair e reconexão**: sair continua avisando na hora (`leave`).
  Se a conexão cair depois do welcome, o cliente reconecta sozinho à mesma
  sala com backoff (1s→2s→4s→8s), sem reiniciar o jogo nem trocar de lugar;
  no novo welcome, quem saiu durante a queda é removido da tela e os que
  restaram ficam. Sair de propósito (loop/fechar) não reconecta.

## Arquivos

`js/multiplayer.js` (eventos, dano, chat, reconexão, pose de morto),
`js/combat.js` (2 ganchos: pellet em `fireGun`, ponto em `punch`),
`server/local.js` + `server/worker.js` (relay de `ev` validado + `st`),
`index.html` (CSS da barra de chat), `test/mp-room.js` (+3 checks de evento),
`test/mp-interact.js` (novo).

## Verificação

- `node test/mp-interact.js` — **PASSOU (12/12)**: duas páginas; chat A→B por
  nome; tiro real de pistola (munição 30→29) tira 26 de vida de B (100→74);
  B morto aparece `wasted` para A e `alive` depois do respawn; B derruba a
  conexão e volta à mesma sala (A vê leave e peer de novo). Sem erros.
- `node test/mp-room.js` — **PASSOU (16/16)** com os checks de evento.
- `node test/smoke.js` — **PASSOU** (offline continua: sem ação no lobby,
  nenhuma conexão).
- `node test/regressions.js` — as mesmas **17 falhas pré-existentes** do HEAD
  (provadas no M0), nenhuma nova.

## Limites do M1 (de propósito)

- Granada/molotov/foguete/explosão de carro ainda não sincronizam — só tiro
  direto e melee. É o próximo passo natural se o M2 pedir.
- Chat é só frases prontas (nada de texto livre/dado pessoal digitado).
- Reconexão volta à sala, mas quem caiu perde o estado aberto (snapshots) e
  reaparece do próximo estado — suficiente para sala fantasma com interação.
- Missões/polícia do grupo continuam locais — M2.
