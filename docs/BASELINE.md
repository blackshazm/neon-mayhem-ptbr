# Baseline — Marco 0 (Neon Mayhem PT-BR)

Resultado-base do repositório original, antes de qualquer tradução. Nenhum código do jogo foi alterado neste marco.

## Identificação

- Data: 2026-12-24
- Repositório clonado: https://github.com/pranshuparmar/neon-mayhem.git (clonado para a raiz de `D:\Desktop\neon-mayhem-ptbr`, sem subpasta `neon-mayhem/`, preservando `.git` e histórico)
- Commit clonado: `023be9a451b2a562dfd2c8df24aa49603883f581` (`023be9a` — Merge pull request #34 from pranshuparmar/claude/dazzling-cerf-q4avqb, 2026-12-22)
- Arquivos do pacote copiados (de `D:\Desktop\neon-mayhem-ptbr-pacote`):
  - `AGENTS.md` → raiz do projeto
  - `PLANO-PTBR.md` → `docs/PLANO-PTBR.md` (os `docs/CONTROLS.md` e `docs/FEATURES.md` já existentes foram mantidos)
  - `.opencode/agents/*.md` → `.opencode/agents/` (`coordenador.md`, `auditor.md`, `tradutor.md`, `revisor.md`, `testador.md`, `apk-mobile.md`)
- Ambiente: Node `v24.8.0`, npm `11.6.0` (o CI do projeto, `.github/workflows/smoke.yml`, usa Node 24)

## OpenCode e agentes

Comandos rodados na raiz do projeto:

```text
opencode --version        -> opencode v2.5.1
opencode agent list       -> FALHOU: Unexpected positional argument: "list" (esse subcomando não existe nesta versão)
opencode debug agents     -> lista os agentes reconhecidos (46 no total)
```

Os 6 agentes do projeto são reconhecidos nesta versão, com o formato atual dos arquivos (frontmatter `description`/`mode`/`permissions`), sem precisar reescrever nada:

| Agente | Modo | Reconhecido |
|---|---|---|
| `coordenador` | primary | sim |
| `auditor` | subagent | sim |
| `tradutor` | subagent | sim |
| `revisor` | subagent | sim |
| `testador` | subagent | sim |
| `apk-mobile` | subagent | sim |

## Preparação dos testes (jeito que o projeto espera)

Conforme `.github/workflows/smoke.yml` (no Windows, `npx playwright install chromium` sem `--with-deps`, que é só do Linux do CI):

```text
npm install --no-save playwright     -> EXIT=0 ("added 2 packages")
npx playwright install chromium      -> EXIT=0 (Chrome for Testing 161.0.8219.4, chromium v1260)
```

## Testes rodados

| Teste | Comando exato | Resultado |
|---|---|---|
| Smoke | `node test/smoke.js` | **PASSOU** — `SMOKE: all checks passed`, EXIT=0 |
| Analytics | `node test/analytics.js` | **PASSOU** — `ANALYTICS: all checks passed`, EXIT=0 |
| Regressions | `node test/regressions.js` | **PASSOU** — `REGRESSIONS: all checks passed`, EXIT=0 |
| Story | `node test/story.js` | **NÃO CONCLUÍDO / INTERROMPIDO** — ver abaixo |

### Detalhes por teste

- `node test/smoke.js` — todos os checks PASS (boot, console limpo, zero requisições externas em localhost, geometria estável, memória dentro do orçamento). Um check de memória do processo saiu como PASS com a nota `(skipped: no /proc)` no Windows.
- `node test/analytics.js` — todos os checks PASS (`ANALYTICS: all checks passed`).
- `node test/regressions.js` — todos os checks PASS (`REGRESSIONS: all checks passed`).
- `node test/story.js` — **não passou como suíte completa e não deve ser tratado como aprovado**. A primeira tentativa foi interrompida (reinicialização do servidor/abort da sessão). Na segunda tentativa, os checks de progressão da história exibidos até o fim passaram (new game, atos I–III, reload, AFTER HOURS, HIGH TIDE, epilogue), mas o runner terminou com erro:

  ```text
  STORY: runner crashed — page.goto: Timeout 30000ms exceeded.
    - navigating to "http://127.0.0.1:53885/index.html", waiting until "load"
  EXIT=1
  ```

  O teste também foi interrompido por tempo demais de execução. Resultado registrado: **inconclusivo/interrompido por timeout**, pendente de reexecução futura se for necessário fechar essa suíte.

## Resumo da baseline

- Base original roda headless: smoke, analytics e regressions verdes no commit `023be9a451b2a562dfd2c8df24aa49603883f581`.
- `story.js`: inconclusivo (timeout do runner após os checks de história passarem; suíte completa não concluída).
- Nenhuma tradução feita, nenhum arquivo do jogo alterado, nenhum commit e nenhum push neste marco.
