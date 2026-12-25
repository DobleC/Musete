import { ReglamentoBookIcon } from "../icons/MusIcons.js";
import { resolveCardAssetUrl } from "../../presentation/card-asset-preloader.js";
import { TactileButton, WoodShellCard } from "../ui/SurfacePrimitives.js";

export interface HomeHeaderMastheadProps {
  readonly onOpenRulesManual: () => void;
}

export function HomeHeaderMasthead({
  onOpenRulesManual,
}: HomeHeaderMastheadProps) {
  return (
    <WoodShellCard
      as="header"
      className="flex h-full items-center gap-3.5 p-3.5 sm:p-4"
    >
      <div className="relative shrink-0 rounded-[var(--radius-control)] border border-brass-400/35 bg-felt-800 p-1 shadow-[var(--shadow-card)]">
        <img
          src={resolveCardAssetUrl("oros_1")}
          alt="Pito de Oros de la baraja española"
          className="block h-20 w-auto rounded-[var(--radius-tight)]"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col items-start justify-center gap-2">
        <h1 className="font-[var(--font-display)] text-[clamp(1.6rem,4vw,2.1rem)] font-bold leading-none tracking-[-0.02em] text-ivory-100">
          Musete
        </h1>

        <TactileButton
          variant="wood"
          size="md"
          onClick={onOpenRulesManual}
          className="w-full sm:w-auto"
        >
          <ReglamentoBookIcon size={18} className="text-brass-400" />
          <span>Reglamento</span>
        </TactileButton>
      </div>
    </WoodShellCard>
  );
}
