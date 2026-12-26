import { create } from "zustand";

export type AnimationSpeed = "SLOW" | "NORMAL" | "FAST" | "OFF";

export const ANIMATION_SPEED_STORAGE_KEY = "musete.animationSpeed";
export const SHOW_HAND_POINTS_STORAGE_KEY = "musete.showHandPoints";

export function isAnimationSpeed(value: unknown): value is AnimationSpeed {
  return (
    value === "SLOW" ||
    value === "NORMAL" ||
    value === "FAST" ||
    value === "OFF"
  );
}

export function getAnimationSpeedMultiplier(speed: AnimationSpeed): number {
  if (speed === "SLOW") return 2;
  if (speed === "NORMAL") return 1;
  return speed === "FAST" ? 0.47 : 0;
}

export function formatAnimationSpeedLabel(speed: AnimationSpeed): string {
  if (speed === "SLOW") return "Lento";
  if (speed === "NORMAL") return "Normal";
  return speed === "FAST" ? "Rápido" : "Apagadas";
}

export function formatAnimationSpeedShort(speed: AnimationSpeed): string {
  if (speed === "SLOW") return "Lento";
  if (speed === "NORMAL") return "Normal";
  return speed === "FAST" ? "Rápido" : "Off";
}

export function getNextAnimationSpeed(current: AnimationSpeed): AnimationSpeed {
  if (current === "NORMAL") return "FAST";
  if (current === "FAST") return "SLOW";
  return "NORMAL";
}

export function resolveInitialAnimationSpeed(): AnimationSpeed {
  try {
    if (typeof localStorage !== "undefined") {
      const stored = localStorage.getItem(ANIMATION_SPEED_STORAGE_KEY);
      if (stored === "SLOW" || stored === "NORMAL" || stored === "FAST") {
        return stored;
      }
      if (stored === "OFF") return "NORMAL";
    }
  } catch {
    // Ignore storage read restrictions in sandboxed webviews
  }

  return "NORMAL";
}

function persistAnimationSpeed(speed: AnimationSpeed): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(ANIMATION_SPEED_STORAGE_KEY, speed);
    }
  } catch {
    // Ignore storage write restrictions
  }
}

export function resolveInitialShowHandPoints(): boolean {
  try {
    if (typeof localStorage !== "undefined") {
      const stored = localStorage.getItem(SHOW_HAND_POINTS_STORAGE_KEY);
      if (stored === "false") return false;
      if (stored === "true") return true;
    }
  } catch {
    // Ignore storage read restrictions
  }
  return true;
}

function persistShowHandPoints(show: boolean): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(SHOW_HAND_POINTS_STORAGE_KEY, show ? "true" : "false");
    }
  } catch {
    // Ignore storage write restrictions
  }
}

export interface UiPreferencesState {
  readonly animationSpeed: AnimationSpeed;
  readonly showHandPoints: boolean;
  readonly setAnimationSpeed: (speed: AnimationSpeed) => void;
  readonly cycleAnimationSpeed: () => AnimationSpeed;
  readonly setShowHandPoints: (show: boolean) => void;
  readonly toggleShowHandPoints: () => boolean;
  readonly syncFromEnvironment: () => AnimationSpeed;
}

export const useUiPreferencesStore = create<UiPreferencesState>((set, get) => ({
  animationSpeed: resolveInitialAnimationSpeed(),
  showHandPoints: resolveInitialShowHandPoints(),
  setAnimationSpeed: (speed: AnimationSpeed): void => {
    persistAnimationSpeed(speed);
    set({ animationSpeed: speed });
  },
  cycleAnimationSpeed: (): AnimationSpeed => {
    const next = getNextAnimationSpeed(get().animationSpeed);
    persistAnimationSpeed(next);
    set({ animationSpeed: next });
    return next;
  },
  setShowHandPoints: (show: boolean): void => {
    persistShowHandPoints(show);
    set({ showHandPoints: show });
  },
  toggleShowHandPoints: (): boolean => {
    const next = !get().showHandPoints;
    persistShowHandPoints(next);
    set({ showHandPoints: next });
    return next;
  },
  syncFromEnvironment: (): AnimationSpeed => {
    const resolved = resolveInitialAnimationSpeed();
    const resolvedPoints = resolveInitialShowHandPoints();
    set({ animationSpeed: resolved, showHandPoints: resolvedPoints });
    return resolved;
  },
}));
