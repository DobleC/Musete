export function buildAppIconHtml({ size = 512, foregroundOnly = false, desktopFrame = false } = {}) {
  const scale = size / 512;
  let canvasStyle =
    "background: radial-gradient(circle at 50% 48%, #1E7A46 0%, #105830 60%, #083B1E 100%);";
  if (foregroundOnly) {
    canvasStyle = "background: transparent;";
  } else if (desktopFrame) {
    canvasStyle = [
      "position: absolute; inset: 16px; width: 480px; height: 480px;",
      "border-radius: 108px; border: 20px solid #F09819;",
      "background: radial-gradient(circle at 50% 48%, #1E7A46 0%, #105830 60%, #083B1E 100%);",
      "box-shadow: inset 0 6px 20px rgba(4, 18, 9, 0.55);",
      "overflow: hidden;",
    ].join(" ");
  }
  const innerOffset = desktopFrame ? "transform: scale(0.92); transform-origin: center;" : "";
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      html, body {
        width: ${size}px;
        height: ${size}px;
        overflow: hidden;
        background: transparent;
      }
      .stage {
        position: relative;
        width: 512px;
        height: 512px;
        transform: scale(${scale});
        transform-origin: top left;
      }
      .canvas {
        position: relative;
        width: 512px;
        height: 512px;
        ${canvasStyle}
      }
      .art-group {
        position: absolute;
        inset: 0;
        ${innerOffset}
      }
      .card-img {
        position: absolute;
        left: 50%;
        top: 49%;
        width: 266px;
        height: 409px;
        transform: translate(-53%, -50%) rotate(-8deg);
        display: block;
        filter: drop-shadow(0 18px 28px rgba(6, 18, 10, 0.62)) drop-shadow(0 4px 8px rgba(6, 18, 10, 0.42));
      }
      .coin {
        position: absolute;
        border-radius: 9999px;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 10px 18px rgba(6, 14, 9, 0.62), inset 0 2px 2px rgba(255, 250, 240, 0.38);
      }
      .coin-silver {
        width: 96px;
        height: 96px;
        right: 52px;
        bottom: 66px;
        background: radial-gradient(circle at 35% 30%, #DCE1E5 0%, #BFC6CC 58%, #6E767E 100%);
        border: 3px solid #6E767E;
      }
      .coin-copper {
        width: 74px;
        height: 74px;
        right: 122px;
        bottom: 42px;
        background: radial-gradient(circle at 35% 30%, #E4A988 0%, #C97D55 60%, #7D4427 100%);
        border: 3px solid #7D4427;
      }
      .desktop-frame .coin-silver {
        right: 26px;
        bottom: 50px;
      }
      .desktop-frame .coin-copper {
        right: 96px;
        bottom: 26px;
      }
      .coin-inner {
        width: 76%;
        height: 76%;
        border-radius: 9999px;
        border: 1.5px dashed rgba(27, 21, 16, 0.42);
      }
    </style>
  </head>
  <body>
    <div class="stage ${desktopFrame ? "desktop-frame" : ""}">
      <div class="canvas">
        <div class="art-group">
          <img class="card-img" src="/cards/oros_1.svg" alt="As de Oros" />
          <div class="coin coin-silver"><div class="coin-inner"></div></div>
          <div class="coin coin-copper"><div class="coin-inner"></div></div>
        </div>
      </div>
    </div>
  </body>
</html>`;
}

export function buildIcoBufferFromPngs(pngEntries) {
  const count = pngEntries.length;
  const header = Buffer.alloc(6 + count * 16);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);
  let dataOffset = 6 + count * 16;
  const chunks = [header];
  pngEntries.forEach(({ size, buffer }, idx) => {
    const entryOffset = 6 + idx * 16;
    header.writeUInt8(size >= 256 ? 0 : size, entryOffset);
    header.writeUInt8(size >= 256 ? 0 : size, entryOffset + 1);
    header.writeUInt8(0, entryOffset + 2);
    header.writeUInt8(0, entryOffset + 3);
    header.writeUInt16LE(1, entryOffset + 4);
    header.writeUInt16LE(32, entryOffset + 6);
    header.writeUInt32LE(buffer.length, entryOffset + 8);
    header.writeUInt32LE(dataOffset, entryOffset + 12);
    dataOffset += buffer.length;
    chunks.push(buffer);
  });
  return Buffer.concat(chunks);
}

export function buildFeatureGraphicHtml() {
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <style>
      @font-face { font-family: "Fraunces"; src: url("/fonts/fraunces-latin-wght-normal.woff2") format("woff2"); font-weight: 600 800; }
      @font-face { font-family: "Source Sans 3"; src: url("/fonts/source-sans-3-latin-wght-normal.woff2") format("woff2"); font-weight: 400 700; }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      html, body { width: 1024px; height: 500px; overflow: hidden; background: #16110E; color: #F6F0E2; font-family: "Source Sans 3", sans-serif; }
      .banner {
        position: relative; width: 1024px; height: 500px;
        background: radial-gradient(ellipse at 65% 48%, #264736 0%, #1D3729 58%, #15281E 100%);
        border: 14px solid #211914; box-shadow: inset 0 0 0 2px #46362B;
        display: flex; align-items: center; justify-content: space-between; padding: 34px 44px 34px 48px;
      }
      .stitch { position: absolute; inset: 12px; border: 1.5px solid rgba(227, 176, 84, 0.28); pointer-events: none; }
      .copy-col { position: relative; z-index: 3; width: 410px; flex-shrink: 0; }
      h1 { font-family: "Fraunces", Georgia, serif; font-size: 70px; font-weight: 800; line-height: 1.0; letter-spacing: -0.02em; color: #F6F0E2; margin-bottom: 14px; }
      .subtitle { max-width: 315px; font-size: 18.5px; font-weight: 600; line-height: 1.35; color: #E8DEC8; margin-bottom: 10px; }
      .subtitle-last { margin-bottom: 20px; }
      .tags { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; position: relative; z-index: 4; }
      .tags-row { display: flex; flex-wrap: nowrap; gap: 10px; }
      .tag { background: #211914; border: 1px solid #46362B; color: #ECC478; font-size: 14.5px; font-weight: 700; padding: 8px 14px; border-radius: 8px; white-space: nowrap; box-shadow: 0 6px 14px rgba(10, 7, 5, 0.45); }
      .tag-primary { background: #D49A3A; border-color: #E3B054; color: #1B1510; }
      .tag-felt { background: #264736; border: 1px solid rgba(169, 203, 183, 0.4); color: #F6F0E2; }
      .fan-col { position: relative; z-index: 1; width: 500px; height: 440px; margin-right: 4px; }
      .fan-card {
        position: absolute; width: 184px; height: 282px; display: block;
        filter: drop-shadow(0 18px 28px rgba(10, 7, 5, 0.65)) drop-shadow(0 4px 8px rgba(10, 7, 5, 0.45));
        transform-origin: bottom center;
      }
      .c1 { left: 26px; top: 117px; transform: rotate(-18deg); }
      .c2 { left: 110px; top: 91px; transform: rotate(-6deg); }
      .c3 { left: 198px; top: 93px; transform: rotate(7deg); }
      .c4 { left: 280px; top: 123px; transform: rotate(19deg); }
      .coins-triangle {
        position: absolute; top: 4px; left: 50%; transform: translateX(-34%);
        display: flex; flex-direction: column; align-items: center; gap: 4px;
      }
      .coin-row { display: flex; align-items: center; justify-content: center; gap: 8px; }
      .coin-silver {
        width: 34px; height: 34px; border-radius: 9999px;
        background: radial-gradient(circle at 35% 30%, #DCE1E5 0%, #BFC6CC 58%, #6E767E 100%);
        border: 2px solid #6E767E;
        box-shadow: 0 6px 12px rgba(10, 7, 5, 0.62), inset 0 1px 1.5px rgba(255, 250, 240, 0.4);
        display: flex; align-items: center; justify-content: center;
      }
      .coin-inner {
        width: 74%; height: 74%; border-radius: 9999px;
        border: 1.25px dashed rgba(27, 21, 16, 0.42);
      }
    </style>
  </head>
  <body>
    <div class="banner">
      <div class="stitch"></div>
      <div class="copy-col">
        <h1>Musete</h1>
        <p class="subtitle">
          El Mus castizo como siempre lo has conocido, ahora en la palma de tu mano.
        </p>
        <p class="subtitle subtitle-last">
          Juega con otros 3 amigos o 5 niveles de CPU, ¡extremadamente adictivo!
        </p>
        <div class="tags">
          <div class="tags-row">
            <span class="tag tag-primary">Mesas locales sin instalación</span>
            <span class="tag">Reglas configurables</span>
          </div>
          <div class="tags-row">
            <span class="tag tag-felt">Gratis y sin publicidad</span>
          </div>
        </div>
      </div>
      <div class="fan-col">
        <div class="coins-triangle">
          <div class="coin-row">
            <div class="coin-silver"><div class="coin-inner"></div></div>
          </div>
          <div class="coin-row">
            <div class="coin-silver"><div class="coin-inner"></div></div>
            <div class="coin-silver"><div class="coin-inner"></div></div>
          </div>
        </div>
        <img class="fan-card c1" src="/cards/bastos_7.svg" alt="7 de Bastos" />
        <img class="fan-card c2" src="/cards/copas_7.svg" alt="7 de Copas" />
        <img class="fan-card c3" src="/cards/espadas_7.svg" alt="7 de Espadas" />
        <img class="fan-card c4" src="/cards/oros_10.svg" alt="Sota de Oros" />
      </div>
    </div>
  </body>
</html>`;
}

export function buildPlayStoreListingMarkdown() {
  return [
    "# Ficha Oficial de Google Play Store — Musete (`com.musete.app`)",
    "",
    "## 1. Textos de la Ficha (Español — `es-ES`)",
    "- **Nombre de la aplicación (máx. 30 caracteres):** `Musete: Juego de Mus local` (26 caracteres)",
    "- **Descripción breve (máx. 80 caracteres):** `Mus tradicional a 4 y 8 reyes. Solitario con 5 CPUs o en red local por QR.` (74 caracteres)",
    "",
    "### Descripción completa (máx. 4000 caracteres)",
    "Musete lleva la experiencia auténtica de una partida de Mus de bar y sobremesa a tu teléfono o tablet, cuidando cada detalle material: paño de lana, bastidor de nogal, baraja española de 40 naipes y tanteo físico con monedillas de plata (amarracos de 5) y cobre (piedras de 1).",
    "",
    "Mesa multijugador local (Wi-Fi LAN / punto de acceso con QR):",
    "• Un jugador abre la mesa desde la app y muestra el código QR en pantalla.",
    "• El resto de jugadores pueden unirse desde la app o escaneando el QR desde el navegador de su móvil, sin conexión a Internet.",
    "• Soporta señas presenciales o señas táctiles en pantalla con opción de cazar la seña rival.",
    "",
    "Reglamento fiel y variantes castizas:",
    "• Modalidad de 8 reyes (3 como rey y 2 como pito) o 4 reyes clásicos, a 40 o 30 piedras y vacas al mejor de 3 o 5 juegos.",
    "• Variantes tradicionales: Mus corrido y sin señas, La Rebonita (7-7-7-Sota) y El Perete (4-5-6-7).",
    "",
    "Modo solitario con 5 niveles de CPU:",
    "• Profesional (Extrema): cálculo combinatorio exacto, lectura de mesa y finales «Para salirse».",
    "• Avanzada (Óptima): equilibrio sólido en corte, descarte y envites.",
    "• Formal (Estándar): juego clásico de manual.",
    "• Piedrera (Prudente): amarra cada piedra y mide los riesgos.",
    "• Bravucona (Farolero): presión constante, envites fuertes y órdagos.",
    "",
    "Privacidad total y cero anuncios:",
    "Musete no muestra publicidad, no requiere cuentas, no recopila datos personales y no contiene compras ni apuestas con dinero real.",
    "",
    "## 2. URL de Política de Privacidad (GitHub Pages)",
    "- **URL pública:** `https://doblec.github.io/Musete/`",
  ].join("\n");
}
