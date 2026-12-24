# Neon Mayhem em português (PT-BR) + APK Android — plano completo

**Decisão do Weslley (24/12/2026):** o jogo é o **Neon Mayhem**. Primeiro traduzir para português brasileiro; depois gerar APK para celular. O SynthCity fica só como referência de técnica, não é o projeto.

**Regra de execução:** primeiro este documento e os agentes preparados. Depois, com o PC ligado, abrir a pasta no Desktop, clonar o repositório, copiar `AGENTS.md` + `.opencode/agents/` para dentro do projeto e usar o OpenCode **um marco por vez**, com teste e aprovação do Weslley entre marcos. Nada de push sem ok dele.

---

## 1. O que é o projeto

- Jogo original: **Neon Mayhem — Costa Rosa, 1986**, mundo aberto neon no navegador (andar, dirigir, missões, polícia, lojas, história).
- Repositório: https://github.com/pranshuparmar/neon-mayhem
- Jogar online: https://pranshuparmar.github.io/neon-mayhem/
- Licença do código: **Apache-2.0** (arquivo `LICENSE` no repo). Three.js tem licença própria (`THREE.LICENSE`, MIT).
- É uma homenagem de fã, sem assets originais do GTA. Manter o aviso de não afiliação com Rockstar/Take-Two.

### Auditoria feita em 24/12/2026 (commit `023be9a`)

| Item | Fato conferido |
|---|---|
| Tamanho do clone | ~6,9 MB |
| Estrutura | `index.html` + pasta `js/` com ~48 módulos + `media/social-card.png` + `test/` + `docs/` |
| Linhas de JavaScript | ~38.700 linhas nos módulos do jogo (não são 14 mil como estimado antes; o projeto cresceu) |
| Build | **Não tem build**: JavaScript puro + Three.js r128 vendorizado em `js/lib/three.min.js`. Roda de `file://` ou servidor estático |
| Assets | Modelos, texturas e sons gerados por código; sem arquivos de asset do jogo |
| Celular | **Já tem controles touch** (`js/touch.js`), HUD responsivo e `viewport-fit=cover`. Isso facilita muito o APK |
| Save | No navegador (localStorage), com exportar/importar (`js/export.js`) |
| Analytics | `js/analytics.js` conta visitas via GoatCounter quando publicado. **Na nossa versão: remover/desligar** (privacidade + offline) |
| Testes | `test/smoke.js`, `test/analytics.js`, `test/regressions.js`, `test/story.js` (rodam headless; conferir como o autor roda antes de usar) |
| Textos | **Espalhados pelo código**, sem sistema de tradução (i18n). É o maior trabalho do projeto |

Módulos com mais texto para traduzir (por tamanho e função): `missions.js` (3.699 linhas), `shops.js` (2.215), `hud.js` (2.047), `strangers.js` (1.429), `interiors.js` (1.249), `lola.js` (573), `prologue.js` (648), `cast.js`, `story.js`, `scenes.js`, `guide.js`, `dj.js`, `cheats.js`, `credits.js`, além de placas/anúncios gerados em `city.js`, `isla.js` e `landmarks.js`.

---

## 2. Escopo

### Entra

1. Tradução PT-BR de toda a interface: título, menus, pausa, mapa, HUD, controles, botões touch, configurações.
2. Tradução das mensagens de gameplay: objetivos, missões, lojas, negócios, polícia, conquistas/dicas.
3. Tradução da história e diálogos: prólogo, Lola, estranhos, cenas, rádio/DJ.
4. Placas e anúncios genéricos em português (nomes próprios da cidade podem ficar).
5. Remoção do analytics; jogo 100% offline.
6. APK Android debug instalável no celular do Weslley (M54), depois APK/AAB release assinado se ele quiser distribuir.

### Não entra (por enquanto)

- Mudar gameplay, mapa, história ou visual além do necessário para texto caber.
- Trocar o nome do jogo ou apagar créditos do autor.
- Publicar na Play Store (decisão separada; exige conta de desenvolvedor paga e revisão de marca/licença).
- Push para GitHub, fork público ou divulgação sem ok do Weslley.

### Decisões de tradução (fechadas neste plano, ajustáveis)

- **Nome do jogo:** manter “Neon Mayhem” + subtítulo “tradução PT-BR não oficial” nos créditos/tela inicial.
- **Cidade e personagens:** manter nomes próprios (Costa Rosa, Lola, Señora, Rico Salazar). Traduzir o resto.
- **Códigos de cheat:** manter as palavras-código originais (compatibilidade), traduzir só as descrições.
- **Dinheiro:** manter `$` do jogo (é a moeda da ficção), sem converter para R$.
- **Tom:** português brasileiro natural, frases curtas de jogo; gíria leve, sem forçar. Glossário único para termos repetidos (ex.: “heat” = “nível de procurado”, “job” = “trabalho/missão”, conforme contexto).

---

## 3. O que o Weslley precisa providenciar

| Item | Para quê | Quando |
|---|---|---|
| PC ligado, Muse aberto e acesso aprovado | Eu abrir a pasta no Desktop e operar o OpenCode | Início de cada sessão |
| Confirmar a pasta exata | Proposta: `D:\Desktop\neon-mayhem-ptbr` (conferir se o Desktop dele é `D:\Desktop` mesmo) | Marco 0 |
| Modelo do OpenCode escolhido | Ele tem NVIDIA, OpenRouter free e modelos do próprio OpenCode. Um executor só; conferir disponibilidade no seletor antes do marco | Marco 0 |
| Celular M54 para teste | Testar tradução no navegador do celular e depois o APK. Cabo USB só se for instalar via ADB; dá para transferir o APK e instalar manual | Marcos 2 e 6 |
| Nome/ícone do APK | Proposta: “Neon Mayhem PT-BR”, ícone neon rosa/ciano gerado do tema do jogo | Marco 6 |
| Senha da keystore (só ele) | Assinatura do APK release. **Nunca** mandar a senha para agente/modelo free nem deixar no repositório | Marco 6 (release) |
| Aprovar cada marco | Testar, dizer o que ficou estranho, aprovar commit local | Todos |

Custo: **R$ 0** até o APK debug. Play Store (se um dia quiser) tem taxa única de conta de desenvolvedor — fora do escopo agora.

## 4. O que eu (B1sp0) faço

1. Criar/abrir a pasta no Desktop do PC, clonar o repo, copiar este plano + `AGENTS.md` + agentes.
2. Rodar o OpenCode marco a marco, um executor por vez, com os prompts deste documento.
3. Conferir o resultado de verdade: diff, testes, screenshots e o jogo rodando — não confiar só no relato do agente.
4. Commit local explícito por marco aprovado, sem push.
5. Entregar APK debug para instalar no M54 e guiar o teste.

---

## 5. Estratégia de tradução (o ponto técnico central)

O jogo não tem i18n: os textos estão escritos direto nos módulos. Traduzir “na mão” arquivo por arquivo funciona, mas sem organização vira bagunça e quebra teste que procura texto em inglês.

Estratégia em duas camadas:

1. **Inventário primeiro (Marco 1):** agente auditor lista todas as strings visíveis por arquivo, separando: interface, gameplay, história, placas geradas em canvas/textura, e textos que **não** podem mudar (chaves de save, ids, códigos de cheat, nomes de eventos de analytics que serão removidos).
2. **Dicionário central onde compensar:** criar `js/i18n-ptbr.js` com as strings de interface e mensagens repetidas, e trocar os usos aos poucos. Diálogos longos de história podem ser traduzidos direto no módulo, mantendo a estrutura de dados igual (mesmas chaves, só muda o texto).
3. **Nunca traduzir:** chaves de localStorage, ids internos, nomes de variáveis/funções, palavras-código de cheat. Save antigo tem que continuar abrindo.
4. **Testes:** os testes do repo podem procurar textos em inglês. Antes de traduzir, rodar a suíte no original e registrar o resultado-base; depois de cada marco, rodar de novo e atualizar teste só quando a mudança for tradução legítima, explicando no commit.
5. **Texto que estoura a tela:** português costuma ser mais longo que inglês. Cada marco de interface termina com screenshot PC + celular (paisagem e retrato) para conferir corte/sobreposição.

## 6. Marcos (um por vez, com aprovação)

### Marco 0 — Preparação e base conferida
- Criar `D:\Desktop\neon-mayhem-ptbr`, clonar o repo, copiar `AGENTS.md`, `.opencode/agents/` e este plano para `docs/PLANO-PTBR.md`.
- Conferir: `opencode --version`, `opencode agent list` (agentes reconhecidos?), modelo disponível no seletor.
- Rodar o jogo original local (`python -m http.server 8000` ou equivalente) e tirar screenshots-base.
- Rodar os testes do repo e registrar resultado-base em `docs/BASELINE.md`.
- **Pronto quando:** jogo original roda no PC, testes registrados, agentes listados. Commit local: `chore: base original + plano PT-BR` (só docs/agentes, sem tocar no jogo).

### Marco 1 — Inventário de textos + glossário
- Agente auditor (somente leitura) gera `docs/INVENTARIO-TEXTOS.md`: arquivo, tipo de texto, quantidade estimada, risco.
- Criar `docs/GLOSSARIO-PTBR.md` com os termos fechados.
- Desligar analytics já aqui (remover chamada/endpoint, manter o jogo sem rede) — mudança pequena e isolada.
- **Pronto quando:** inventário cobre todos os módulos com texto e o jogo continua rodando igual.

### Marco 2 — Interface em PT-BR (primeira versão jogável traduzida)
- `index.html`: `lang="pt-BR"`, título, meta description.
- Menus, pausa, mapa, HUD, controles, configurações, botões touch, tela de morte/prisão, créditos (mantendo autor original + linha “Tradução PT-BR: Weslley + B1sp0”).
- **Pronto quando:** dá para abrir, jogar 10 minutos e não ver inglês na interface. Screenshots PC + celular aprovados pelo Weslley.

### Marco 3 — Gameplay em PT-BR
- Objetivos e mensagens de missões, lojas/negócios, polícia/procurado, armas, veículos, dicas, cheats (descrições), conquistas internas.
- **Pronto quando:** uma missão completa + uma compra + uma fuga da polícia, tudo em português, sem texto cortado.

### Marco 4 — História e diálogos
- Prólogo, Lola, estranhos, cenas, rádio/DJ, finais. Revisão de tom: ler em voz alta os trechos principais.
- **Pronto quando:** história principal jogável em PT-BR do início ao fim (teste `story.js` verde ou ajustado com justificativa).

### Marco 5 — Placas, anúncios e revisão geral
- Placas/anúncios genéricos em PT (gerados em canvas nos módulos da cidade), nomes de lugares mantidos onde forem próprios.
- Caça final a inglês visível: busca por padrões + playthrough de conferência.
- **Pronto quando:** lista de “inglês restante” só tem nome próprio/código, aprovada pelo Weslley.

### Marco 6 — APK Android (Capacitor)
Pré-requisitos no PC: Node.js LTS atual, Android Studio com SDK (o JDK vem com o Android Studio). Conferir versões exigidas pela versão do Capacitor instalada na época — não chutar número de versão neste plano.

Passos:
1. Criar `package.json` mínimo (o jogo hoje não tem) e instalar `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`.
2. Script de preparo que monta a pasta web do APK (`www/`) copiando só `index.html`, `js/` e `media/` — fora: `test/`, `docs/`, `.git`, arquivos de plano. Nada de analytics dentro do APK.
3. `capacitor.config`: appId proposto `br.com.weslley.neonmayhemptbr` (**decidir antes de publicar qualquer coisa; depois de publicado não troca**), nome “Neon Mayhem PT-BR”, `webDir: "www"`.
4. `npx cap add android`, sincronizar, abrir no Android Studio, gerar **APK debug**, instalar no M54.
5. Ajustes de celular: paisagem travada, tela cheia imersiva, botão voltar = pausa (não fechar o jogo), pausar áudio ao sair do app, limite de pixel ratio para não fritar a GPU, ícone e splash.
6. Teste real no M54: abrir, jogar 15 min, fechar e reabrir (save continua), modo avião (offline total).
7. Release (só se o Weslley quiser distribuir): keystore criada por ele, senha fora do repo e fora de chat com agente; gerar APK/AAB assinado e guardar backup da keystore em dois lugares.

**Pronto quando:** APK debug instalado e jogável no M54, offline, com save persistindo.

## 7. Tempo estimado (honesto)

| Entrega | Estimativa |
|---|---|
| Marco 0 + 1 (base + inventário) | 1 sessão |
| Marco 2 (interface PT-BR jogável) | 1–2 dias de idas e vindas |
| Marcos 3–5 (gameplay + história + placas) | 1–3 semanas no ritmo do Weslley (trabalho 5h–17h, testes à noite) |
| Marco 6 APK debug | 1 sessão depois da tradução, se Android Studio instalar sem briga; +1 sessão de ajustes no M54 |

O gargalo não é traduzir frase solta: é texto espalhado em ~38.700 linhas, teste que pode depender de inglês e conferência visual no celular.

## 8. Licença e créditos (regras que não quebram)

- Manter `LICENSE` (Apache-2.0) e `THREE.LICENSE` no projeto e dentro do APK.
- Criar `NOTICE.md`: jogo original de Pranshu Parmar, link do repo, “tradução PT-BR não oficial”, lista do que foi alterado.
- Arquivos modificados levam aviso curto no topo quando for prático (exigência da Apache-2.0 ao redistribuir).
- Créditos dentro do jogo mantêm o autor; acrescentar a tradução, nunca substituir.
- Não apresentar o jogo como criação do Weslley em GitHub/portfólio. O que é dele: a tradução, a adaptação mobile e o que ele construir em cima — isso sim pode mostrar, explicando a base.
- Apache-2.0 não dá direito à marca/nome do autor. Para uso pessoal e estudo, tranquilo. Para distribuição pública/loja, revisar nome e apresentação antes.

## 9. Riscos e como tratamos

| Risco | Tratamento |
|---|---|
| Tradução quebrar save ou teste | Não traduzir chave/id; baseline de testes no Marco 0; save antigo testado a cada marco |
| Texto PT estourar HUD/botão | Screenshot PC + celular por marco; encurtar frase antes de diminuir fonte |
| Agente free inventar/quebrar código | Um executor por vez, diff pequeno, revisão por agente somente-leitura, eu confiro diff e teste antes do commit |
| Dois agentes editando junto | Proibido neste plano: coordenador delega, um edita, resto lê |
| Segredo vazar para modelo free | Keystore/senha/API nunca em prompt; `.env` fora do projeto |
| APK pesado/lento no M54 | Jogo é leve (~7 MB) e já tem touch; limitar pixel ratio e testar no aparelho real, não só emulador |
| Android Studio/Gradle brigar no PC | Marco 6 isolado; se travar, alternativa é PWA instalável enquanto resolve |

---

## 10. Agentes do OpenCode (preparados neste pacote)

Arquivos prontos para copiar para a raiz do projeto clonado:

```text
AGENTS.md                              <- regras do projeto (vale para todos)
.opencode/agents/coordenador.md        <- agente principal, único que comanda
.opencode/agents/auditor.md            <- somente leitura: inventário e mapa de textos
.opencode/agents/tradutor.md           <- executor de tradução do marco aprovado
.opencode/agents/revisor.md            <- somente leitura: revisa diff e caça inglês restante
.opencode/agents/testador.md           <- roda testes/servidor e relata, sem editar jogo
.opencode/agents/apk-mobile.md         <- executor do Marco 6 (Capacitor/Android)
```

Como funciona no OpenCode atual: agentes são arquivos Markdown em `.opencode/agents/<nome>.md`, com frontmatter (`description`, `mode`, `permissions`) e o corpo como prompt do sistema. Agente `primary` comanda a sessão; `subagent` é chamado pelo principal. Antes do Marco 0, conferir a versão instalada no PC (`opencode --version` e `opencode agent list`); se a versão dele usar formato antigo de frontmatter, adaptar os arquivos à documentação daquela versão antes de rodar — não forçar formato no escuro.

Regras de ouro dos agentes (também estão no `AGENTS.md`):
- Um executor editando por vez. Auditor e revisor nunca editam.
- Um marco por vez, escopo fechado, diff pequeno.
- Teste antes de commit; commit local explícito; **push proibido** sem ok do Weslley.
- Nunca pedir, colar ou registrar segredo (senha, keystore, API key).
- Parar e relatar em: erro de teste que não entende, texto que não sabe se é chave/id, qualquer coisa de conta/pagamento/dado pessoal.

### Papel de cada agente

| Agente | Modo | Edita? | Missão |
|---|---|---|---|
| `coordenador` | primary | Sim, pouco | Lê o plano, abre o marco, delega, confere diff/teste, propõe commit. Não traduz em massa ele mesmo |
| `auditor` | subagent | Não | Inventário de strings, mapa de arquivos, riscos. Só relatório |
| `tradutor` | subagent | Sim, só no marco | Traduz os arquivos do escopo, mantém chaves/ids, segue glossário |
| `revisor` | subagent | Não | Revisa o diff: inglês restante, texto cortado, chave traduzida por engano, crédito apagado |
| `testador` | subagent | Não (só roda) | Sobe servidor, roda testes do repo, relata resultado com comando e saída resumida |
| `apk-mobile` | subagent | Sim, só Marco 6 | Capacitor, pasta `www/`, Android, ícone/splash, APK debug. Não toca em tradução |

Modelo: não travar modelo nos arquivos (o Weslley troca no seletor conforme disponibilidade free). Se um modelo travar ou ficar indisponível, trocar e registrar no relatório do marco — não insistir no mesmo.

## 11. Prompts prontos por marco (colar no OpenCode)

**Marco 0 — coordenador:**
```text
Leia docs/PLANO-PTBR.md e AGENTS.md. Execute só o Marco 0: confirme a pasta-raiz,
rode os testes existentes do repositório sem alterar o jogo, registre o resultado-base
em docs/BASELINE.md e me entregue o relatório. Não traduza nada ainda. Não faça commit
nem push sem minha aprovação.
```

**Marco 1 — auditor:**
```text
Use o subagente auditor. Inventarie todos os textos visíveis ao jogador por arquivo,
separando interface, gameplay, história, placas geradas e textos proibidos de traduzir
(chaves de save, ids, códigos de cheat). Gere docs/INVENTARIO-TEXTOS.md e proponha
docs/GLOSSARIO-PTBR.md. Não edite código do jogo.
```

**Marco 2 — tradutor (interface):**
```text
Use o subagente tradutor apenas nos arquivos de interface listados no inventário do
Marco 2. Traduza para PT-BR seguindo o glossário, sem mudar chaves, ids ou lógica.
Depois peça ao revisor para caçar inglês restante nesses arquivos e ao testador para
rodar os testes. Entregue diff resumido, testes e lista do que ficou em inglês e por quê.
Não faça commit nem push.
```

**Marcos 3–5:** mesmo formato, trocando o escopo pelos arquivos do marco no inventário. Um marco por conversa/sessão; não juntar história com interface.

**Marco 6 — apk-mobile:**
```text
Use o subagente apk-mobile. Siga o Marco 6 do plano: prepare a pasta www só com
index.html, js/ e media/, sem analytics; configure o Capacitor com o appId aprovado;
gere o APK debug e me diga o caminho exato do arquivo e como instalar no celular.
Não altere tradução nem gameplay. Não crie keystore nem peça senha.
```

## 12. Checklist de aprovação de cada marco

- [ ] Diff conferido arquivo por arquivo (sem arquivo surpresa)
- [ ] Testes rodados e resultado comparado com a baseline
- [ ] Jogo aberto e jogado de verdade (PC; celular a partir do Marco 2)
- [ ] Screenshots do marco guardados em `docs/screenshots/marco-N/`
- [ ] Inglês restante listado e justificado
- [ ] Save antigo abre sem erro
- [ ] Weslley aprovou → commit local com mensagem do marco → nada de push

## 13. Próximo passo

Com o PC ligado e o Muse aberto nele, o Weslley aprova e eu executo o **Marco 0** na pasta do Desktop: clonar, copiar plano/agentes, conferir OpenCode/modelo, rodar o jogo original e registrar a baseline. A tradução só começa depois desse relatório aprovado.
