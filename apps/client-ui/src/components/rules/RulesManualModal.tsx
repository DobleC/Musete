import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { ReglamentoBookIcon } from "../icons/MusIcons.js";
import { SpanishCard } from "../table/SpanishCard.js";
import { IvoryPaperSheet, TactileButton, WoodShellCard } from "../ui/SurfacePrimitives.js";
import { RULES_CHAPTERS } from "./rules-manual-content.js";

export interface RulesManualModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly initialChapterId?: string | undefined;
}

/**
 * Manual editorial interactivo del reglamento del Mus sobre bastidor de nogal
 * y pliego de papel naipe. Accesible desde Inicio, Sala de Espera y Mesa Activa.
 */
export function RulesManualModal({ isOpen, onClose, initialChapterId }: RulesManualModalProps) {
  const [chapterIdx, setChapterIdx] = useState(0);
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen || !initialChapterId) return;
    const found = RULES_CHAPTERS.findIndex((c) => c.id === initialChapterId);
    if (found >= 0) setChapterIdx(found);
  }, [isOpen, initialChapterId]);

  useEffect(() => {
    if (!isOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const onKeyDown = (ev: KeyboardEvent): void => {
      if (ev.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [isOpen, onClose]);

  const selectChapter = (nextIdx: number): void => {
    setChapterIdx(Math.max(0, Math.min(RULES_CHAPTERS.length - 1, nextIdx)));
    if (bodyScrollRef.current) bodyScrollRef.current.scrollTop = 0;
  };

  if (!isOpen) return null;

  const chapter = RULES_CHAPTERS[chapterIdx] ?? RULES_CHAPTERS[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-manual-title"
      data-testid="rules-manual-modal"
      onClick={onClose}
      className="safe-modal-overlay fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-wood-950/88 sm:p-4"
    >
      <div
        onClick={(ev) => ev.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-2xl min-w-0 flex-col"
      >
        <WoodShellCard
          as="div"
          className="flex max-h-[90dvh] w-full min-w-0 flex-col overflow-hidden shadow-[var(--shadow-card-lifted)]"
        >
          {/* Cabecera fija en nogal */}
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-wood-700/80 bg-wood-900 px-4 py-2.5 sm:px-5 sm:py-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <ReglamentoBookIcon size={22} className="shrink-0 text-brass-400" />
              <div className="min-w-0">
                <h2
                  id="rules-manual-title"
                  className="truncate font-display text-[clamp(1.1rem,2.8vw,1.35rem)] font-bold leading-tight text-ivory-100"
                >
                  Reglamento del Mus
                </h2>
              </div>
            </div>

            <TactileButton
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Cerrar reglamento"
              className="shrink-0"
            >
              <X className="h-4 w-4" />
            </TactileButton>
          </header>

          {/* Índice de capítulos táctil (>= 44x44px, cero rounded-full, sin desborde de página) */}
          <nav
            aria-label="Capítulos del reglamento"
            className="flex w-full min-w-0 shrink-0 items-center gap-2 overflow-x-auto border-b border-wood-700/80 bg-wood-900/95 px-4 py-2 sm:px-5"
          >
            {RULES_CHAPTERS.map((item, idx) => {
              const isActive = idx === chapterIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`rules-chapter-tab-${item.id}`}
                  aria-current={isActive ? "step" : undefined}
                  onClick={() => selectChapter(idx)}
                  className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-1.5 rounded-[var(--radius-control)] border px-3 py-2 text-xs leading-none tabular-nums transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? "border-brass-400/80 bg-brass-500 font-bold text-ink-950 shadow-[0_2px_5px_rgba(10,7,5,0.35)]"
                      : "border-wood-700 bg-wood-800 font-semibold text-ivory-200 hover:bg-wood-700/80 hover:text-ivory-100"
                  }`}
                >
                  <span className="font-mono">{idx + 1}.</span>
                  <span>{item.shortTitle}</span>
                </button>
              );
            })}
          </nav>

          {/* Cuerpo editorial desplazable sobre papel naipe */}
          <div ref={bodyScrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 py-3 sm:px-5 sm:py-4">
            <IvoryPaperSheet as="article" className="space-y-4 p-4 sm:p-5">
              <div>
                <div className="font-mono text-xs font-semibold text-ink-700 tabular-nums">
                  Capítulo {chapterIdx + 1} de {RULES_CHAPTERS.length}
                </div>
                <h3 className="mt-0.5 font-display text-[clamp(1.15rem,2.6vw,1.4rem)] font-bold leading-snug text-ink-950">
                  {chapter.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-700">{chapter.lead}</p>
              </div>

              {chapter.exampleCards && chapter.exampleCards.length > 0 && (
                <div
                  aria-label="Naipes de ejemplo"
                  className="rounded-[var(--radius-inset)] border border-wood-700/80 bg-felt-800 px-3 py-3 text-ivory-100"
                >
                  <div className="flex flex-wrap items-start justify-center gap-3 sm:gap-4">
                    {chapter.exampleCards.map((card) => (
                      <div key={card.cardId} className="flex flex-col items-center gap-1">
                        <SpanishCard
                          cardId={card.cardId}
                          size="xs"
                          disabled
                          testId={`rules-card-${card.cardId}`}
                        />
                        <span className="text-center text-[11px] font-semibold text-ivory-200 tabular-nums">
                          {card.caption}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="divide-y divide-ink-700/15 border-t border-ink-700/15">
                {chapter.sections.map((section) => (
                  <section key={section.heading} className="py-3.5 last:pb-0">
                    <h4 className="font-display text-[15px] font-bold text-ink-950">
                      {section.heading}
                    </h4>
                    <p className="mt-1 text-sm leading-relaxed text-ink-950/90">{section.body}</p>
                    {section.bullets && (
                      <ul className="mt-2 space-y-1.5">
                        {section.bullets.map((bullet) => (
                          <li
                            key={bullet}
                            className="flex items-start gap-2 text-xs leading-relaxed text-ink-700 sm:text-sm"
                          >
                            <span
                              aria-hidden="true"
                              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-[1px] bg-ink-700"
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                ))}
              </div>

              {chapter.signalsTable && (
                <div
                  aria-label="Catálogo de señas tradicionales"
                  className="divide-y divide-ink-700/15 rounded-[var(--radius-inset)] border border-ink-700/20 bg-ivory-200/45"
                >
                  {chapter.signalsTable.map((sig) => (
                    <div
                      key={sig.name}
                      className="flex flex-col gap-0.5 px-3.5 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3"
                    >
                      <div className="min-w-0">
                        <span className="text-sm font-bold text-ink-950 tabular-nums">{sig.name}</span>
                        <span className="ml-2 text-xs text-ink-700">({sig.meaning})</span>
                      </div>
                      <span className="text-xs font-semibold text-ink-950 sm:shrink-0 sm:text-right">
                        {sig.gesture}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {chapter.glossaryTable && (
                <div
                  aria-label="Glosario castizo del Mus"
                  className="divide-y divide-ink-700/15 rounded-[var(--radius-inset)] border border-ink-700/20 bg-ivory-200/45"
                >
                  {chapter.glossaryTable.map((entry) => (
                    <div key={entry.term} className="space-y-0.5 px-3.5 py-2.5">
                      <div className="flex flex-col gap-0.5 sm:landscape:flex-row sm:landscape:flex-wrap sm:landscape:items-baseline sm:landscape:justify-between sm:landscape:gap-x-3">
                        <span className="font-display text-sm font-bold text-ink-950">
                          {entry.term}
                        </span>
                        <span className="text-xs font-semibold text-ink-700 tabular-nums">
                          {entry.composition}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-ink-950/90">
                        {entry.meaning}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {chapter.callout && (
                <div className="border-t border-ink-700/15 pt-3.5">
                  <div className="rounded-[var(--radius-inset)] border border-ink-700/25 bg-ivory-200/65 px-3.5 py-2.5 text-xs leading-relaxed font-medium text-ink-950">
                    {chapter.callout}
                  </div>
                </div>
              )}
            </IvoryPaperSheet>
          </div>

          {/* Pie fijo con navegación entre capítulos y cierre */}
          <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-wood-700/80 bg-wood-900 px-3.5 py-2.5 sm:px-5 sm:py-3">
            <div className="flex items-center gap-2">
              <TactileButton
                variant="wood"
                size="md"
                disabled={chapterIdx === 0}
                onClick={() => selectChapter(chapterIdx - 1)}
                aria-label="Capítulo anterior"
                className="px-3 text-xs sm:text-sm"
              >
                Anterior
              </TactileButton>
              <TactileButton
                variant="felt"
                size="md"
                disabled={chapterIdx === RULES_CHAPTERS.length - 1}
                onClick={() => selectChapter(chapterIdx + 1)}
                aria-label="Capítulo siguiente"
                className="px-3 text-xs sm:text-sm"
              >
                Siguiente
              </TactileButton>
            </div>

            <TactileButton variant="brass" size="md" onClick={onClose} className="px-3.5 text-xs sm:text-sm">
              Cerrar
            </TactileButton>
          </footer>
        </WoodShellCard>
      </div>
    </div>
  );
}
