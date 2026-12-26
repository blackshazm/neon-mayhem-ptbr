# Multiplayer — M2 "coop" (relato)

Continuando `docs/MULTIPLAYER-M1.md` (commit `c1ae811`). Objetivo do marco:
missões compartilhadas, polícia reagindo ao grupo, eventos grandes
sincronizados sem sincronizar cada NPC.

## O que foi feito

- **Missão compartilhada**: o cliente observa a própria missão marcada
  (início por polling de `missions.active`; fim pelo gancho no `finish()`
  de missions.js, que agora avisa `GAME.mp.missionEnded(id, win)`).
  Começo vira evento `{k:'mission',phase:'start',mid}`; fim vira
  `{...,phase:'end',win}` — os dois validados nos servidores e com anti-eco
  nos dois sentidos. Quem recebe o início, estando livre, abre a **mesma**
  missão marcada pela API nova `missions.coopStart(id)` (mesmo `start()`
  interno do anel, com `defAvailable` e exigência de carro para corrida);
  ocupado ou sem a missão disponível na sua história, só recebe o aviso.
  Quem recebe o fim encerra a sua cópia com `missions.coopEnd(id, win)`
  (mesmo `finish()` interno: prêmio/estado iguais aos de terminar lá fora).
  Missão de outra pessoa — job/peça de história lateral (strangers/heist/
  prologue/guide) — não entra neste marco: só as marcadas de `missions`.
- **Polícia do grupo**: o estado de 10 Hz ganhou `wn` (0–6, validado nos
  servidores). A cada 0,5 s, se um companheiro a até 300 m tem mais estrelas
  que você, a sua polícia sobe para o nível dele (`police.setWanted`) — o
  calor é do grupo enquanto alguém estiver quente; quando o companheiro
  esfria, as suas estrelas caem pela lógica normal da polícia.
- **Eventos grandes, sem sincronizar NPC**: missão (início/fim) e nível de
  procurado são os eventos grandes deste marco. NPC/trânsito/polícia seguem
  locais em cada aparelho (o tráfego já nasce do RNG fixo 777; peds usam
  `Math.random` e divergem entre clientes — sincronizar a cidade inteira
  segue fora, como manda o plano; a semente da sala continua trocada no
  welcome para quem quiser ligar RNG a ela no futuro).

## Arquivos

`js/multiplayer.js` (poll/início, fim, `applyGroupHeat`, `wn`),
`js/missions.js` (gancho em `finish()` + exports `coopStart/coopEnd` —
11 linhas, sem tocar na lógica da missão),
`server/local.js` + `server/worker.js` (`wn` no estado, relay `mission`),
`test/mp-room.js` (+2 checks), `test/mp-coop.js` (novo).

## Verificação

- `node test/mp-coop.js` — **PASSOU (10/10)**: duas páginas; A abre
  `courier2` e B abre a mesma sozinho pelo evento; A falha a corrida e a
  cópia de B encerra junto; A ganha 3 estrelas e B sobe para 3 pela polícia
  do grupo. Sem erros de página.
- `node test/mp-room.js` — **PASSOU (18/18)** com `wn` e evento `mission`.
- `node test/smoke.js` — **PASSOU**.
- `node test/regressions.js` — as mesmas **17 falhas pré-existentes** do
  HEAD, nenhuma nova (o gancho no `finish()` é no-op sem sala ativa).

## Limites do M2 (de propósito)

- A cópia da missão roda paralela e local em cada aparelho (NPC, drops e
  rivais são os de cada um). O fim de um encerra para todos, mas o progresso
  no meio não é somado — é "mesma missão, mesmo fim", não física conjunta.
- Corrida compartilhada exige carro dos dois lados (o `start` de corrida
  cancela sem carro, como no single-player); sem carro, vira só aviso.
- Polícia do grupo só propaga para quem está a até 300 m do companheiro
  quente; longe demais, cada um com a sua.
