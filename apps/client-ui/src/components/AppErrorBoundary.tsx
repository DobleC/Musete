import { Component, type ErrorInfo, type ReactNode } from "react";
import { TactileButton, WoodInsetWell, WoodShellCard } from "./ui/SurfacePrimitives.js";

export interface AppErrorBoundaryProps {
  readonly children: ReactNode;
}

interface AppErrorBoundaryState {
  readonly errorMessage: string | null;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  public constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = { errorMessage: null };
  }

  public static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return {
      errorMessage:
        error instanceof Error ? error.message : "Error inesperado en la interfaz",
    };
  }

  public override componentDidCatch(_error: unknown, _info: ErrorInfo): void {
    // Error is rendered visibly in fallback UI so WebView never stays blank.
  }

  private readonly handleResetAndReload = async (): Promise<void> => {
    try {
      if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if (typeof caches !== "undefined") {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // Ignore cleanup errors
    }
    window.location.reload();
  };

  public override render(): ReactNode {
    if (this.state.errorMessage !== null) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-wood-950 p-6 text-ivory-100">
          <WoodShellCard className="w-full max-w-lg space-y-4 p-6">
            <h1 className="font-[var(--font-display)] text-xl font-bold text-brass-300">
              No se ha podido cargar la mesa
            </h1>
            <p className="text-sm text-ivory-200">
              Limpia los datos temporales del navegador para volver a entrar con el
              paquete más reciente.
            </p>
            <WoodInsetWell className="p-3 font-mono text-xs text-terracotta-400">
              {this.state.errorMessage}
            </WoodInsetWell>
            <TactileButton
              variant="brass"
              size="lg"
              onClick={() => void this.handleResetAndReload()}
            >
              Limpiar caché y recargar
            </TactileButton>
          </WoodShellCard>
        </div>
      );
    }

    return this.props.children;
  }
}
