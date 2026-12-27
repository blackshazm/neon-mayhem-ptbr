# Ambiente do PC — conferido pelo B1sp0 em 2026-12-25

Caminhos conferidos no disco, não falta instalar nada:

- Android Studio: C:\Program Files\Android\Android Studio
- JDK embutido (JAVA_HOME): C:\Program Files\Android\Android Studio\jbr
- Android SDK (ANDROID_SDK_ROOT): C:\Users\Pc\AppData\Local\Android\Sdk
  - Contém build-tools, platform-tools, platforms, emulator, licenses, sources, system-images.
- Java antigo no sistema: C:\Program Files\Java\jre1.8.0_461 (não usar para o build).

Para o Marco 6: configurar JAVA_HOME e ANDROID_SDK_ROOT acima só para a sessão de build, conferir java -version, aceitar licenças se o Gradle pedir e gerar o APK debug. Sem push.
