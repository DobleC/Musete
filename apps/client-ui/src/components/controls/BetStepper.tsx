import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { TactileButton } from "../ui/SurfacePrimitives.js";

export interface BetStepperProps {
  readonly kind: "ENVIDO" | "REENVIDO";
  readonly initialAmount?: number;
  readonly maxAmount?: number;
  readonly onConfirm: (amount: number) => void;
  readonly onCancel: () => void;
}

const STEP_BTN_CLASS =
  "inline-flex h-11 min-h-[44px] w-11 min-w-[44px] items-center justify-center rounded-[var(--radius-control)] border border-wood-700 bg-wood-800 font-bold text-ivory-100 transition-colors duration-150 hover:bg-wood-700/80 disabled:opacity-40 cursor-pointer";

/**
 * Selector táctil compacto en una sola fila (Volver · − · + · +5 · +10 · Confirmar)
 * con objetivos >= 44x44px, integrado en la barra inferior reducida sin tapar naipes.
 */
export function BetStepper({
  kind,
  initialAmount = 3,
  maxAmount = 40,
  onConfirm,
  onCancel,
}: BetStepperProps) {
  const [amount, setAmount] = useState<number>(() =>
    Math.max(2, Math.min(maxAmount, initialAmount))
  );

  const adjust = (delta: number): void => {
    setAmount((prev) => Math.max(2, Math.min(maxAmount, prev + delta)));
  };

  return (
    <div
      data-testid="bet-stepper"
      className="grid w-full grid-cols-[44px_44px_44px_44px_44px_minmax(0,1fr)] items-center gap-1 tabular-nums sm:gap-1.5"
    >
      <button
        type="button"
        aria-label="Volver"
        title="Volver"
        onClick={onCancel}
        className={`${STEP_BTN_CLASS} text-ivory-200`}
      >
        <ArrowLeft className="h-4 w-4" />
      </button>

      <button
        type="button"
        aria-label="Restar una piedra"
        disabled={amount <= 2}
        onClick={() => adjust(-1)}
        className={`${STEP_BTN_CLASS} text-base`}
      >
        −
      </button>

      <button
        type="button"
        aria-label="Sumar una piedra"
        disabled={amount >= maxAmount}
        onClick={() => adjust(1)}
        className={`${STEP_BTN_CLASS} text-base`}
      >
        +
      </button>

      <button
        type="button"
        aria-label="Fijar 5 piedras"
        onClick={() => setAmount(Math.min(maxAmount, 5))}
        className={`inline-flex h-11 min-h-[44px] w-11 min-w-[44px] items-center justify-center rounded-[var(--radius-control)] border text-xs font-bold transition-colors duration-150 cursor-pointer ${
          amount === 5
            ? "border-brass-400 bg-brass-500/25 text-brass-300"
            : "border-wood-700 bg-wood-800 text-ivory-200 hover:bg-wood-700/80"
        }`}
      >
        +5
      </button>

      <button
        type="button"
        aria-label="Fijar 10 piedras"
        onClick={() => setAmount(Math.min(maxAmount, 10))}
        className={`inline-flex h-11 min-h-[44px] w-11 min-w-[44px] items-center justify-center rounded-[var(--radius-control)] border text-xs font-bold transition-colors duration-150 cursor-pointer ${
          amount === 10
            ? "border-brass-400 bg-brass-500/25 text-brass-300"
            : "border-wood-700 bg-wood-800 text-ivory-200 hover:bg-wood-700/80"
        }`}
      >
        +10
      </button>

      <TactileButton
        variant="brass"
        size="md"
        aria-live="polite"
        onClick={() => onConfirm(amount)}
        className="w-full min-w-[96px] whitespace-nowrap px-2.5 text-xs font-extrabold sm:px-3.5 sm:text-sm"
      >
        {kind === "REENVIDO" ? `Subir +${amount}` : `Envidar ${amount}`}
      </TactileButton>
    </div>
  );
}
