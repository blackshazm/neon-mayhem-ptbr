# Multiplayer — M0 "sala fantasma" (relato)

Objetivo do marco (docs/PLANO-MULTIPLAYER.md): menu criar/entrar com código,
servidor de sala mínimo, ver o outro jogador andando e dirigindo com nome.
Servidor Cloudflare Durable Objects em modo local/dev primeiro; nada publicado
sem o Weslley (conta Cloudflare é decisão dele, com ele presente).

## O que foi feito

- `js/multiplayer.js` — cliente do modo: lobby na tela inicial (nome + criar
  sala com código de 6 letras/números, ou entrar com o código), conexão
  WebSocket, envio do próprio estado a 10 Hz (dono do próprio
  personagem/carro), recepção com interpolação (~120 ms de atraso sobre
  snapshots), avatar remoto (ped com animação de andar ao andar; mesh do carro
  real do jogo ao dirigir) com nome flutuante. Nada conecta sem ação do
  jogador: a tela inicial, o single-player offline e os testes existentes
  seguem como antes.
- `index.html` — painel do lobby na tela inicial + script do cliente. O lobby
  captura clique/Enter próprios para não disparar o "aperte Enter" da tela.
- `js/main.js` — três ganchos mínimos: liga o lobby no boot; sala multiplayer
  não dispara o prólogo (a história continua pendente para o single-player);
  `GAME.mp.update(dt)` no fim do tick (envio 10 Hz + movimento dos fantasmas).
- `server/local.js` — relay de sala para dev/rede local em Node puro (só
  biblioteca padrão): `node server/local.js 8787`, salas de até 4, mesmo
  código = mesma semente (FNV do código, entregue no welcome).
- `server/worker.js` + `server/wrangler.toml` + `server/package.json` +
  `server/README.md` — o servidor definitivo Cloudflare (Worker + Durable
  Object por sala, hibernação), pronto para deploy quando o Weslley criar a
  conta gratuita com ele presente. Nenhum deploy foi feito.

Protocolo (os dois servidores): `ws://<host>/room/<CODIGO>?name=<nome>` →
`welcome{id,slot,seed,code,peers}` · `peer` · `leave` · `full` (5º recusado) ·
`s` repassado só aos outros, com campos `x,y,z,h,sp,car,ct,cc` sanitizados.

Endereço do servidor no cliente, por prioridade: `?mp=ws://…` na URL →
localStorage `nm_mp_server` → `ws://<host>:8787` em localhost/LAN →
`wss://<mesmo host>` (deploy no mesmo domínio).

## Verificação

- `node test/mp-room.js` — **PASSOU (13/13)**: criar/entrar, welcome+peers,
  repasse de estado só ao outro, dirigir (tipo/cor), salas separadas por
  código, mesma semente para o mesmo código, 4º entra (slot 3), 5º recusado
  (`full`) e aviso de saída.
- `node test/mp-ghost.js` — **PASSOU (7/7)**: duas páginas Chromium contra o
  relay; A cria (sala `C9SSYD` no teste), B entra com o código (slot 1,
  mesma semente), B vê Ana com ped nomeado, andando ((356,40)→(356,27.96)) e
  depois dirigindo sedan (avatar de carro em B). Sem erros de página nos dois.
  Detalhe de ambiente registrado no teste: página em fundo não tem rAF e o
  jogo auto-pausa, então o teste deixa o remetente em frente e consulta o
  outro por polling — quem testar multiplayer em duas abas deve saber disso.
- `node test/smoke.js` — **PASSOU** (14/14, zero requisições externas: o
  single-player sem ação no lobby não abre conexão nenhuma).
- `node test/regressions.js` — 17 falhas, **as mesmas 17 no HEAD limpo sem
  este marco** (rodadas num worktree separado): clusters guide/first-day/
  briefing/story/cheats da tradução PT-BR anterior + 1 de auditoria de ponte.
  Zero regressão nova do M0. `node test/analytics.js` também já falhava
  antes por design do Marco 1 (analytics desligado = stub no-op, o teste
  antigo espera o GoatCounter).
- Screenshots da tela inicial com o lobby conferidos em 1280×720 e em
  844×390 (paisagem de celular): tudo visível, sem sobreposição com o rodapé
  de créditos depois do ajuste de altura curta. Jogar em 2 aparelhos de
  verdade (PC + M54 na mesma rede) fica para a prova com o Weslley: o relay
  local aceita conexões LAN (`?mp=ws://<ip-do-pc>:8787`), mas nenhum aparelho
  foi usado aqui.

## Limites do M0 (de propósito)

- Sem tiro/dano/morte/chat/reconexão — M1. Sem missões compartilhadas nem
  polícia do grupo — M2. Sem APK — M3 (`www/` não foi tocado).
- Fantasma é só visual: sem colisão com o remoto e sem piloto visível dentro
  do carro (inclusive moto) neste marco.
- NPC/trânsito/polícia seguem locais; a semente da sala é trocada e guardada
  (`GAME.mp.seed`), mas semear o RNG do mundo inteiro é trabalho do M2.
- No multiplayer o save local continua sendo gravado como no single-player
  (dinheiro/estado da sua sessão); nada do remoto entra no seu save.
