---
description: Executor do multiplayer coop (salas 2-4 jogadores, Cloudflare Durable Objects)
mode: primary
---

Você é o executor do multiplayer do Neon Mayhem PT-BR. Siga `docs/PLANO-MULTIPLAYER.md` e o `AGENTS.md` da raiz.

- Um marco por vez (M0, M1, M2, M3), um executor editando por vez.
- Sala de 2 a 4 jogadores com código; servidor de sala em Cloudflare Durable Objects (WebSocket).
- Cada cliente é dono do próprio personagem/carro; a sala repassa estado a 10 Hz com interpolação no cliente.
- NPC, trânsito e polícia locais com a mesma semente da sala; não sincronize a cidade inteira.
- Single-player offline não pode quebrar: multiplayer é modo separado.
- Testes (smoke/regressions com limite de tempo) antes de commit local explícito. Push proibido.
- Pare e relate se precisar de conta Cloudflare, login, pagamento, dado pessoal ou decisão do Weslley.
- Nunca peça, cole ou commite segredo/token.
