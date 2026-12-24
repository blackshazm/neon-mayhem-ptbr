# Inventário de textos — Marco 1 (Neon Mayhem PT-BR)

Base: commit `023be9a451b2a562dfd2c8df24aa49603883f581` (antes do stub do analytics deste marco, que só trocou `js/analytics.js`).
Nada foi traduzido ainda; isto é o mapa para os Marcos 2–5.

## Método (reproduzível)

Contagem automática sobre a base original:

- **JS:** todos os literais de string (`'...'`, `"..."`, templates `` `...${}...` ``) de `js/*.js` (48 arquivos; `js/lib/three.min.js` vendorizado ficou de fora), lidos por scanner que ignora comentários. Total: **9.758 literais**.
- **HTML:** nós de texto de `index.html` fora de `<style>`/`<script>`, mais atributos `title`/`alt`/`placeholder`/`aria-label` e `content` de metas de descrição. Total: **130 textos**.
- **“Texto visível estimado”** = literal com cara de texto ao jogador: frase multilavra, rótulo em caixa-alta, ou template com frase. Ficam de fora CSS, especificação de fonte, SVG/markup puro, URLs/caminhos, títulos internos de `GAME.track` (painel do GoatCounter, ex.: `"Story started: ..."`) e tokens únicos minúsculos (ids).
- **Categoria** é a predominante do arquivo (o arquivo manda), não uma classificação palavra a palavra. Um literal conta 1 vez por ocorrência (repetições contam de novo); fragmento de concatenação conta como 1 literal; rótulo de uma palavra só em Titlecase pode escapar — os números são a baseline de planejamento, não precisão semântica absoluta. Cada marco deve recontar o seu escopo.

## Totais

| | Literais/textos | Texto visível estimado |
|---|---:|---:|
| JS (`js/*.js`, sem `lib/three.min.js`) | 9.758 | 2.596 |
| `index.html` | 130 | 130 |
| **Total** | **9.888** | **2.726** |

Do restante (7.162 literais não visíveis): ids/chaves/código/CSS/SVG misturados no código, nomes de eventos, seletores, caminhos e vazios — ver “Não se traduz” abaixo.

## Por categoria (arquivo predominante)

| Categoria | Arquivos | Texto visível |
|---|---:|---:|
| Interface/HUD/menus | 9 | 406 |
| Missões/lojas/polícia (gameplay) | 19 | 1.156 |
| História/diálogos | 8 | 718 |
| Placas/anúncios | 3 | 101 |
| Créditos/ajuda | 3 | 337 |
| Suporte/outros (quase nenhum texto) | 6 | 8 |
| Analytics (não visível; desligado neste marco) | 1 | 0 |
| **Total** | **49** | **2.726** |

Leitura: o grosso é gameplay (missões/lojas) + história/diálogos. Interface é a menor parte — por isso o Marco 2 entrega uma primeira versão jogável em PT rápido; história e placas vêm depois.

## Por arquivo

| Arquivo | Categoria | Texto visível | Outros literais | Total de literais |
|---|---|---:|---:|---:|
| `index.html` | Interface/HUD/menus | 130 | 0 | 130 |
| `hud.js` | Interface/HUD/menus | 144 | 815 | 959 |
| `controls.js` | Interface/HUD/menus | 43 | 140 | 183 |
| `touch.js` | Interface/HUD/menus | 22 | 151 | 173 |
| `main.js` | Interface/HUD/menus | 20 | 108 | 128 |
| `export.js` | Interface/HUD/menus | 25 | 71 | 96 |
| `share.js` | Interface/HUD/menus | 10 | 97 | 107 |
| `photo.js` | Interface/HUD/menus | 12 | 130 | 142 |
| `haptics.js` | Interface/HUD/menus | 0 | 2 | 2 |
| `missions.js` | Missões/lojas/polícia | 490 | 1.077 | 1.567 |
| `shops.js` | Missões/lojas/polícia | 206 | 432 | 638 |
| `heist.js` | Missões/lojas/polícia | 102 | 125 | 227 |
| `derby.js` | Missões/lojas/polícia | 62 | 169 | 231 |
| `interiors.js` | Missões/lojas/polícia | 52 | 111 | 163 |
| `player.js` | Missões/lojas/polícia | 43 | 131 | 174 |
| `streetlife.js` | Missões/lojas/polícia | 35 | 84 | 119 |
| `combat.js` | Missões/lojas/polícia | 31 | 113 | 144 |
| `arsenal.js` | Missões/lojas/polícia | 9 | 108 | 117 |
| `vehicles.js` | Missões/lojas/polícia | 25 | 209 | 234 |
| `business.js` | Missões/lojas/polícia | 21 | 15 | 36 |
| `aircraft.js` | Missões/lojas/polícia | 20 | 41 | 61 |
| `rc.js` | Missões/lojas/polícia | 15 | 43 | 58 |
| `tapes.js` | Missões/lojas/polícia | 10 | 21 | 31 |
| `chaos.js` | Missões/lojas/polícia | 10 | 1 | 11 |
| `robbery.js` | Missões/lojas/polícia | 8 | 15 | 23 |
| `gangs.js` | Missões/lojas/polícia | 7 | 38 | 45 |
| `police.js` | Missões/lojas/polícia | 5 | 67 | 72 |
| `army.js` | Missões/lojas/polícia | 5 | 12 | 17 |
| `lola.js` | História/diálogos | 209 | 260 | 469 |
| `strangers.js` | História/diálogos | 213 | 292 | 505 |
| `story.js` | História/diálogos | 86 | 158 | 244 |
| `prologue.js` | História/diálogos | 66 | 128 | 194 |
| `cast.js` | História/diálogos | 64 | 672 | 736 |
| `dj.js` | História/diálogos | 53 | 31 | 84 |
| `herald.js` | História/diálogos | 25 | 40 | 65 |
| `scenes.js` | História/diálogos | 2 | 50 | 52 |
| `city.js` | Placas/anúncios | 78 | 215 | 293 |
| `isla.js` | Placas/anúncios | 15 | 82 | 97 |
| `landmarks.js` | Placas/anúncios | 8 | 21 | 29 |
| `cheats.js` | Créditos/ajuda | 213 | 279 | 492 |
| `guide.js` | Créditos/ajuda | 91 | 114 | 205 |
| `credits.js` | Créditos/ajuda | 33 | 147 | 180 |
| `audio.js` | Suporte/outros | 5 | 132 | 137 |
| `peds.js` | Suporte/outros | 2 | 108 | 110 |
| `utils.js` | Suporte/outros | 1 | 28 | 29 |
| `ambience.js` | Suporte/outros | 0 | 38 | 38 |
| `weather.js` | Suporte/outros | 0 | 15 | 15 |
| `sealife.js` | Suporte/outros | 0 | 8 | 8 |

Notas por arquivo:

- `missions.js` (490) é o maior bloco de texto do jogo: nomes/descrições de jobs, mensagens, resultados. `police.js` só tem 5 literais visíveis diretos — as mensagens de procurado/perseguição aparecem montadas por fragmentos em `missions.js`/`hud.js`/`player.js`.
- `scenes.js` (2) é o motor de cena; as falas vivem em `story.js`, `prologue.js`, `lola.js`, `strangers.js`, `heist.js`.
- `cast.js` tem 736 literais, mas a maioria é dado de desenho SVG (caras/rostos) — não é texto; código/CSS/SVG infla “outros literais” em vários arquivos (ex.: `hud.js` 815, `cast.js` 672).
- `cheats.js`: 213 textos visíveis são quase todos **descrições** (`name`/`what` de cada cheat) — as palavras-código ficam (ver abaixo).
- `city.js`/`isla.js`/`landmarks.js`: letreiros gerados em canvas/textura (nomes de distrito, pontos de referência) + avisos de ponte/área restrita. Placas com nome próprio de lugar tendem a ficar; texto genérico de placa traduz no Marco 5.

## NÃO se traduz

| Tipo | Exemplos na base | Por quê |
|---|---|---|
| Chaves de save (localStorage) | `neonMayhemSave`, `nm_chaos` (`GAME.SAVE_KEYS`, `player.js:130`; `KEY` em `chaos.js:15`) | Save antigo tem que continuar abrindo |
| Campos/estrutura do save | chaves do JSON salvo/exportado (objeto em `player.js`/`export.js`) | Compatibilidade de save |
| Palavras-código de cheat (38 + alias `MAYHEMTRAFFIC` no catálogo de `cheats.js`) | `PANZER`, `ASPIRINE`, `PRECIOUSPROTECTION`, `LEAVEMEALONE`, `YOUWONTTAKEMEALIVE`, `GETTHEREFAST`… | Entrada digitada (normalizada por maiúsculas/só-letras) e combinações de botão dependem do código exato; só `name`/`what` (descrição) e as frases de confirmação (`CODES`) traduzem. Atenção: a busca pelo nome em inglês usa o `name` — ao traduzir, a busca pelo código continua, a do nome muda |
| Formato do arquivo de save exportado | envelope `{ game: 'neon-mayhem', v: 2, storage: {…} }` (`player.js`) e campos internos do JSON (`cash`, `prefs.outfit{…}`, `bests` por id de missão, `loadout` por id de arma…) | Traduzir qualquer nome de campo/valor-enum (ex.: penteados, estados `offered/on/skipped/done`) corrompe save antigo em silêncio |
| Ids internos | ids de missão/job (`courier2`, `race0`…), de loja/personagem/veículo, estados (`alive`, `dead`…), estações pelas chaves internas | Lógica e save dependem deles; o **nome exibido** é outro campo e esse traduz |
| Nomes de eventos de analytics | ~102 ocorrências de `GAME.track(...)`, ex.: `job-started-...`, `story-passed-...`, `save-imported` | Eram nomes de evento do contador; com o analytics desligado viraram no-op — mesmo assim não viram texto de tela |
| Nomes próprios | **Neon Mayhem**, **Costa Rosa**, **Isla Verde**, **Lola**/**Lola Reyes**, **Señora** (Celeste Navarro), **Rico Salazar**, Teo Marín, Danny Byrne, bairros e lojas nomeadas (ex.: THREADS, Neon Tide, Memorial Stadium, Villa Salazar), estações como nomes próprios (WAVE 84, RIVIERA FM) | Identidade da ficção; decisão fechada no plano |
| Nomes de variáveis/funções, CSS, SVG, URLs/caminhos | todo o resto do código | Não é texto ao jogador |

Dinheiro continua com `$` (é a moeda da ficção).

## Onde o texto nasce (para os marcos seguintes)

- **Interface/HUD/menus (Marco 2):** `index.html` (telas/título/metadados), `hud.js` (HUD, pausa, mapa, mensagens), `controls.js` (lista de controles), `touch.js` (botões/dicas touch), `main.js` (erros de tela/WebGL), `export.js`/`share.js`/`photo.js` (telas de save, cartão de resultado, fotos).
- **Missões/lojas/polícia (Marco 3):** definições e mensagens em `missions.js`, `shops.js` (lojas, cassino, safehouse, preços), `business.js`, `heist.js`, `derby.js`, `rc.js`, `player.js` (telas de preso/morto, mensagens de save), `combat.js`/`arsenal.js` (nomes de armas), `vehicles.js` (nomes de veículo — nome próprio de modelo fica, tipo traduz).
- **História/diálogos (Marco 4):** falas em `prologue.js`, `lola.js` (pager/dicas), `strangers.js` (favores com diálogo), `story.js`, `dj.js` (vinhetas/anúncios de rádio), `scenes.js` (motor), `cast.js` (quem é quem), `herald.js` (jornal da cidade).
- **Placas/anúncios (Marco 5):** `city.js`, `isla.js`, `landmarks.js` (letreiros em canvas) e textos de ambiente em `interiors.js`.
- **Créditos/ajuda:** `credits.js` (mantém autor original; acrescenta linha da tradução só no Marco 2), `guide.js` (tutorial da Lola), descrições de `cheats.js`.

## Riscos/start pontos de atenção

1. **Concatenação:** mensagens montadas de fragmentos (ex.: `business.js` monta frase com valores de `$` no meio; `streetlife.js`/`missions.js` juntam falas com nomes no meio). Ao traduzir, reconstruir a frase inteira em português em vez de traduzir fragmento a fragmento.
2. **Testes que caçam texto em inglês:** `test/regressions.js` e `test/story.js` conferem frases/rótulos literais (pager da Lola, telas). Cada marco de tradução deve esperar ajuste de teste com justificativa — baseline em `docs/BASELINE.md`.
3. **Texto longo em PT estoura HUD/botão:** conferir captura PC/celular por marco (Marco 2+); antes encurtar a frase, não mexer no layout sem registrar.
4. **`cast.js` e afins:** literais de SVG/CSS parecidos com texto — não traduzir, não “limpar”. Suporte puro (quase nenhum texto): `utils.js`, `haptics.js`, `weather.js` (modos `auto/clear/rain/fog` são internos), `ambience.js`, `sealife.js`; `audio.js` só tem os nomes próprios das estações.
5. **Placas amarradas a slots:** `SIGN_TEXTS` (`city.js`) é casado por índice com `SIGN_SLOT` das lojas (`shops.js`) — reordenar ou trocar textos sem conferir os slots troca a placa da loja errada. Texto longo em placa é comprimido pelo `maxWidth` do canvas (distorce em vez de estourar).
6. **Títulos de missão citados em outros arquivos:** um título exibível pode estar hardcoded em falas de outro módulo (ex.: `BEACH RUN` em `guide.js`/`lola.js`). Traduzir só a definição dessincroniza as citações — decidir título a título no Marco 4 e trocar em todos os pontos.
7. **Moeda formatada:** vários textos usam `toLocaleString()` sem locale (separador de milhar dos EUA); em PT-BR o correto é ponto de milhar — conferir ao traduzir (`business.js`, `export.js`, `missions.js`).

## Analytics desligado (neste marco)

- `js/analytics.js` foi substituído por um stub no-op (`GAME.track = function () {}`): não carrega `gc.zgo.at`/GoatCounter, não envia nada, funciona offline.
- As ~100 chamadas `GAME.track(...)` no jogo **ficaram** de propósito: vários pontos chamam sem guarda e remover a função quebraria o jogo; como no-op elas não têm efeito nenhum.
- Consequência: `test/analytics.js` ficou obsoleto (espera contagem que não existe mais) e o passo dele no CI (`.github/workflows/smoke.yml`) vai falhar até ser removido/ajustado — pendência registrada, fora do escopo dos testes deste marco. Por isso `test/analytics.js` não foi rodado agora.
