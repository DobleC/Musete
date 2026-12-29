# Guía de Compilación, Empaquetado y Pruebas (**Musete**)

Esta guía recoge los requisitos previos, el flujo de desarrollo local, las instrucciones de compilación por plataforma, la generación de iconos/activos de Google Play y las comprobaciones de calidad del monorepo.

---

## 1. Requisitos Previos

### Comunes (Web y Todas las Plataformas)
- **Node.js** `>= 20.0.0` (en CI se utiliza Node `22`).
- **pnpm** `9.15.4` (recomendado activarlo mediante Corepack incluido en Node.js: `corepack enable`).

### Adicionales para Compilación Nativa (Tauri v2)
- **Rust y Cargo** estables instalados vía [rustup](https://rustup.rs/).
- Dependencias nativas según el sistema operativo anfitrión:
  - **Windows *(verificado)*:** *Microsoft C++ Build Tools* (Visual Studio 2022 Build Tools con la carga de trabajo «Desarrollo para el escritorio con C++») y *WebView2 Runtime* (preinstalado en Windows 10/11).
  - **Android *(verificado)*:** **JDK 17** (por ejemplo *Microsoft OpenJDK 17*) y *Android SDK / NDK* (mediante *Android Studio* o *Android Command-Line Tools*: `platform-tools`, `platforms;android-36`, `build-tools;36.0.0` y `ndk;26.3.11579264`) en `JAVA_HOME`, `ANDROID_HOME` y `NDK_HOME`.
  - **macOS *(compilado en CI)*:** *Xcode Command Line Tools* (`xcode-select --install`).
  - **Linux *(compilado en CI, Debian/Ubuntu y derivados)*:**
    ```bash
    sudo apt update && sudo apt install -y \
      libwebkit2gtk-4.1-dev build-essential curl wget file \
      libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev patchelf
    ```
  - **iOS *(requiere macOS — sin verificar)*:** *Xcode* completo (App Store), *Xcode Command Line Tools* y *CocoaPods* (`brew install cocoapods`).

---

## 2. Instalación y Desarrollo Local

1. **Clonar el repositorio e instalar dependencias del monorepo:**
   ```bash
   git clone https://github.com/DobleC/Musete.git
   cd Musete
   corepack enable
   pnpm install
   ```

2. **Modo desarrollo Web / PWA (interfaz rápida o juego en Solitario):**
   ```bash
   pnpm --filter @musete/client-ui dev
   ```
   Abre `http://localhost:5173` en el navegador (expuesto también en la red local gracias a `host: true`).

3. **Modo desarrollo Nativo con Tauri v2 (habilita salas LAN/Hotspot, QR y mDNS en vivo):**
   ```bash
   pnpm exec tauri dev
   ```
   *(Utiliza `@tauri-apps/cli` `2.2.0` incluido en `devDependencies`, o bien `cargo tauri dev` si tienes instalado globalmente `tauri-cli`.)*

---

## 3. Compilación (Build) por Plataforma

> **Compilación remota bajo demanda (GitHub Actions):** El workflow [`.github/workflows/build-release.yml`](../.github/workflows/build-release.yml) solo se ejecuta manualmente desde la pestaña *Actions* (`workflow_dispatch`, nunca en *push*) y permite compilar a la carta **Windows**, **Ubuntu/Linux**, **macOS Universal** y **Android APK**, con opción de adjuntar los artefactos a un borrador (*Draft*) de GitHub Release.

### 3.1 Web / PWA Estática Offline

Genera la aplicación web optimizada lista para alojar en cualquier servidor estático (GitHub Pages, Cloudflare Pages, Netlify, Nginx) con soporte **PWA instalable y 100 % offline** (precacheando fuentes `.woff2` y los **41 naipes SVG reglamentarios** del Mus: 40 cartas sin 8s ni 9s + reverso):

```bash
pnpm run build:web
```

- **Salida generada:** `apps/client-ui/dist/`
- **Previsualizar el build de producción en red local (`:6498`):**
  ```bash
  pnpm --filter @musete/client-ui preview
  ```

> **Nota de arquitectura:** La versión Web pública ([`https://doblec.github.io/Musete/`](https://doblec.github.io/Musete/)) entra directamente en una sala contra **CPUs** offline (con restauración automática al recargar una partida en curso) o permite **unirse como invitado** a una sala LAN existente escaneando su QR. Para actuar como **Anfitrión (Host)** abriendo servidor local Wi-Fi/Hotspot y generando QR, utiliza una compilación nativa.

---

### 3.2 Escritorio — Windows (`.exe` autónomo, NSIS y MSI)

#### Opción A: Ejecutable autónomo rápido (`Musete_1.1.1_windows_x64.exe` portable)
Compila el frontend web y enlaza el binario nativo en modo `release` con la *feature* `custom-protocol` activada por defecto (incrustando dentro del propio `.exe` el HTML/JS/CSS, las fuentes locales y los SVGs de la baraja tanto para la ventana nativa como para el servidor LAN `axum` de invitados QR):

```bash
pnpm run build:desktop
```
- **Binario portable resultante:** `src-tauri/target/release/Musete_1.1.1_windows_x64.exe`

#### Opción B: Instaladores oficiales de Windows (`.exe` NSIS y `.msi` WiX)
Ejecuta el empaquetador completo de Tauri v2, que invoca automáticamente `beforeBuildCommand` y genera los instaladores declarados en `src-tauri/tauri.conf.json`:

```bash
pnpm exec tauri build
```
- **Instaladores generados (`v1.1.1`):**
  - `src-tauri/target/release/bundle/nsis/Musete_1.1.1_x64-setup.exe`
  - `src-tauri/target/release/bundle/msi/Musete_1.1.1_x64_en-US.msi`

---

### 3.3 Móvil — Android (`.apk` y `.aab` para Google Play)

El repositorio incluye ya generado y preconfigurado todo el proyecto Gradle en `src-tauri/gen/android/` junto con las *capabilities* móviles (`src-tauri/capabilities/mobile.json`):
- `AndroidManifest.xml` con todos los permisos requeridos para partidas locales sin Internet (`INTERNET`, `ACCESS_NETWORK_STATE`, `ACCESS_WIFI_STATE`, `CHANGE_WIFI_MULTICAST_STATE` para mDNS, `WAKE_LOCK` y `android:usesCleartextTraffic="true"` para WebSockets LAN) y sin `LEANBACK_LAUNCHER` para evitar requisitos de Android TV en Play Store.
- `BuildTask.kt` adaptado para copiar automáticamente `libmusete_lib.so` a `jniLibs/` en Windows sin exigir privilegios de administrador ni *Modo Desarrollador* para *symlinks*.
- `app/build.gradle.kts` configurado con `minSdk = 24`, `targetSdk = 36`, `compileSdk = 36`, `versionCode = 2` (`1.1.1`), alineación de páginas ELF de 16 KB, símbolos nativos de depuración incrustados en el `.aab` (`scripts/build-android.mjs` activa automáticamente `CARGO_PROFILE_RELEASE_DEBUG=1` y `CARGO_PROFILE_RELEASE_STRIP=none`, mientras Escritorio compila sin símbolos de depuración) y soporte automático de firma de producción mediante `src-tauri/gen/android/keystore.properties` (con respaldo a firma `debug` si aún no se ha generado el keystore local).

> **Importante:** No ejecutes `tauri android init` (sobrescribiría las personalizaciones de `AndroidManifest.xml`, `build.gradle.kts`, `MainActivity.kt` y `BuildTask.kt`).

1. **Añadir el *target* de compilación cruzada de Rust para Android (`arm64-v8a`, solo la primera vez):**
   ```bash
   rustup target add aarch64-linux-android
   ```
   *(El build actual empaqueta `arm64-v8a`; puedes añadir opcionalmente `armv7-linux-androideabi`, `i686-linux-android` y `x86_64-linux-android` si modificas `abiFilters`.)*

2. **Generar la clave de firma de subida para Google Play (`upload-keystore.jks`, solo la primera vez):**
   ```bash
   pnpm run android:keystore
   ```
   Crea `src-tauri/gen/android/upload-keystore.jks` y `src-tauri/gen/android/keystore.properties` (ambos excluidos de Git en `.gitignore`). Haz una copia de seguridad segura de ambos archivos fuera del ordenador.

3. **Compilar el paquete oficial `.aab` (Android App Bundle) firmado para Google Play Console:**
   ```bash
   pnpm run build:android-aab
   ```
   - **Salida AAB:** `src-tauri/gen/android/app/build/outputs/bundle/arm64Release/Musete_1.1.1_android_arm64.aab`
   - *(Si solo has cambiado iconos o recursos Android sin tocar código Rust/Web, añade `-- --skip-rust` para reempaquetar rápido.)*

4. **Compilar el `.apk` firmado para instalar directamente en teléfonos (`arm64-v8a`):**
   ```bash
   pnpm run build:android
   ```
   - **Salida APK:** `src-tauri/gen/android/app/build/outputs/apk/arm64/release/Musete_1.1.1_android_arm64.apk`

5. **Ejecutar en dispositivo físico o emulador en modo desarrollo:**
   ```bash
   pnpm exec tauri android dev
   ```

---

### 3.4 macOS, Linux *(Compilados en CI)* e iOS *(Sin Verificar)*

> **Aviso:** **macOS** (`.dmg` Universal) y **Linux** (`.AppImage`) compilan correctamente en GitHub Actions (`macos-latest` y `ubuntu-latest`), aunque están pendientes de prueba en hardware local. **iOS** sigue sin inicializarse ni compilarse al requerir macOS y cuenta de Apple Developer.

#### macOS (`.app`, `.dmg` y Universal Binary)
Desde un equipo con **macOS** y *Xcode Command Line Tools*:
```bash
# Arquitectura nativa del Mac actual (Apple Silicon o Intel):
pnpm exec tauri build

# O Binario Universal portátil (.dmg compatible con Apple Silicon + Intel):
rustup target add aarch64-apple-darwin x86_64-apple-darwin
pnpm exec tauri build --target universal-apple-darwin --bundles dmg
```
- **Artefactos generados (`v1.1.1`):** `src-tauri/target/universal-apple-darwin/release/bundle/dmg/Musete_1.1.1_universal.dmg` (y `.app` si no se limita a `--bundles dmg`).

#### Linux (`.AppImage`, `.deb` y `.rpm`)
Desde Linux (o **WSL 2** en Windows) con WebKitGTK 4.1 instalado:
```bash
# Formato portátil (.AppImage; en Ubuntu 24.04+ usar NO_STRIP=true):
NO_STRIP=true pnpm exec tauri build --bundles appimage

# O todos los paquetes (.deb, .rpm y .AppImage):
NO_STRIP=true pnpm exec tauri build
```
- **Paquetes generados (`v1.1.1`):** `Musete_1.1.1_amd64.AppImage`, `musete_1.1.1_amd64.deb` y `musete-1.1.1-1.x86_64.rpm` en `src-tauri/target/release/bundle/`. *(O `pnpm run build:desktop` para obtener únicamente el binario `src-tauri/target/release/musete`.)*

#### iOS (`.ipa` y Xcode)
En el repositorio solo están preparados los permisos de red local (`src-tauri/Info.ios.plist`) y los 18 iconos en `src-tauri/icons/ios/`; el proyecto Xcode (`src-tauri/gen/apple/`) nunca se ha inicializado. Requiere **macOS**, **Xcode** y **CocoaPods**:
```bash
rustup target add aarch64-apple-ios x86_64-apple-ios aarch64-apple-ios-sim
pnpm exec tauri ios init
pnpm exec tauri ios dev
pnpm exec tauri ios build
```
> **Permisos de Red Local en iOS 14+:** Asegúrate de copiar las claves `NSLocalNetworkUsageDescription`, `NSBonjourServices` (`_musete._tcp`) y `NSAllowsLocalNetworking` desde `src-tauri/Info.ios.plist` al `Info.plist` generado en `src-tauri/gen/apple/` antes de firmar y desplegar.

---

### 3.5 Compilación con Herramientas Debug (*Opt-In*)

Las herramientas debug de partida (botón rojo `DBG` en la esquina inferior izquierda con edición de cartas, forzado de acciones por asiento, asignación de puntos y ajuste de juegos/vacas) **solo se incluyen** si compilas expresamente con `VITE_MUSETE_DEBUG=true` mediante los scripts dedicados. En todos los builds normales (`build:web`, `build:desktop`, `build:android`, `build:android-aab`), en GitHub Pages y en GitHub Actions, Vite/Rollup elimina físicamente el código debug del bundle final (*tree-shaking*).

```bash
# Servidor local Vite con herramientas debug:
pnpm run dev:debug

# Bundle Web con herramientas debug (apps/client-ui/dist/):
pnpm run build:web:debug

# Ejecutable portable de Escritorio con herramientas debug — Windows, Linux y macOS
# (perfil Cargo debug + símbolos completos + sourcemaps):
pnpm run build:desktop:debug
# -> Windows: src-tauri/target/debug/Musete_1.1.1_windows_x64_DEBUG.exe
# -> Linux:   src-tauri/target/debug/Musete_1.1.1_linux_x64_DEBUG
# -> macOS:   src-tauri/target/debug/Musete_1.1.1_macos_arm64_DEBUG (o x64)

# Paquetes/instaladores de Escritorio en perfil debug (.AppImage/.dmg/NSIS en target/debug/bundle/):
node scripts/build-debug.mjs --desktop-bundle

# APK de Android con herramientas debug (variante Gradle arm64Debug + símbolos nativos sin strip, nunca .aab):
pnpm run build:android:debug
# -> src-tauri/gen/android/app/build/outputs/apk/arm64/debug/Musete_1.1.1_android_arm64_DEBUG.apk

# iOS con herramientas debug (requiere macOS + Xcode; compila perfil debug de Cargo y Xcode Debug):
pnpm run build:ios:debug
```

> **Salvaguarda de Play Store:** `scripts/build-android.mjs` bloquea y aborta cualquier intento de generar un paquete `.aab` si `VITE_MUSETE_DEBUG=true` está activo.

---

## 4. Iconos Multiplataforma, Activos de Play Store y GitHub Pages

Todos los iconos (Android, iOS, Escritorio y Web/PWA), el *Feature Graphic* (`1024×500`) y las capturas de pantalla para Google Play se generan de forma 100 % programática con **Playwright** (**prohibido sobrescribirlos con `tauri icon`**):

- **`scripts/play-store-branding-templates.mjs`** — Plantillas del icono (móvil a sangre y escritorio/web con borde amarillo de tapete), *Feature Graphic*, empaquetador `.ico` y textos de ficha (`PLAY_STORE_FICHA_ES.md`).
- **`scripts/play-store-icon-exporter.mjs`** — Exporta:
  - **Móvil y PWA maskable (sin borde):** `.artifacts/play-store/icon-512x512.png`, `apps/client-ui/public/icon-maskable-512.png`, `src-tauri/gen/android/app/src/main/res/mipmap-{mdpi..xxxhdpi}/ic_launcher*.png` y los 18 tamaños `src-tauri/icons/ios/AppIcon-*.png`.
  - **Escritorio y Web (con borde amarillo):** `src-tauri/icons/{icon.png,icon.ico,128x128*,32x32.png,Square*Logo.png,StoreLogo.png}` y `apps/client-ui/public/{icon-512.png,icon-192.png,favicon.ico}`.
- **`scripts/play-store-match-scenarios.mjs`** y **`scripts/generate-play-store-assets.mjs`** — Escenarios deterministas y orquestador principal.

```bash
# 1. Compilar primero el frontend web:
pnpm run build:web

# 2. Generar TODO (iconos + Feature Graphic + 7 capturas móvil 1080x1920 + 7 tablet 2560x1600 + 7 escritorio 1920x1080):
pnpm run playstore:assets

# 3. Regenerar SOLO iconos multiplataforma y Feature Graphic:
node scripts/generate-play-store-assets.mjs --only-brand

# 4. Regenerar SOLO las capturas de mesa activa (04 a 07 en móvil, tablet y escritorio 16:9):
node scripts/generate-play-store-assets.mjs --only-table
```

- **Despliegue automático en GitHub Pages (`.github/workflows/deploy-pages.yml`):** Compila y publica la **App Web (PWA)** en `https://doblec.github.io/Musete/` y la **Política de Privacidad** (`docs/privacy/index.html`) en `https://doblec.github.io/Musete/privacy/`.

---

## 5. Verificación, Gobernanza y Pruebas

```bash
# 1. Gobernanza arquitectónica: límite duro <= 280 líneas efectivas por archivo,
#    ESLint estricto (cero any), validación de empaquetado Desktop/Mobile/PWA
#    y auditor estático Anti-IA / terminología castiza:
pnpm run check:governance

# 2. Comprobación estricta de tipos TypeScript en todos los paquetes:
pnpm run typecheck

# 3. Suite de tests unitarios, de integración y estadísticos (Vitest):
pnpm test

# 4. Tests unitarios y de integración nativa en Rust (servidor HTTP/WS Axum + mDNS):
cargo test --manifest-path src-tauri/Cargo.toml

# 5. Auditoría visual y geométrica E2E con Playwright en 5 viewports
#    (360x780, 390x844, 412x915, 844x390, 1280x800 + rotación de las 4 sillas):
pnpm run test:visual
```
