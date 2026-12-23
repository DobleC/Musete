import { useEffect, useState } from "react";

export type TableLayoutMode =
  | "portrait-mobile"
  | "landscape-compact"
  | "desktop-table";

export interface ResponsiveTableViewport {
  readonly mode: TableLayoutMode;
  readonly width: number;
  readonly height: number;
}

export function resolveTableLayoutMode(
  width: number,
  height: number
): TableLayoutMode {
  if (height <= 540 && width > height) {
    return "landscape-compact";
  }
  if (width < 768) {
    return "portrait-mobile";
  }
  return "desktop-table";
}

function readCurrentViewport(): ResponsiveTableViewport {
  if (typeof window === "undefined") {
    return { mode: "desktop-table", width: 1280, height: 800 };
  }

  const vv = window.visualViewport;
  const width = Math.round(window.innerWidth || vv?.width || 1280);
  const height = Math.round(window.innerHeight || vv?.height || 800);

  return {
    mode: resolveTableLayoutMode(width, height),
    width,
    height,
  };
}

/**
 * Detecta en tiempo real el contrato espacial de la mesa activa
 * ("portrait-mobile", "landscape-compact" o "desktop-table")
 * escuchando tanto window.resize como window.visualViewport.
 */
export function useResponsiveTable(): ResponsiveTableViewport {
  const [viewport, setViewport] = useState<ResponsiveTableViewport>(() =>
    readCurrentViewport()
  );

  useEffect(() => {
    const handleViewportChange = (): void => {
      const next = readCurrentViewport();
      setViewport((prev) =>
        prev.mode === next.mode &&
        prev.width === next.width &&
        prev.height === next.height
          ? prev
          : next
      );
    };

    window.addEventListener("resize", handleViewportChange, { passive: true });
    window.addEventListener("orientationchange", handleViewportChange, {
      passive: true,
    });
    const vv = window.visualViewport;
    vv?.addEventListener("resize", handleViewportChange, { passive: true });

    const portraitMql =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(max-width: 767px)")
        : null;
    const landscapeMql =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(max-height: 540px) and (orientation: landscape)")
        : null;
    portraitMql?.addEventListener?.("change", handleViewportChange);
    landscapeMql?.addEventListener?.("change", handleViewportChange);

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => handleViewportChange())
        : null;
    ro?.observe(document.documentElement);
    handleViewportChange();

    return () => {
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("orientationchange", handleViewportChange);
      vv?.removeEventListener("resize", handleViewportChange);
      portraitMql?.removeEventListener?.("change", handleViewportChange);
      landscapeMql?.removeEventListener?.("change", handleViewportChange);
      ro?.disconnect();
    };
  }, []);

  return viewport;
}
