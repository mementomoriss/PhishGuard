import { DECISION_FILL } from "@/components/ui/icons";
import { SectionHeader } from "@/components/ui/section-header";
import {
  BAND_RANGES,
  bandForScore,
  DECISIONS,
  SCORE_MAX,
  type Decision,
} from "@/lib/domain/decision";
import { cx } from "@/lib/cx";
import type { StoredEmail } from "@/lib/domain/types";
import { format, formatNumber } from "@/lib/format";
import { t } from "@/lib/texts";

const BIN_SIZE = 10;
const BIN_COUNT = SCORE_MAX / BIN_SIZE;

interface Bin {
  from: number;
  to: number;
  count: number;
  band: Decision;
}

export function binScores(scores: readonly number[]): Bin[] {
  const bins: Bin[] = Array.from({ length: BIN_COUNT }, (_, index) => {
    const from = index * BIN_SIZE;
    const isLast = index === BIN_COUNT - 1;
    return {
      from,
      to: isLast ? SCORE_MAX : from + BIN_SIZE - 1,
      count: 0,
      band: bandForScore(from),
    };
  });
  for (const score of scores) {
    const bin = bins[Math.min(Math.floor(score / BIN_SIZE), BIN_COUNT - 1)];
    if (bin) bin.count += 1;
  }
  return bins;
}

interface ScoreHistogramProps {
  emails: readonly StoredEmail[];
  /** Over all stored emails, not only these. Null when it could not be loaded. */
  average: number | null;
}

/**
 * How the recent scores spread, on the same 3-4-3 grouping as the risk scale. It
 * shows what three totals cannot: whether emails sit close to a threshold.
 */
export function ScoreHistogram({ emails, average }: ScoreHistogramProps) {
  const scores = emails.flatMap(({ riskScore }) => (riskScore === null ? [] : [riskScore]));
  const bins = binScores(scores);
  const highest = Math.max(...bins.map((bin) => bin.count));

  return (
    <section aria-labelledby="scores-title" className="phone-section">
      <SectionHeader
        id="scores-title"
        title={t.dashboard.scores}
        note={format(t.dashboard.recentScope, { count: emails.length })}
      />
      {scores.length === 0 ? (
        <p className="text-muted">{t.dashboard.scoresEmpty}</p>
      ) : (
        <>
          <div aria-hidden className="flex items-end gap-2.5 tiny:gap-1.5">
            {DECISIONS.map((band) => {
              const bandBins = bins.filter((bin) => bin.band === band);
              const { from, to } = BAND_RANGES[band];
              return (
                <div
                  key={band}
                  className={cx("min-w-0", bandBins.length === 4 ? "flex-4" : "flex-3")}
                >
                  {/* The number above the highest bar stands in the padding. */}
                  <div className="flex gap-0.5 pt-5">
                    {bandBins.map((bin) => (
                      <div
                        key={bin.from}
                        className="flex h-18 min-w-0 flex-1 flex-col justify-end *:shrink-0 max-md:h-24"
                      >
                        <p className="flex justify-center text-label tabular-nums tiny:text-caption">
                          {bin.count > 0 && formatNumber(bin.count)}
                        </p>
                        <svg
                          width="100%"
                          height={bin.count === 0 ? 2 : `${(bin.count / highest) * 100}%`}
                          className={
                            bin.count === 0 ? "fill-track" : cx("min-h-1.5", DECISION_FILL[band])
                          }
                          shapeRendering="crispEdges"
                        >
                          <rect width="100%" height="100%" />
                        </svg>
                      </div>
                    ))}
                  </div>
                  <p className="pt-1.5 text-center text-caption text-muted tabular-nums">
                    {from}–{to}
                  </p>
                </div>
              );
            })}
          </div>
          <div className="sr-only">
            <table>
              <caption>{t.dashboard.scoresAxis}</caption>
              <thead>
                <tr>
                  <th scope="col">{t.dashboard.scoresRange}</th>
                  <th scope="col">{t.dashboard.scoresCount}</th>
                </tr>
              </thead>
              <tbody>
                {bins.map((bin) => (
                  <tr key={bin.from}>
                    <th scope="row">
                      {bin.from}–{bin.to}
                    </th>
                    <td>{bin.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {average !== null && (
        <p className="pt-3 text-label text-muted">
          {format(t.dashboard.average, {
            score: formatNumber(average, { maximumFractionDigits: 1 }),
          })}
        </p>
      )}
    </section>
  );
}
