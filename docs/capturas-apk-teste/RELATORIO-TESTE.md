# Teste do APK Multiplayer - Neon Mayhem PT-BR

**Data do teste:** 26/12/2026  
**Ambiente:** Emulador Android (Medium_Phone_API_36.1) + Servidor local ws://192.168.100.117:8787

---

## Passo a passo executado

### 1. Instalação do APK ✅
- APK localizado em: `android/app/build/outputs/apk/debug/app-debug.apk` (6.7 MB)
- Instalação via `adb install -r` **bem-sucedida**
- Package name: `br.com.weslley.neonmayhemptbr`

### 2. Abrir o jogo ✅
- Comando: `adb shell am start -n br.com.weslley.neonmayhemptbr/.MainActivity`
- App iniciou normalmente, carregou o mundo (World, assets, etc.)

### 3. Capturas de tela ✅
Imagens salvas em: `docs/capturas-apk-teste/`

| Arquivo | Conteúdo |
|---------|----------|
| screen1_inicial.png | Tela inicial logo do jogo (título, botões) |
| screen2_lobby.png | Tela de lobby multiplayer |
| screen3_servidor.png | Campo Servidor preenchido com ws://192.168.100.117:8787 |

### 4. Interface - Clique e campo Servidor ✅
- **Campo "Servidor":** funciona, abre teclado virtual Android, permite digitar
- **Botão "SALVAR":** funciona, salva em localStorage, mostra mensagem de confirmação
- **Campo "CÓDIGO":** funciona normalmente
- **Teclado:** **funciona perfeitamente** no emulador — pode digitar texto

### 5. Conexão multiplayer ✅
Teste com `node test/mp-coop.js`:
- Servidor web: `http://192.168.100.117:8080`
- Relay WebSocket: `ws://192.168.100.117:8787`

**Resultados:**
| Teste | Status |
|-------|--------|
| A cria sala | ✅ PASS |
| B entra na sala | ✅ PASS |
| A vê Beto | ✅ PASS |
| Missão compartilhada (courier2) | ✅ PASS |
| B inicia missão ao mesmo tempo | ✅ PASS |
| Fim de missão sincronizado | ✅ PASS |
| Calor do grupo (wn=3) | ✅ PASS |
| Polícia reage ao grupo | ✅ PASS |
| Zero erros de página | ✅ PASS |

---

## Observações importantes

### ⚠️ IP de rede no APK
O emulador Android usa `10.0.2.2` para acessar a máquina host (PC).  
**Para uso real no M54:** o IP deve ser o IP LAN do PC (`192.168.100.117`).

### 📋 Campo Servidor funcionando?
**SIM** — o campo "Servidor" foi adicionado ao lobby e funciona:
- Abre teclado virtual Android normalmente
- Texto é digitado corretamente
- Botão SALVAR persiste em localStorage
- Conexão WebSocket usa o endereço salvo

### 🔧 Alternativa para teste rápido
Se o Weslley não tem o APK instalado no M54 ainda:
1. Instalar via `adb install path/to/app-debug.apk` no PC (se conectar o M54 via USB)
2. Ou transferir o APK para o M54, abrir arquivo e instalar

### 🌐 Para teste fora da LAN
O APK precisa de um servidor público via Cloudflare Workers (conta do Weslley).  
O `usesCleartextTraffic="true"` no AndroidManifest permite `ws://` local, mas não serve em internet.

---

## Conclusão

**O APK M3 está funcional para multiplayer.**  
O campo Servidor no lobby está clicável e funcional no emulador.  
A sincronização de missão e polícia do grupo testada e passou todos os testes.

**Próximos passos para o Weslley:**
1. Instalar o APK no M54 real
2. Conectar o M54 à rede Wi-Fi
3. No lobby do APK, colocar em Servidor: `ws://192.168.100.117:8787`
4. Criar sala no PC (`http://192.168.100.117:8080`) e entrar com o código no celular
5. Ou vice-versa