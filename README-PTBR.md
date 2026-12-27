# NEON MAYHEM - Versão PT-BR

**Costa Rosa, 1986.** Um open world neon para você jogar no navegador. Roube um carro, foge da polícia, faça uma missão, compre um apartamento com os lucros. Ou apenas passe a noite pela beira-mar com a rádio ligado.

⚠️ **Esta é uma versão de tradução não oficial para o jogo original de Pranshu Parmar.**

---

## Como jogar no PC (navegador)

1. **Abra no navegador:** acesse `index.html` ou um servidor estático
2. **Execute localmente:** 
   ```bash
   python3 -m http.server 8000
   # Abra http://localhost:8000
   ```
   ou qualquer serviço de hospedagem estática (GitHub Pages funciona)

3. **O jogo funciona offline:** não faz nenhuma requisição de rede
4. **Controles:** use teclado/mouse, controle de gamepad ou toque na tela

---

## Jogabilidade

- 🚗 **Dirigir:** carros, motos, limusine, caminhão de sorvete, caminhão, tank
- 🚁 **Voar:** helicóptero, avião, paracaidista, barco a vela, jet ski
- 🚓 **Fuga da polícia:** 6 estrelas de pressão: blockings, spike strips, lanças, helicóptero e no 6º: o exército
- 📖 **História:** 17 missões em 3 atos, 1 anel de ouro por vez, com Lola (companheira) e a Señora
- 💼 **Trabalhos:** corridas, courier, rampage, takedown, táxi, ambulância
- 🏝️ **Ilhas:** ilha principal neon, e Isla Verde (abre com a história)
- 🏠 **Imóveis:** lojas, cassino, showroom de carros, casas para compra
- 🔍 **Caças:** 35 jumps e 30 mixtapes perdidos

---

## Multiplayer (2-4 jogadores)

O jogo inclui **multiplayer local**:

1. **Para teste local:** execute o relay no PC:
   ```bash
   node server/local.js 8787
   ```

2. **No navegador do PC:** acesse o jogo normalmente

3. **No celular/M54:**
   - Abra o APK ou navegador
   - No lobby, preencha o campo **Servidor** com: `ws://IP-DO-PC:8787`
   - Crie uma sala no PC e entre com o código no celular (ou vice-versa)

4. **Recursos multiplayer:**
   - Salas com código (2-4 jogadores)
   - Avatar de jogadores com nome
   - Missões compartilhadas (início/fim)
   - Polícia reage ao grupo (até 300m)
   - Chat rápido (teclas 1-6)

---

## Controles

| Ação | Teclado/Mouse | Controle | Touch |
|------|---------------|----------|-------|
| Mover/olhar | W A S D / mouse | stick esquerdo/direito | stick / arrastar |
| Correr/pular | Shift / Space | B / A | RUN / JUMP |
| Mira/disparar | RMB / LMB | LT / RT | AIM / FIRE |
| Entrar/sair | F | Y | ENTER / EXIT |
| Acelerar/frear | W A S D / Space | RT/LT + stick | GAS / BRAKE + stick |
| Buzinar | G | R3 | 📢 |
| Mapa/pausar | P / Esc | BACK / START | tocar radar / ❚❚ |
| Perguntar à Lola | L | START → 📟 ASK LOLA | 📟 / ❚❚ → 📟 |

---

---

## Contato

- **Tradução PT-BR:** Weslley
- **Jogo original:** Pranshu Parmar (Apache License 2.0)
- **GitHub original:** https://github.com/pranshuparmar/neon-mayhem
- **Este repositório:** https://github.com/weslley/neon-mayhem-ptbr

> **Para jogar no GitHub Pages (quando ativado):** após o Weslley ativar GitHub Pages na branch `main`, o jogo estará disponível em `https://weslley.github.io/neon-mayhem-ptbr/`

---

## Créditos

- **Jogo base:** Pranshu Parmar
- **Licença:** Apache License 2.0 (veja arquivo LICENSE)
- **three.js:** MIT License (veja THREE.LICENSE)
- **Tradução não oficial:** esta versão não é afiliada a Rockstar Games ou Take-Two Interactive

---

## Arquivos relevantes

- `server/local.js` - Relay local de salas (WebSocket)
- `server/worker.js` - Worker Cloudflare Durable Objects (pronto para deploy)
- `test/mp-*.js` - Testes de multiplayer
- `docs/` - Documentação detalhada