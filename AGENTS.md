# AGENTS.md — Neon Mayhem PT-BR

Projeto: tradução PT-BR do Neon Mayhem (repo original: pranshuparmar/neon-mayhem, Apache-2.0) e, depois, APK Android via Capacitor. Plano completo em `docs/PLANO-PTBR.md`. Siga o plano; se algo aqui conflitar com um pedido novo do Weslley, pare e pergunte.

## Regras inegociáveis

- Um marco por vez, na ordem do plano. Não pule marco nem junte escopos.
- Um único agente editando por vez. Auditor e revisor são somente leitura.
- Diff pequeno e revisável. Nada de reescrever módulo inteiro para traduzir texto.
- Nunca traduza: chaves de localStorage, ids internos, nomes de variáveis/funções, palavras-código de cheat, nomes de eventos internos.
- Mantenha `LICENSE`, `THREE.LICENSE`, créditos do autor original e o aviso de homenagem de fã sem afiliação com Rockstar/Take-Two.
- Analytics (GoatCounter) fica desligado/removido na nossa versão. O jogo não faz chamada de rede.
- Teste antes de qualquer commit. Commit só local, com caminhos explícitos, após aprovação do Weslley.
- **Push proibido** sem aprovação explícita do Weslley nesta conversa.
- Nunca peça, cole, registre ou commite segredo: senha, keystore, API key, token, `.env`.
- Pare e relate se: teste falhar sem causa clara, não souber se um texto é chave/id, ou a tarefa tocar conta, pagamento ou dado pessoal.

## Tradução

- Português brasileiro natural, frase curta de jogo. Siga `docs/GLOSSARIO-PTBR.md`.
- Nomes próprios ficam (Costa Rosa, Lola, Señora, Rico Salazar). Dinheiro continua `$`.
- Português é mais longo que inglês: se o texto estourar HUD/botão, encurte a frase antes de mexer no layout; qualquer mudança de layout vai no relatório do marco.
- Interface e mensagens repetidas vão para `js/i18n-ptbr.js` quando o marco mandar; diálogo longo pode ser traduzido no próprio módulo mantendo as chaves.

## Verificação

- Antes de traduzir qualquer marco, conheça o resultado-base dos testes (`docs/BASELINE.md`).
- Depois de editar: rode os testes do repo, abra o jogo, confira save antigo e tire screenshots PC/celular do marco.
- Relato final de cada marco: o que mudou (arquivos), testes rodados e resultado, inglês restante e por quê, riscos. Sem declarar “pronto” sem ter rodado.

## APK (Marco 6)

- Só no Marco 6. Pasta web do APK contém apenas `index.html`, `js/` e `media/` (sem `test/`, `docs/`, `.git`, plano ou analytics).
- appId só muda com decisão do Weslley antes de qualquer publicação.
- Keystore e senha são só do Weslley, fora do repositório e fora de prompt.
- **Ambiente já existe neste PC — leia `docs/AMBIENTE-PC.md` antes de alegar falta de JDK/SDK.** JAVA_HOME = `C:\Program Files\Android\Android Studio\jbr`; ANDROID_SDK_ROOT = `C:\Users\Pc\AppData\Local\Android\Sdk`. Não instale JDK nem pause pedindo instalação: configure as variáveis só para a sessão de build, confira `java -version` e rode o `gradlew assembleDebug`.
