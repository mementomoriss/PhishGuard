import type { Decision } from "@/lib/domain/decision";
import { cx } from "@/lib/cx";
import { t } from "@/lib/texts";
import { DECISION_ICONS, DECISION_TEXT, DECISION_TINT } from "./icons";

interface DecisionBadgeProps {
  decision: Decision | null;
  /** Without its colour, for an email that was released from quarantine. */
  isNeutral?: boolean;
}

export function DecisionBadge({ decision, isNeutral = false }: DecisionBadgeProps) {
  if (!decision) return <span className="text-label text-muted">{t.decision.unknown}</span>;

  const Icon = DECISION_ICONS[decision];
  return (
    <span
      className={cx(
        "inline-flex h-6 items-center gap-1.5 rounded-chip px-2 text-label font-medium whitespace-nowrap",
        isNeutral ? "bg-selected text-text" : cx(DECISION_TINT[decision], DECISION_TEXT[decision]),
      )}
    >
      <Icon aria-hidden className="size-3.5 shrink-0" strokeWidth={2.25} />
      {t.decision[decision]}
    </span>
  );
}
