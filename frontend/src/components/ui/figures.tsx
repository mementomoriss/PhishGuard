import type { Decision } from "@/lib/domain/decision";
import { DECISION_ICONS, DECISION_MARK } from "./icons";

export interface Figure {
  label: string;
  value: string;
  /** What the number covers. */
  note: string;
  /** Adds the decision's icon. */
  decision?: Decision;
}

/**
 * A row of plain numbers. No trend is shown, because the API reports none. A phone has
 * <Tiles> instead.
 */
export function Figures({ label, figures }: { label: string; figures: readonly Figure[] }) {
  return (
    <section aria-label={label} className="max-md:hidden">
      {/* One-pixel gaps over a line-coloured ground draw the dividing rules. */}
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-panel border border-line bg-line lg:grid-cols-4">
        {figures.map(({ label: name, value, note, decision }) => {
          const Icon = decision && DECISION_ICONS[decision];
          return (
            // Label, number and note share their lines with the neighbouring figures.
            <div
              key={name}
              className="row-span-3 grid grid-rows-subgrid gap-y-0 bg-surface px-cell py-4"
            >
              <dt className="flex items-start gap-1.5 text-label text-muted">
                {Icon && (
                  <Icon
                    aria-hidden
                    className={`mt-0.5 size-4 shrink-0 ${DECISION_MARK[decision]}`}
                  />
                )}
                {name}
              </dt>
              <dd className="pt-1 text-figure font-semibold">{value}</dd>
              <dd className="text-caption text-muted">{note}</dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
