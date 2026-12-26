# Multiplayer — M3 "APK multiplayer" (relato)

Continuando `docs/MULTIPLAYER-M2.md` (commit `9debda4`). Objetivo do marco:
APK debug novo testado no M54 em rede móvel e Wi-Fi.

## O que foi feito

- **Campo de servidor no lobby** (`index.html` + `js/multiplayer.js`): no APK
  não há como editar a URL, então o lobby ganhou a linha Servidor
  (`ws://IP-do-PC:8787`) com SALVAR — grava em `nm_mp_server`, que o
  `serverBase()` já priorizava. Vazio = volta ao padrão (PC local/mesmo host).
- **Cleartext só para LAN de dev**: `android:usesCleartextTraffic="true"` no
  AndroidManifest — sem isso o Android bloqueia `ws://` puro na rede local.
  Com o servidor publicado em `wss://` isso é irrelevante; aqui é o que deixa
  o M54 falar com o relay no PC pelo Wi-Fi.
- **Sync + build**: `www/` atualizado a partir da raiz (só `index.html` +
  `js/`; `media/` já estava), `npx cap sync android`, e
  `gradlew assembleDebug` com o JDK do Android Studio
  (`JAVA_HOME=C:\Program Files\Android\Android Studio\jbr`, conferido
  `java -version` 21.0.7) — **BUILD SUCCESSFUL**, APK de 6,7 MB em
  `android/app/build/outputs/apk/debug/app-debug.apk`.
- Conteúdo conferido dentro do APK: `assets/public/js/multiplayer.js`
  presente; nenhum `test/`, `docs/` ou `server/` dentro dos assets — a pasta
  web do APK segue só com `index.html`, `js/` e `media/`, como manda o
  AGENTS.md. `appId` não foi tocado. `www/` e `android/` continuam fora do
  git, como já estavam (só o manifest entra neste commit).

## Verificação

- `node test/mp-ghost.js` — **PASSOU (7/7)** com o campo novo no lobby.
- `node test/smoke.js` — **PASSOU**.
- Build do APK acima; listagem do APK conferida.

## Pendente — teste no M54 (precisa do Weslley)

`adb devices` não listou aparelho nenhum conectado a este PC, então a prova
no M54 não foi feita aqui — não declaro "testado no aparelho" sem ter rodado.
Para fechar o marco:

1. Rodar `node server/local.js 8787` neste PC.
2. Instalar o APK debug no M54 e, no lobby, pôr em Servidor o IP do PC
   (`ws://192.168.x.x:8787`) e SALVAR.
3. Criar a sala no PC (navegador) e entrar com o código no M54 — e o inverso.
4. Repetir com o PC no Wi-Fi e, se der, com o M54 em rede móvel apontando
   para o PC via... rede móvel não alcança a LAN: o teste em rede móvel de
   verdade exige o servidor publicado (conta Cloudflare do Weslley) ou um
   túnel — decisão dele, como no M0.
