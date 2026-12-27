import type { ReactNode } from "react";
import { DECISION_ICONS, DECISION_TEXT, DECISION_TINT } from "@/components/ui/icons";
import { RiskRing } from "@/components/ui/risk-ring";
import { BandLabels, RiskScale } from "@/components/ui/risk-ticks";
import { useFocusOnMount } from "@/components/ui/use-focus-on-mount";
import { isRiskSignal } from "@/features/emails/reason-text";
import { cx } from "@/lib/cx";
import { bandForScore, isReleased, SCORE_MAX } from "@/lib/domain/decision";
import type { Analysis } from "@/lib/domain/types";
import { format } from "@/lib/format";
import { t } from "@/lib/texts";

function summaryFor(analysis: Analysis): string {
  const { decision, reasons } = analysis;
  if (decision !== "DELIVER") return t.result.verdict[decision].summary;
  const { released, unknown, clean, noted } = t.result.verdict.DELIVER;
  if (isReleased(analysis)) return released;
  if (!reasons) return unknown;
  return reasons.some(isRiskSignal) ? noted : clean;
}

interface VerdictProps {
  analysis: Analysis;
  actions: ReactNode;
}

/**
 * The answer, readable in one look: shape, word, colour, then the score. On a phone the
 * score comes first, in a large ring like the ones in the lists, and everything else stands
 * below it. If the phone lies on its side, the ring stands at the left.
 */
export function Verdict({ analysis, actions }: VerdictProps) {
  const { decision, riskScore } = analysis;
  // Keyboard and screen reader users start at the answer.
  const heading = useFocusOnMount<HTMLHeadingElement>();
  const Icon = DECISION_ICONS[decision];
  // Green would vouch for an email that the checks found dangerous.
  const isNeutral = isReleased(analysis);
  const color = isNeutral ? "text-text" : DECISION_TEXT[decision];

  return (
    <section
      aria-labelledby="verdict-title"
      className={cx(
        "rounded-panel p-6 max-md:px-3 max-md:pt-5 max-md:pb-3 max-md:short:pt-3",
        isNeutral ? "bg-canvas" : DECISION_TINT[decision],
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 pb-5 max-md:grid max-md:grid-cols-[minmax(0,1fr)] max-md:justify-items-center max-md:gap-y-3.5 max-md:pb-0 max-md:short:grid-cols-[auto_minmax(0,1fr)] max-md:short:items-center max-md:short:gap-x-5">
        <div className="flex min-w-0 flex-1 basis-72 gap-3 max-md:contents">
          <Icon
            aria-hidden
            className={cx("mt-1 size-8 shrink-0 max-md:hidden", color)}
            strokeWidth={2}
          />
          <div className="min-w-0 max-md:contents">
            <div className="min-w-0 max-md:text-center max-md:short:justify-self-start max-md:short:text-left">
              <h2
                id="verdict-title"
                ref={heading}
                tabIndex={-1}
                className={cx(
                  "text-verdict font-semibold max-md:font-bold tiny:text-section",
                  color,
                )}
              >
                <span className="sr-only">{t.decision.label}: </span>
                <Icon
                  aria-hidden
                  className="-mt-0.5 mr-1.5 inline size-5 md:hidden"
                  strokeWidth={2.25}
                />
                {t.result.verdict[decision].title}
              </h2>
              <p className="max-w-prose text-section max-md:pt-1 max-md:text-body">
                {summaryFor(analysis)}
              </p>
            </div>
            {actions && (
              // White on a phone, because a filled button would drown in the colour around it.
              <div className="flex flex-wrap gap-2 pt-4 max-md:grid max-md:w-full max-md:grid-cols-2 max-md:pt-0 tiny:grid-cols-1 max-md:*:bg-surface max-md:short:col-span-2">
                {actions}
              </div>
            )}
          </div>
        </div>
        {/* After the heading, where a screen reader starts. It is only seen before it. */}
        <div className="max-md:order-first md:hidden">
          <RiskRing score={riskScore} size="large" />
        </div>
        <p className="text-right max-md:hidden">
          <span className="block text-label text-muted">{t.score.label}</span>
          <span className="text-verdict font-semibold">{riskScore}</span>{" "}
          <span className="text-muted">{format(t.score.outOf, { max: SCORE_MAX })}</span>
        </p>
      </div>
      <div className="max-md:hidden">
        <RiskScale score={riskScore} />
        <BandLabels current={bandForScore(riskScore)} />
      </div>
    </section>
  );
}
