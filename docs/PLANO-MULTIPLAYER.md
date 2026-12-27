# Plano Multiplayer — Neon Mayhem PT-BR

Aprovado por Weslley em 2026-12-26. Objetivo: jogar com mais jogadores, cooperativo pequeno.

## Decisões

- 2 a 4 jogadores por sala, com código de sala. Sem mundo aberto público no começo.
- Servidor de sala: Cloudflare Durable Objects (WebSocket). Free: 100.000 requisições/dia; mensagem WebSocket recebida conta 20 por 1. Conta prática: 4 jogadores x 10 atualizações/s = 40 msg/s, ~13 h de sala cheia/dia no free. Estourar não gera conta: falha até resetar 00:00 UTC.
- Alternativa futura: Colyseus. Descartado: PartyKit hospedado (fecha out/2026) e P2P puro (NAT móvel exige TURN).
- Cada cliente é dono do próprio personagem/carro; a sala repassa posição/rotação/estado. Sem anti-cheat no começo.
- NPC, trânsito e polícia locais em cada aparelho, mesma semente da sala.
- Single-player continua offline. Multiplayer é modo separado no menu.
- Licença Apache-2.0 e créditos mantidos. Sem push sem ok do Weslley.

## Marcos

- M0 Sala fantasma: menu criar/entrar com código, servidor de sala mínimo, ver o outro andando/dirigindo com nome. Prova PC + M54. Testes verdes, commit local após aprovação.
- M1 Interação: tiro/dano/morte sincronizados, chat rápido, entrar/sair e reconexão. Prova 2-4 jogadores.
- M2 Coop: missões compartilhadas, polícia reagindo ao grupo, eventos grandes sincronizados sem sincronizar cada NPC.
- M3 APK multiplayer: APK debug novo testado no M54 em rede móvel e Wi-Fi.

## Riscos

- Latência resolvida com 10 Hz + interpolação para coop.
- Teto diário do free: sala por código entre amigos não estoura; sala pública sim.
- M2 é o maior retrabalho (missão/polícia single-player).
- Publicar o servidor exige conta Cloudflare gratuita do Weslley, criada com ele presente.
