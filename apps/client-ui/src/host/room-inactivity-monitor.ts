import { ROOM_INACTIVITY_TIMEOUT_MS } from "@musete/shared-protocol";

/**
 * Supervisa la inactividad real de una sala (ignorando latidos automáticos PING/PONG)
 * y dispara el cierre cuando transcurren `timeoutMs` (por defecto 10 minutos) sin
 * actividad humana o de sala, incluyendo saltos de reloj tras reposo del sistema.
 */
export class RoomInactivityMonitor {
  private lastActivityAt: number;
  private timerId: ReturnType<typeof setTimeout> | null = null;
  private disposed = false;
  private readonly wakeCheckHandler: () => void;

  public constructor(
    private readonly timeoutMs: number | null = ROOM_INACTIVITY_TIMEOUT_MS,
    private readonly onTimeout: () => void
  ) {
    this.lastActivityAt = Date.now();
    this.wakeCheckHandler = () => {
      this.checkElapsed();
    };
    this.attachWakeListeners();
    this.reschedule();
  }

  public getLastActivityAt(): number {
    return this.lastActivityAt;
  }

  public recordActivity(): void {
    if (this.disposed) return;
    this.lastActivityAt = Date.now();
    this.reschedule();
  }

  public checkElapsed(): void {
    if (this.disposed || this.timeoutMs === null || this.timeoutMs <= 0) return;
    const elapsed = Date.now() - this.lastActivityAt;
    if (elapsed >= this.timeoutMs) {
      this.triggerExpired();
      return;
    }
    this.reschedule(this.timeoutMs - elapsed);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.clearTimer();
    this.detachWakeListeners();
  }

  private reschedule(remainingMs?: number): void {
    this.clearTimer();
    if (this.disposed || this.timeoutMs === null || this.timeoutMs <= 0) return;
    const waitMs = remainingMs ?? this.timeoutMs;
    this.timerId = setTimeout(() => {
      this.checkElapsed();
    }, waitMs);
  }

  private triggerExpired(): void {
    if (this.disposed) return;
    this.dispose();
    this.onTimeout();
  }

  private clearTimer(): void {
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private attachWakeListeners(): void {
    if (this.timeoutMs === null || this.timeoutMs <= 0) return;
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.wakeCheckHandler);
    }
    if (typeof window !== "undefined") {
      window.addEventListener("focus", this.wakeCheckHandler);
    }
  }

  private detachWakeListeners(): void {
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.wakeCheckHandler);
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("focus", this.wakeCheckHandler);
    }
  }
}
