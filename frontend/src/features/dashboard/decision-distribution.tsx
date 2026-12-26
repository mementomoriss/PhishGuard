import { DECISION_FILL, DECISION_ICONS, DECISION_MARK } from "@/components/ui/icons";
import { SectionHeader } from "@/components/ui/section-header";
import { cx } from "@/lib/cx";
import { DECISIONS, type DecisionCounts } from "@/lib/domain/decision";
import type { DashboardStats } from "@/lib/domain/types";
import { format, formatNumber, formatShare } from "@/lib/format";
import { t } from "@/lib/texts";

interface DecisionDistributionProps {
  stats: DashboardStats;
}

/**
 * Three bars from one baseline, because lengths are easier to compare than the
 * slices of a ring. Every value is printed, so the bars are hidden from screen
 * readers and nothing depends on hovering.
 */
export function DecisionDistribution({ stats }: DecisionDistributionProps) {
  const counts: DecisionCounts = {
    DELIVER: stats.delivered,
    TAG: stats.tagged,
    QUARANTINE: stats.quarantined,
  };
  const sum = stats.delivered + stats.tagged + stats.quarantined;
  // The backend counts emails and decisions in two separate tables.
  const undecided = Math.max(0, stats.total - sum);

  return (
    <section aria-labelledby="distribution-title" className="phone-section">
      <SectionHeader
        id="distribution-title"
        title={t.dashboard.distribution}
        note={format(t.dashboard.distributionScope, { count: sum })}
      />
      {sum === 0 ? (
        <p className="text-muted">{t.dashboard.distributionEmpty}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {DECISIONS.map((decision) => {
            const Icon = DECISION_ICONS[decision];
            const count = counts[decision];
            return (
              <li key={decision}>
                <p className="flex items-center gap-1.5 pb-1.5 tiny:flex-wrap">
                  <Icon aria-hidden className={cx("size-4 shrink-0", DECISION_MARK[decision])} />
                  {t.decision[decision]}
                  <span className="ml-auto font-medium tabular-nums">{formatNumber(count)}</span>
                  <span className="w-[5ch] text-right text-muted tabular-nums">
                    {formatShare(count, sum)}
                  </span>
                </p>
                <svg aria-hidden className="block h-2 w-full" shapeRendering="crispEdges">
                  <rect width="100%" height="100%" className="fill-track" />
                  <rect
                    width={`${(count / sum) * 100}%`}
                    height="100%"
                    className={DECISION_FILL[decision]}
                  />
                </svg>
              </li>
            );
          })}
        </ul>
      )}
      {undecided > 0 && (
        <p className="pt-3 text-label text-muted">
          {format(t.dashboard.distributionGap, { count: undecided })}
        </p>
      )}
    </section>
  );
}
