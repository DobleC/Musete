# Sistema de Diseño Artesanal y Especificación Mobile-First (**Musete**)

> **Identidad Visual:** *Tapete Artesanal y Naipes Españoles* — inspirado en las mesas de paño de lana merina tupida, bastidores de nogal español, papel verjurado de baraja clásica (`207×318`), latón envejecido/albero y piedras reales de tanteo.
> **Estado de Gobernanza:** **TOKENS CONGELADOS (`dark_first`)** conforme a [`docs/ai-references/anti-ai-design-rules.md`](../ai-references/anti-ai-design-rules.md) y `foundation-tokens.md`.

---

## 1. Paleta Material y Verificación Matemática WCAG 2.1 AA / AAA

Abandonamos por completo los colores genéricos de IA (`emerald-950` `#022c22`, `indigo-*`, `sky-*`, `amber-500` plano). Nuestra paleta cuenta con **5 familias materiales con propósito físico real**:

| Token Semántico | Hex | Material Físico de Referencia | Uso Principal en Interfaz |
| :--- | :---: | :--- | :--- |
| `--color-wood-950` | `#16110E` | Nogal español tostado oscuro | Lienzo base de la app, marcos exteriores y fondo fuera del tapete |
| `--color-wood-900` | `#211914` | Bastidor de nogal cepillado | Cabecera de mesa, `ActionBar` del pulgar, tarjetas de Home/Lobby |
| `--color-wood-800` | `#2E231C` | Madera interior / cajeado | Superficies anidadas (*inset*), cuencos de piedras, inputs y selectores |
| `--color-wood-700` | `#46362B` | Filete de madera torneada | Bordes estructurales sutiles (`1px`) sobre paneles de madera |
| `--color-felt-900` | `#15281E` | Paño en sombra periférica | Viñeta exterior del tapete de juego |
| `--color-felt-800` | `#1D3729` | Paño de lana verde musgo mate | Superficie principal del tapete (sin saturación neón) |
| `--color-felt-700` | `#264736` | Paño central iluminado mate | Área central de envites y mazo; botones secundarios sobre madera |
| `--color-ivory-100` | `#F6F0E2` | Papel naipe verjurado (marfil) | Texto primario sobre oscuro; fondo de tarjetas claras, QR y bocadillos de voz |
| `--color-ivory-200` | `#E8DEC8` | Naipe sobado cálido | Texto secundario de alta lectura |
| `--color-ivory-300` | `#C8B99E` | Pergamino / lino seco | Texto auxiliar (*muted*), etiquetas y metadatos |
| `--color-ink-950` | `#1B1510` | Tinta negra de imprenta naipe | Texto oscuro de máximo contraste sobre marfil (`#F6F0E2`) y latón (`#D49A3A`) |
| `--color-ink-700` | `#4A3C31` | Tinta sepia oscura | Subtítulos sobre superficie de papel naipe (`ivory-100`) |
| `--color-brass-500` | `#D49A3A` | Latón envejecido / Albero | Acción primaria (CTA: *Corto*, *Envido*, *Quiero*, *Repartir*) |
| `--color-brass-400` | `#E3B054` | Latón bruñido | Estado `:hover` de CTA primario; acento de *Nosotros / Pareja A* y corona de *Mano* |
| `--color-brass-300` | `#ECC478` | Hilo de oro viejo | Destacados tipográficos sobre el paño verde (`felt-700`/`felt-800`) |
| `--color-terracotta-600` | `#B83A28` | Laca / Ladrillo cocido | Botón de máxima tensión (**Órdago**, **Cazar seña**) |
| `--color-terracotta-400` | `#EE7A68` | Almagre vivo | Texto de alerta, desconexión o aviso de Órdago sobre fondo oscuro |
| `--color-silver-300` | `#DCE1E5` | Plata vieja iluminada | Identificador cromático de *Pareja B* y bisel/aro grabado de monedillas de 5 tantos (sillas 1 y 2) |
| `--color-silver-400` | `#BFC6CC` | Plata envejecida mate | Cuerpo principal de monedillas físicas de 5 tantos (amarracos) |
| `--color-silver-600` | `#6E767E` | Plata pavonada oscura | Canto y relieve interior de monedillas de plata de 5 tantos |
| `--color-copper-300` | `#E4A988` | Cobre cálido / Barro claro | Bisel iluminado de monedilla física de 1 tanto |
| `--color-copper-400` | `#C97D55` | Cobre bruñido mate | Cuerpo principal de monedillas físicas de 1 tanto (sillas 3 y 4) |
| `--color-copper-600` | `#7D4427` | Cobre viejo tostado | Canto y grabado interior de monedillas de cobre de 1 tanto |
| `--color-sage-300` | `#A9CBB7` | Salvia seca | Indicador discreto de conexión activa y confirmación |

### Tabla de Contrastes Verificados (WCAG 2.1)

Todos los pares texto/fondo superan holgadamente el umbral **WCAG AA ($\ge 4.5:1$)**, alcanzando en su mayoría **WCAG AAA ($\ge 7.0:1$)** para garantizar lectura inmediata en bares, terrazas o salones con luz cambiante:

| Par Texto / Superficie | Combinación Hex | Ratio Exacto | Nivel WCAG |
| :--- | :---: | :---: | :---: |
| Texto primario sobre bastidor base (`ivory-100` / `wood-950`) | `#F6F0E2` / `#16110E` | **16.49 : 1** | **AAA** |
| Texto primario sobre paneles y barra (`ivory-100` / `wood-900`) | `#F6F0E2` / `#211914` | **15.23 : 1** | **AAA** |
| Texto primario sobre paño mate (`ivory-100` / `felt-800`) | `#F6F0E2` / `#1D3729` | **11.33 : 1** | **AAA** |
| Texto primario sobre centro de paño (`ivory-100` / `felt-700`) | `#F6F0E2` / `#264736` | **9.07 : 1** | **AAA** |
| Texto auxiliar (*muted*) sobre panel (`ivory-300` / `wood-900`) | `#C8B99E` / `#211914` | **8.97 : 1** | **AAA** |
| Texto auxiliar (*muted*) sobre paño (`ivory-300` / `felt-800`) | `#C8B99E` / `#1D3729` | **6.68 : 1** | **AA+** |
| Tinta sobre papel naipe / bocadillo (`ink-950` / `ivory-100`) | `#1B1510` / `#F6F0E2` | **15.91 : 1** | **AAA** |
| Botón primario de Latón/Albero (`ink-950` / `brass-500`) | `#1B1510` / `#D49A3A` | **7.30 : 1** | **AAA** |
| Botón de Órdago Terracota (`ivory-100` / `terracotta-600`) | `#F6F0E2` / `#B83A28` | **5.03 : 1** | **AA** |
| Acento Pareja A / Mano sobre madera (`brass-400` / `wood-900`) | `#E3B054` / `#211914` | **8.74 : 1** | **AAA** |
| Acento Pareja B sobre madera (`copper-300` / `wood-900`) | `#E4A988` / `#211914` | **8.51 : 1** | **AAA** |
| Acento Latón sobre paño (`brass-300` / `felt-700`) | `#ECC478` / `#264736` | **6.25 : 1** | **AA+** |

---

## 2. Tipografía 100 % Local y Offline (`apps/client-ui/public/fonts/`)

Para garantizar **cero peticiones externas** en modo Hotspot Móvil sin Internet y en PWA Offline, todas las fuentes se sirven en formato `.woff2` desde `apps/client-ui/public/fonts/`, se precachean en `public/sw.js` y se empaquetan en `src-tauri/tauri.conf.json` (`dist/fonts/*`).

### Pareja Tipográfica Elegida (Licencia SIL OFL 1.1)

1. **Cabeceras, Títulos de Sala y Voces de Lance (`--font-display`): `Fraunces Variable`**
   - *Archivo:* `/fonts/fraunces-latin-wght-normal.woff2` (`wght 600..800`, ~42 KB).
   - *Justificación:* Serif de inspiración tipográfica tradicional de principios del siglo XX con remates orgánicos y gran presencia a tamaños medios/grandes, en diálogo directo con los índices clásicos (`FreeSerif` / Fournier) de nuestros 49 SVGs españoles, evitando por completo los clichés `Inter`/`Space Grotesk`/`Instrument Serif`.
2. **Cuerpo de Interfaz, Controles y Marcadores Tabulares (`--font-sans`): `Source Sans 3 Variable`**
   - *Archivo:* `/fonts/source-sans-3-latin-wght-normal.woff2` (`wght 400..700`, ~31 KB).
   - *Justificación:* Sans humanista cálida con excelente abertura de contraformas a tamaños pequeños (`11px–16px` en flancos móviles) y soporte nativo impecable de `font-variant-numeric: tabular-nums` (`tnum`) para piedras, amarracos, vacas y contadores de mazo.
3. **Códigos PIN de 4 Dígitos y Direcciones IP:Puerto (`--font-mono`): `IBM Plex Mono`**
   - *Archivo:* `/fonts/ibm-plex-mono-latin-600-normal.woff2` (`weight 600`, ~18 KB).
   - *Justificación:* Claridad inequívoca entre `0`/`O` y `1`/`I` al dictar o teclear direcciones LAN (`192.168.43.1:4173`) y códigos de mesa (`4821`).

### Escala Tipográfica Fluida

| Token / Uso | Familia | Tamaño (`clamp` / fijo) | Peso / Tracking / Variantes |
| :--- | :--- | :--- | :--- |
| **Hero / Título Marca** | `--font-display` | `clamp(1.75rem, 4.5vw, 2.5rem)` (`28–40px`) | `700`, `leading: 1.08`, `tracking: -0.02em` |
| **Título Pantalla / Modal** | `--font-display` | `clamp(1.25rem, 3vw, 1.625rem)` (`20–26px`) | `700`, `leading: 1.15`, `tracking: -0.015em` |
| **Voz de Lance / Bote** | `--font-display` | `clamp(1.05rem, 2.5vw, 1.35rem)` (`17–22px`) | `700`, `leading: 1.15`, `tabular-nums` |
| **Cuerpo / Inputs Móvil** | `--font-sans` | `1rem` (`16px` estricto en `<input>`/`<select>`) | `500–600`, `leading: 1.45` (evita zoom iOS) |
| **Botones Táctiles CTA** | `--font-sans` | `0.9375rem` (`15px`) | `700`, `leading: 1.2`, `tracking: 0.01em` |
| **UI Secundaria / Reglas** | `--font-sans` | `0.8125rem` (`13px`) | `500`, `leading: 1.35` |
| **Micro-etiqueta Flancos** | `--font-sans` | `0.6875rem` (`11px`, solo flancos mesa) | `600`, `leading: 1.2`, `tabular-nums` |
| **PIN de Sala / IP LAN** | `--font-mono` | PIN: `1.75rem` (`28px`) · IP: `0.8125rem` (`13px`) | `600`, `tracking: 0.14em` (PIN), `tabular-nums` |

---

## 3. Definición Exacta `@theme` para TailwindCSS v4 (`apps/client-ui/src/styles.css`)

```css
@import "tailwindcss";

@font-face {
  font-family: "Fraunces";
  src: url("/fonts/fraunces-latin-wght-normal.woff2") format("woff2");
  font-weight: 600 800;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Source Sans 3";
  src: url("/fonts/source-sans-3-latin-wght-normal.woff2") format("woff2");
  font-weight: 400 700;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "IBM Plex Mono";
  src: url("/fonts/ibm-plex-mono-latin-600-normal.woff2") format("woff2");
  font-weight: 600;
  font-style: normal;
  font-display: swap;
}

@theme {
  /* Familias tipográficas 100% locales */
  --font-display: "Fraunces", Georgia, serif;
  --font-sans: "Source Sans 3", system-ui, -apple-system, sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, monospace;

  /* Paleta Material: Nogal, Paño de Lana, Papel Naipe, Latón/Albero y Terracota */
  --color-wood-950: #16110E;
  --color-wood-900: #211914;
  --color-wood-800: #2E231C;
  --color-wood-700: #46362B;

  --color-felt-900: #15281E;
  --color-felt-800: #1D3729;
  --color-felt-700: #264736;

  --color-ivory-100: #F6F0E2;
  --color-ivory-200: #E8DEC8;
  --color-ivory-300: #C8B99E;

  --color-ink-950: #1B1510;
  --color-ink-700: #4A3C31;

  --color-brass-500: #D49A3A;
  --color-brass-400: #E3B054;
  --color-brass-300: #ECC478;

  --color-terracotta-600: #B83A28;
  --color-terracotta-400: #EE7A68;

  --color-silver-300: #DCE1E5;
  --color-silver-400: #BFC6CC;
  --color-silver-600: #6E767E;

  --color-copper-300: #E4A988;
  --color-copper-400: #C97D55;
  --color-copper-600: #7D4427;

  --color-sage-300: #A9CBB7;

  /* Gramática Semántica de Radios (shell >= surface >= inset >= control >= tight) */
  --radius-shell: 18px;
  --radius-surface: 14px;
  --radius-inset: 10px;
  --radius-control: 8px;
  --radius-tight: 5px;
  --radius-pill: 9999px;

  /* Sombras físicas multicapa sin neón ni blur excesivo */
  --shadow-frame: 0 10px 24px -6px rgba(10, 7, 5, 0.55), inset 0 1px 0 rgba(246, 240, 226, 0.06);
  --shadow-card: 0 4px 10px -2px rgba(10, 7, 5, 0.48), 0 1px 2px rgba(10, 7, 5, 0.36);
  --shadow-card-lifted: 0 12px 20px -4px rgba(10, 7, 5, 0.62), 0 3px 6px rgba(10, 7, 5, 0.4);
  --shadow-stone: 0 2px 3px rgba(10, 7, 5, 0.55), inset 0 1px 1px rgba(255, 250, 240, 0.35);

  /* Curvas de movimiento táctil */
  --ease-spring: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-smooth: cubic-bezier(0.25, 1, 0.5, 1);
}
```

---

## 4. Texturas Ligeras CSS/SVG (Cero Coste de GPU) e Iconografía Propia

### 4.1 Textura de Tapete de Lana Mate (`bg-felt-weave`)
En lugar de degradados psicodélicos o `backdrop-blur` costosos en móviles Android de gama media:
- **Viñeta mate estática:** `radial-gradient(ellipse at 50% 45%, var(--color-felt-700) 0%, var(--color-felt-800) 58%, var(--color-felt-900) 100%)`.
- **Trama textil SVG embebida (`4×4px` diagonal sin filtro `feTurbulence` pesado):** Un data-URI SVG geométrico de 180 bytes (`stroke="rgba(246,240,226,0.022)" stroke-width="0.5"`) que aporta grano de paño real a `60fps` constantes sin recálculo de shaders GPU.
- ** Filete interior de sastrería:** Un borde interior `1px solid rgba(227, 176, 84, 0.16)` a `6px` del bastidor de nogal (`--color-wood-900`), evocando los tapetes clásicos de casino/café español.

### 4.2 Conjunto de Iconos SVG Propios (`src/components/icons/MusIcons.tsx` y `CoinIcons.tsx`)
Se eliminan todos los iconos cliché (`Sparkles`, `Flame`, `Bot`, `Trophy`, `Award`) y se crea un set SVG artesanal de trazo coherente (`viewBox="0 0 24 24"`, `strokeWidth={1.75}`):
1. **`SilverCoinIcon` / `CopperCoinIcon` (`CoinIcons.tsx`):** Monedilla de plata envejecida (`5` tantos, custodiada en sillas 1 y 2) y monedilla de cobre bruñido (`1` tanto, custodiada en sillas 3 y 4), repetidas físicamente una a una sin multiplicadores numéricos, junto a `SpeedGaugeIcon` para el control de cadencia.
2. **`PiedraIcon` / `AmarracoIcon` (`MusIcons.tsx`):** Canto rodado facetado orgánico y emblema clásico de amarraco para cabeceras y manuales.
3. **`ManoCrownIcon`:** Corona castiza de tres puntas rectas para distinguir al jugador **Mano** (y marca sobria `P` para **Postre**).
4. **`VacaMarkIcon`:** Emblema geométrico de juego ganado en la Vaca (sustituye a `<Trophy />`).
5. **`BarajaIcon`:** Mazo español biselado con marco interior de naipe (sustituye a `<Layers />`).
6. **`HotspotWaveIcon` / `QrStampIcon`:** Señal concéntrica limpia para red local sin Internet y sello QR.
7. **`AutomataSeatIcon`:** Naipe/peón geométrico discreto para asientos automáticos (sustituye a `<Bot />`).

---

## 5. Anatomía Exacta en Píxeles y `dvh` del Layout Móvil Vertical (`Portrait`)

El contenedor raíz de `GameTableScreen` en modo `"portrait-mobile"` aplica:
```css
height: 100dvh;
max-height: 100dvh;
overflow: hidden;
padding-top: max(6px, env(safe-area-inset-top));
padding-bottom: max(8px, env(safe-area-inset-bottom));
padding-inline: max(8px, env(safe-area-inset-left));
```

### Distribución Vertical Despejada sin Barra Superior (Cero Scroll, Fase UI-5)

```
┌──────────────────────────────────────────┐ 0px (Safe Area Top)
│ [Señas]   [Compañero · Mano · 🂠×4]    [⋮]│ Zona 1: Esquinas Flotantes (44×44px)
│                   ●●●                    │  + Compañero centrado + monedas paño
├─────────┬──────────────────────┬─────────┤ ~92px
│         │   [🂠 Mazo 24]        │         │
│ Rival   │   Mano 1 · Juego     │ Rival   │
│ Izq.    │   Envite de 2 p.     │ Der.    │ Zona 2 y 3: Arena Central (flex-1)
│ [🂠×4]   │   G:2p · C:Paso · J  │ [🂠×4]   │  • +102px libres frente a UI-3
│  ●●     │                      │  ●●●●   │  • Bolsillos amplios para el mazo
├─────────┴──────────────────────┴─────────┤ ~502px (en 360×780)
│                  ●●                      │
│     ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐  │ Zona 4A: Tus 4 Cartas Protagonistas
│     │12 Oro│ │ 2 Oro│ │10 Oro│ │ 5 Oro│  │  • Escalado fluido vw + dvh
│     └──────┘ └──────┘ └──────┘ └──────┘  │  • Tira estado propio (22px)
│     Carlos · Postre · Pares: Sí · Juego  │
├──────────────────────────────────────────┤ ~702px (en 360×780)
│  [ Paso ]  [ Envido 2 ]  [ +… ] [Órdago] │ Zona 4B: Barra Pulgar Compacta (64px)
└──────────────────────────────────────────┘ 780px (100dvh - Safe Area Bottom)
```

### Presupuesto Numérico Exacto (`360×780` y `390×844` — Actualizado Fase UI-5)

| Zona | Componente | Alto en `360×780` | Alto en `390×844` | Regla Anti-Solapamiento |
| :--- | :--- | :---: | :---: | :--- |
| **Safe Top + Bottom** | `env(safe-area-inset-*)` | `14px` (base) | `14px`–`54px` | Absorbido por `flex-1` de la Arena Central |
| **1A. Esquinas Paño** | `FloatingTableMenu` (`⋮`) + `Señas` | `0px` flujo (`44×44` abs) | `0px` flujo (`44×44` abs) | Eliminada `CompactTableHeader`; botones `44×44px` en esquinas sup. izq./der. |
| **1B. Compañero** | `TopPartnerPod` + `TableCoinCluster` | `78px` | `82px` | `px-12` reserva horizontal para no tocar jamás los botones flotantes de esquina |
| **2. Flancos (Izq/Der)** | `SideRivalRail` × 2 | `76px` ancho | `84px` ancho | `grid-cols-[76px_minmax(0,1fr)_76px]`; bocadillo ceñido al asiento sin invadir mazo |
| **3. Centro Tapete** | `TableCenterMat` | `flex-1` (`~410px`) | `flex-1` (`~460px`) | Mano/Lance + Descartes + Envite activo + aviso `signals-prohibited-notice` en flujo |
| **4A. Mano Propia** | `TableCoinCluster` + `PlayerHand` + `ViewerStatusStrip` | `196px` | `208px` | Ancho carta `clamp(72px, min(22.5vw, 11.8dvh), 98px)` seguro incluso con barra URL móvil (`360×670`) |
| **4B. Barra Pulgar** | `BettingActionBar` + `BetStepper` (1 fila) | `64px` (fijo, `-45%`) | `64px` (fijo, `-45%`) | Reducida un 45% respecto a los `116px` previos; `BetStepper` inline en 1 fila de botones `>= 44×44px` |

---

## 6. Matriz de Modos en `useResponsiveTable.ts`

El hook `useResponsiveTable()` escucha `window.resize` y `window.visualViewport` devolviendo uno de estos 3 contratos espaciales:

1. **`"portrait-mobile"`** (`width < 768 && height >= width`):
   - Renderiza `PortraitTableLayout.tsx` con las 4 zonas verticales descritas arriba.
2. **`"landscape-compact"`** (`height <= 540 && width > height`, ej. móvil girado `844×390`):
   - Renderiza `LandscapeTableLayout.tsx` bloqueado a `100dvh` sin cabecera superior (usando `FloatingTableMenu` y `FloatingSignalsTrigger`), rivales a los lados, compañero arriba con `TableCoinCluster` sobre el paño, y zona inferior con la Mano propia, `LanceProgressStrip` + `HandTurnCounterBadge` (`Mano / Juego / Vaca`) y `BettingActionBar` para no superar nunca los `390px` de altura.
3. **`"desktop-table"`** (`width >= 768 && height > 540`, ej. `1024×768`, `1280×800`):
   - Renderiza `DesktopTableLayout.tsx` en cruz amplia enmarcada en nogal (`max-w-6xl`), formaciones físicas de monedillas sobre el paño (`TableCoinCluster`), naipes `108×166px`, fila inferior derecha alineada horizontalmente por su base (`TableSeatAvatar` + `LanceProgressStrip` + `HandTurnCounterBadge`) y atajos de teclado opcionales con `:focus-visible` nítido en latón (`2px solid var(--color-brass-400)`).

---

## 7. Pipeline Automatizado de Iconos Multiplataforma y Activos de Tienda (`scripts/play-store-*.mjs`)

Todos los iconos de **Musete** y los activos gráficos de tienda se generan programáticamente con **Playwright** a partir de los SVGs y fuentes `.woff2` locales del proyecto (nunca a mano ni con `tauri icon`):

1. **Plantillas de Marca (`scripts/play-store-branding-templates.mjs`):**
   - `buildAppIconHtml({ size, foregroundOnly, desktopFrame })`: compone el As de Oros (`oros_1.svg`) inclinado `-8deg` junto a una monedilla de plata y otra de cobre sin números en su interior.
     - **Variante Móvil (`desktopFrame: false`):** tapete verde radial a sangre (`#1E7A46 -> #083B1E`), usado en Google Play (`icon-512x512.png`), Android (`mipmap-mdpi..xxxhdpi`) e iOS (`src-tauri/icons/ios/AppIcon-*.png`).
     - **Variante Escritorio y Miniatura Web (`desktopFrame: true`):** enmarcada dentro del borde amarillo redondeado de tapete (`#F09819`), exportada a `src-tauri/icons/{icon.png,icon.ico,128x128*,32x32.png,Square*Logo.png}` y a `apps/client-ui/public/{icon-512.png,icon-192.png,favicon.ico}`.
   - `buildFeatureGraphicHtml()`: compone el banner oficial de `1024×500 px` con el titular `Musete` en `Fraunces`, el abanico de *La Rebonita* (`7B`, `7C`, `7E`, `10O`), el triángulo superior de 3 fichas de plata y las 3 insignias informativas.
2. **Exportador y Escenarios (`scripts/play-store-icon-exporter.mjs`, `scripts/play-store-match-scenarios.mjs` y `scripts/generate-play-store-assets.mjs`):**
   - Ejecutable mediante `pnpm run playstore:assets` (o con `--only-brand` / `--only-table`), produciendo todos los iconos del repositorio y las capturas `1080×1920` (móvil) y `2560×1600` (tablet) en `.artifacts/play-store/`.
