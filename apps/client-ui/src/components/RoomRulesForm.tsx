import type { RoomRulesConfig } from "@musete/mus-engine";
import { BarajaIcon, PiedraIcon } from "./icons/MusIcons.js";
import { OptionalCastizoRulesSection } from "./OptionalCastizoRulesSection.js";
import {
  StatusPlate,
  TactileButton,
  WoodSurfacePanel,
} from "./ui/SurfacePrimitives.js";

export interface RoomRulesFormProps {
  readonly rules: RoomRulesConfig;
  readonly canEdit: boolean;
  readonly onUpdateRules: (partial: Partial<RoomRulesConfig>) => void;
}

export function RoomRulesForm({
  rules,
  canEdit,
  onUpdateRules,
}: RoomRulesFormProps) {
  return (
    <WoodSurfacePanel as="section" className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-wood-700/70 pb-3">
        <div className="flex items-center gap-2">
          <PiedraIcon size={20} className="text-brass-400" />
          <h2 className="font-[var(--font-display)] text-lg font-bold text-ivory-100">
            Reglamento de la mesa
          </h2>
        </div>
        {!canEdit && (
          <StatusPlate tone="neutral">Fijado por el anfitrión</StatusPlate>
        )}
      </div>

      <div className="mt-4 divide-y divide-wood-700/60">
        <div className="grid grid-cols-1 gap-3 pb-4 sm:grid-cols-12 sm:items-center">
          <div className="sm:col-span-6">
            <div className="flex items-center gap-1.5 text-sm font-bold text-ivory-100">
              <BarajaIcon size={16} className="text-brass-300" />
              <span>Modalidad de baraja</span>
            </div>
            <p className="mt-0.5 text-xs text-ivory-300">
              En 8 Reyes (Cerdos), los 3 valen como reyes y los 2 como pitos.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:col-span-6">
            <TactileButton
              variant={rules.deckMode === "8_REYES" ? "brass" : "wood"}
              size="md"
              disabled={!canEdit}
              onClick={() => onUpdateRules({ deckMode: "8_REYES" })}
            >
              8 Reyes
            </TactileButton>
            <TactileButton
              variant={rules.deckMode === "4_REYES" ? "brass" : "wood"}
              size="md"
              disabled={!canEdit}
              onClick={() => onUpdateRules({ deckMode: "4_REYES" })}
            >
              4 Reyes
            </TactileButton>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 py-4 sm:grid-cols-12 sm:items-center">
          <div className="sm:col-span-6">
            <div className="text-sm font-bold text-ivory-100">
              Tanteo por cada juego
            </div>
            <p className="mt-0.5 text-xs text-ivory-300 tabular-nums">
              Cada 5 piedras forman 1 amarraco en la cuenta del juego.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:col-span-6">
            <TactileButton
              variant={rules.targetScore === 40 ? "brass" : "wood"}
              size="md"
              disabled={!canEdit}
              onClick={() => onUpdateRules({ targetScore: 40 })}
              className="tabular-nums"
            >
              40 piedras
            </TactileButton>
            <TactileButton
              variant={rules.targetScore === 30 ? "brass" : "wood"}
              size="md"
              disabled={!canEdit}
              onClick={() => onUpdateRules({ targetScore: 30 })}
              className="tabular-nums"
            >
              30 piedras
            </TactileButton>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 py-4 sm:grid-cols-12 sm:items-center">
          <div className="sm:col-span-6">
            <div className="text-sm font-bold text-ivory-100">
              Duración de la vaca
            </div>
            <p className="mt-0.5 text-xs text-ivory-300 tabular-nums">
              Se lleva la vaca quien gane 2 juegos (mejor de 3) o 3 juegos (mejor de 5).
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:col-span-6">
            <TactileButton
              variant={rules.gamesPerVaca === 3 ? "brass" : "wood"}
              size="md"
              disabled={!canEdit}
              onClick={() => onUpdateRules({ gamesPerVaca: 3 })}
              className="tabular-nums"
            >
              Mejor de 3
            </TactileButton>
            <TactileButton
              variant={rules.gamesPerVaca === 5 ? "brass" : "wood"}
              size="md"
              disabled={!canEdit}
              onClick={() => onUpdateRules({ gamesPerVaca: 5 })}
              className="tabular-nums"
            >
              Mejor de 5
            </TactileButton>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 py-4 sm:grid-cols-12 sm:items-center">
          <div className="sm:col-span-6">
            <div className="text-sm font-bold text-ivory-100">
              Señas entre compañeros
            </div>
            <p className="mt-0.5 text-xs text-ivory-300">
              En mesa presencial las señas se pasan cara a cara; el modo táctil permite enviarlas y cazarlas en pantalla.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:col-span-6">
            <TactileButton
              variant={
                rules.signalsMode === "PRESENCIAL_FISICO" ? "brass" : "wood"
              }
              size="md"
              disabled={!canEdit}
              onClick={() =>
                onUpdateRules({ signalsMode: "PRESENCIAL_FISICO" })
              }
            >
              Presenciales
            </TactileButton>
            <TactileButton
              variant={
                rules.signalsMode === "DIGITAL_TACTIL" ? "brass" : "wood"
              }
              size="md"
              disabled={!canEdit}
              onClick={() => onUpdateRules({ signalsMode: "DIGITAL_TACTIL" })}
            >
              Táctiles
            </TactileButton>
          </div>
        </div>

        <OptionalCastizoRulesSection
          rules={rules}
          canEdit={canEdit}
          onUpdateRules={onUpdateRules}
        />
      </div>
    </WoodSurfacePanel>
  );
}
