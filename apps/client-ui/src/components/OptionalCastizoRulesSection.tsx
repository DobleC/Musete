import type { RoomRulesConfig } from "@musete/mus-engine";
import { TactileButton } from "./ui/SurfacePrimitives.js";

export interface OptionalCastizoRulesSectionProps {
  readonly rules: RoomRulesConfig;
  readonly canEdit: boolean;
  readonly onUpdateRules: (partial: Partial<RoomRulesConfig>) => void;
}

interface CastizoRuleToggleItem {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly enabled: boolean;
  readonly onChange: (next: boolean) => void;
}

/**
 * Selectores táctiles (>= 44px) de variantes tradicionales opcionales en sala:
 * Mus corrido y sin señas, La Rebonita (Real verdadera) y El Perete (Mus forzado).
 */
export function OptionalCastizoRulesSection({
  rules,
  canEdit,
  onUpdateRules,
}: OptionalCastizoRulesSectionProps) {
  const items: readonly CastizoRuleToggleItem[] = [
    {
      slug: "mus-corrido",
      title: "Mus corrido y sin señas",
      description:
        "En la primera mano de cada vaca el mazo corre sin Mano fija y sin señas hasta cortar.",
      enabled: rules.enableMusCorridoFirstHand,
      onChange: (next) => onUpdateRules({ enableMusCorridoFirstHand: next }),
    },
    {
      slug: "la-rebonita",
      title: "La Rebonita (Real verdadera)",
      description:
        "Tres sietes (Bastos, Espadas y Copas) más Sota de Oros (31) gana a cualquier otro 31.",
      enabled: rules.enableLaReal,
      onChange: (next) => onUpdateRules({ enableLaReal: next }),
    },
    {
      slug: "el-perete",
      title: "El Perete (Mus forzado)",
      description:
        "Quien recibe 4, 5, 6 y 7 canta «¡Perete!» y habla antes que nadie: si se da Mus, el Mus es obligatorio aunque otros no tiren ninguna carta.",
      enabled: rules.enablePerete,
      onChange: (next) => onUpdateRules({ enablePerete: next }),
    },
  ];

  return (
    <div
      data-testid="optional-castizo-rules"
      className="divide-y divide-wood-700/60 border-t border-wood-700/60"
    >
      {items.map((item) => (
        <div
          key={item.slug}
          data-testid={`rule-row-${item.slug}`}
          className="grid grid-cols-1 gap-3 py-4 last:pb-0 sm:grid-cols-12 sm:items-center"
        >
          <div className="sm:col-span-6">
            <div className="text-sm font-bold text-ivory-100">{item.title}</div>
            <p className="mt-0.5 text-xs leading-relaxed text-ivory-300 tabular-nums">
              {item.description}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:col-span-6">
            <TactileButton
              data-testid={`toggle-${item.slug}-on`}
              aria-label={`Activar ${item.title}`}
              aria-pressed={item.enabled}
              variant={item.enabled ? "brass" : "wood"}
              size="md"
              disabled={!canEdit}
              onClick={() => item.onChange(true)}
            >
              Activa
            </TactileButton>
            <TactileButton
              data-testid={`toggle-${item.slug}-off`}
              aria-label={`Desactivar ${item.title}`}
              aria-pressed={!item.enabled}
              variant={!item.enabled ? "brass" : "wood"}
              size="md"
              disabled={!canEdit}
              onClick={() => item.onChange(false)}
            >
              Desactivada
            </TactileButton>
          </div>
        </div>
      ))}
    </div>
  );
}
