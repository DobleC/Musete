import type {
  GameAction,
  LanceBettingState,
  SeatIndex,
} from "@musete/mus-engine";
import { TactileButton, type TactileButtonSize } from "../ui/SurfacePrimitives.js";

export interface LanceBetControlsProps {
  readonly viewerSeat: SeatIndex;
  readonly currentBetting: LanceBettingState;
  readonly btnSize: TactileButtonSize;
  readonly disabled?: boolean;
  readonly onOpenStepper: (mode: "ENVIDO" | "REENVIDO") => void;
  readonly onDispatchAction: (action: GameAction) => void;
}

export function LanceBetControls({
  viewerSeat,
  currentBetting,
  btnSize,
  disabled = false,
  onOpenStepper,
  onDispatchAction,
}: LanceBetControlsProps) {
  if (currentBetting.status === "NO_BET") {
    return (
      <div className="grid w-full grid-cols-[1fr_1.15fr_44px_1fr] items-center gap-1.5 lg:w-auto lg:flex lg:gap-2">
        <TactileButton
          variant="felt"
          size={btnSize}
          disabled={disabled}
          onClick={() => onDispatchAction({ type: "LANCE_PASO", seat: viewerSeat })}
          className="px-2 text-xs sm:text-sm lg:px-4"
        >
          Paso
        </TactileButton>

        <TactileButton
          variant="brass"
          size={btnSize}
          disabled={disabled}
          onClick={() =>
            onDispatchAction({
              type: "LANCE_ENVIDO",
              seat: viewerSeat,
              amount: 2,
            })
          }
          className="whitespace-nowrap px-2 text-xs sm:text-sm lg:px-4"
        >
          Envido 2
        </TactileButton>

        <TactileButton
          variant="wood"
          size={btnSize}
          disabled={disabled}
          aria-label="Elegir piedras de envite"
          onClick={() => onOpenStepper("ENVIDO")}
          className="px-0 text-xs sm:text-sm lg:px-3"
        >
          +…
        </TactileButton>

        <TactileButton
          variant="terracotta"
          size={btnSize}
          disabled={disabled}
          onClick={() =>
            onDispatchAction({ type: "LANCE_ORDAGO", seat: viewerSeat })
          }
          className="px-2 text-xs sm:text-sm lg:px-4"
        >
          Órdago
        </TactileButton>
      </div>
    );
  }

  if (
    currentBetting.status === "AWAITING_DEFENSE" ||
    currentBetting.status === "AWAITING_ORDAGO_DEFENSE"
  ) {
    const totalIfAccepted =
      currentBetting.previousCommittedBet +
      (typeof currentBetting.currentOffer === "number"
        ? currentBetting.currentOffer
        : 0);

    return (
      <div
        className={
          currentBetting.status === "AWAITING_ORDAGO_DEFENSE"
            ? "grid w-full grid-cols-2 items-center gap-2 lg:w-auto lg:flex"
            : "grid w-full grid-cols-[1fr_1.18fr_0.82fr_0.9fr] items-center gap-1.5 lg:w-auto lg:flex lg:gap-2"
        }
      >
        <TactileButton
          variant="wood"
          size={btnSize}
          disabled={disabled}
          onClick={() =>
            onDispatchAction({ type: "LANCE_NO_QUIERO", seat: viewerSeat })
          }
          className="whitespace-nowrap px-1.5 text-xs lg:px-4 lg:text-sm"
        >
          No quiero
        </TactileButton>

        <TactileButton
          variant="brass"
          size={btnSize}
          disabled={disabled}
          onClick={() =>
            onDispatchAction({ type: "LANCE_QUIERO", seat: viewerSeat })
          }
          className="whitespace-nowrap px-1.5 text-xs lg:px-4 lg:text-sm"
        >
          {currentBetting.status === "AWAITING_ORDAGO_DEFENSE"
            ? "Quiero órdago"
            : `Quiero (${totalIfAccepted})`}
        </TactileButton>

        {currentBetting.status === "AWAITING_DEFENSE" && (
          <>
            <TactileButton
              variant="felt"
              size={btnSize}
              disabled={disabled}
              onClick={() => onOpenStepper("REENVIDO")}
              className="whitespace-nowrap px-1.5 text-xs lg:px-4 lg:text-sm"
            >
              Subir
            </TactileButton>

            <TactileButton
              variant="terracotta"
              size={btnSize}
              disabled={disabled}
              onClick={() =>
                onDispatchAction({ type: "LANCE_ORDAGO", seat: viewerSeat })
              }
              className="whitespace-nowrap px-1.5 text-xs lg:px-4 lg:text-sm"
            >
              Órdago
            </TactileButton>
          </>
        )}
      </div>
    );
  }

  return null;
}
