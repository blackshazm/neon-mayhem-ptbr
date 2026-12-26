# Servidor de sala — multiplayer do Neon Mayhem PT-BR

Sala de 2 a 4 jogadores com código. Cada cliente manda o próprio estado a
10 Hz (`{t:'s',x,y,z,h,sp,car,ct,cc}`) e o servidor só repassa para os outros
da mesma sala (`/room/<CODIGO>?name=<nome>`). Sem banco, sem conta de jogador,
sem dado pessoal: o nome é o apelido que a pessoa digita no lobby.

## Testar agora, sem conta (dev local / rede local)

```text
node server/local.js 8787
```

Esse relay é Node puro (só biblioteca padrão), feito para o PC de teste e
para o celular na mesma rede Wi-Fi: sirva o jogo em HTTP no PC e abra, no
celular, a mesma URL com `?mp=ws://192.168.x.x:8787` — ou crie a sala pelo
lobby no PC e entre com o código no celular. Os dois aparelhos precisam
alcançar o PC na porta 8787.

Teste do protocolo: `node test/mp-room.js` · prova do fantasma em duas
páginas: `node test/mp-ghost.js`.

## Publicar (Cloudflare) — precisa do Weslley

`worker.js` + `wrangler.toml` são o servidor definitivo: um Worker na frente
e um Durable Object por sala (WebSocket). Publicar exige a **conta Cloudflare
gratuita do Weslley, criada com ele presente** — nenhum deploy foi feito aqui.

Com a conta pronta, o caminho é: instalar o wrangler em `server/`, `wrangler
login` (no navegador dele), `wrangler deploy`, e os jogadores passam a
conectar no `wss://<worker>/room/<CODIGO>` (via `?mp=` ou, servindo o jogo
no mesmo domínio com rota para o Worker, sem parâmetro nenhum).

Conta prática do free tier (plano): 4 jogadores × 10 msgs/s com peso de
cobrança de mensagem recebida ≈ 13 h de sala cheia/dia; estourar só faz
falhar até 00:00 UTC, não gera conta.
