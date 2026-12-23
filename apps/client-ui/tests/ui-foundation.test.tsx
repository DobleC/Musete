// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  CopperCoinIcon,
  SilverCoinIcon,
  SpeedGaugeIcon,
} from "../src/components/icons/CoinIcons.js";
import {
  AmarracoIcon,
  AutomataSeatIcon,
  BarajaIcon,
  HotspotWaveIcon,
  ManoCrownIcon,
  PiedraIcon,
  QrStampIcon,
  ReglamentoBookIcon,
  VacaMarkIcon,
} from "../src/components/icons/MusIcons.js";
import {
  IvoryPaperSheet,
  StatusPlate,
  TactileButton,
  WoodInsetWell,
  WoodShellCard,
  WoodSurfacePanel,
} from "../src/components/ui/SurfacePrimitives.js";

describe("Phase UI-1: Visual Foundation, WOFF2 Fonts, Tokens & Mus Primitives", () => {
  it("bundles local .woff2 fonts and defines frozen @theme tokens in styles.css", () => {
    const clientUiRoot = fs.existsSync(path.resolve(process.cwd(), "public"))
      ? process.cwd()
      : path.resolve(process.cwd(), "apps/client-ui");
    const fontsDir = path.join(clientUiRoot, "public/fonts");
    const expectedFonts = [
      "fraunces-latin-wght-normal.woff2",
      "source-sans-3-latin-wght-normal.woff2",
      "ibm-plex-mono-latin-600-normal.woff2",
    ];
    for (const fontFile of expectedFonts) {
      const fullPath = path.join(fontsDir, fontFile);
      expect(fs.existsSync(fullPath)).toBe(true);
      const stat = fs.statSync(fullPath);
      expect(stat.size).toBeGreaterThan(10_000);
    }

    const stylesCss = fs.readFileSync(
      path.join(clientUiRoot, "src/styles.css"),
      "utf8"
    );
    expect(stylesCss).toContain("--font-display:");
    expect(stylesCss).toContain("--color-wood-950: #16110E");
    expect(stylesCss).toContain("--color-felt-800: #1D3729");
    expect(stylesCss).toContain("--color-ivory-100: #F6F0E2");
    expect(stylesCss).toContain("--color-brass-500: #D49A3A");
    expect(stylesCss).toContain("--color-terracotta-600: #B83A28");
    expect(stylesCss).toContain("--color-silver-300: #DCE1E5");
    expect(stylesCss).toContain("--color-silver-400: #BFC6CC");
    expect(stylesCss).toContain("--color-silver-600: #6E767E");
    expect(stylesCss).toContain("--color-copper-300: #E4A988");
    expect(stylesCss).toContain("--color-copper-400: #C97D55");
    expect(stylesCss).toContain("--color-copper-600: #7D4427");
    expect(stylesCss).toContain("--radius-shell: 18px");
    expect(stylesCss).toContain(".bg-felt-weave");
    expect(stylesCss).toContain("prefers-reduced-motion: reduce");
  });

  it("renders all 9 custom Mus SVG icons with uniform 1.75px stroke and accessible labels", () => {
    const { container } = render(
      <div>
        <PiedraIcon title="Piedra" />
        <AmarracoIcon title="Amarraco" />
        <ManoCrownIcon title="Mano" />
        <VacaMarkIcon title="Vaca" />
        <BarajaIcon title="Baraja" />
        <HotspotWaveIcon title="Red local" />
        <QrStampIcon title="Código QR" />
        <ReglamentoBookIcon title="Reglamento" />
        <AutomataSeatIcon />
      </div>
    );

    const svgs = container.querySelectorAll("svg");
    expect(svgs.length).toBe(9);
    svgs.forEach((svg) => {
      expect(svg.getAttribute("viewBox")).toBe("0 0 24 24");
      expect(svg.getAttribute("stroke-width")).toBe("1.75");
    });

    expect(screen.getByRole("img", { name: "Piedra" })).toBeDefined();
    expect(screen.getByRole("img", { name: "Amarraco" })).toBeDefined();
    expect(screen.getByRole("img", { name: "Mano" })).toBeDefined();

    const coins = render(
      <div>
        <SilverCoinIcon title="Plata 5" />
        <CopperCoinIcon title="Cobre 1" />
        <SpeedGaugeIcon title="Velocidad" />
      </div>
    );
    expect(coins.container.querySelectorAll('[data-coin="silver"]').length).toBe(1);
    expect(coins.container.querySelectorAll('[data-coin="copper"]').length).toBe(1);
    expect(screen.getByRole("img", { name: "Velocidad" })).toBeDefined();
  });

  it("renders TactileButton and surface primitives respecting 44px touch targets and explicit transitions", () => {
    render(
      <WoodShellCard data-testid="shell">
        <WoodSurfacePanel data-testid="surface">
          <WoodInsetWell data-testid="inset">
            <IvoryPaperSheet data-testid="paper">
              <StatusPlate tone="brass">Mano</StatusPlate>
              <TactileButton variant="brass">Corto</TactileButton>
              <TactileButton variant="terracotta" size="lg">
                Órdago
              </TactileButton>
            </IvoryPaperSheet>
          </WoodInsetWell>
        </WoodSurfacePanel>
      </WoodShellCard>
    );

    const btnCorto = screen.getByRole("button", { name: "Corto" });
    expect(btnCorto.className).toContain("min-h-[44px]");
    expect(btnCorto.className).not.toContain("transition-all");
    expect(btnCorto.className).toContain("bg-brass-500");

    const btnOrdago = screen.getByRole("button", { name: "Órdago" });
    expect(btnOrdago.className).toContain("min-h-[48px]");
    expect(btnOrdago.className).toContain("bg-terracotta-600");

    const plate = screen.getByText("Mano");
    expect(plate.className).toContain("rounded-[var(--radius-tight)]");
    expect(plate.className).not.toContain("rounded-full");
  });
});
