import { bandForScore, SCORE_MAX } from "@/lib/domain/decision";
import { cx } from "@/lib/cx";
import { t } from "@/lib/texts";
import { DECISION_STROKE } from "./icons";

/**
 * The risk scale bent into a ring, like the G of the logo: ten segments from the top
 * around to the right, with wider gaps where the backend's decision changes (0, 30
 * and 70). On a phone it carries the score where larger screens have a number and ticks.
 */
const SEGMENTS = 10;
const STEP = SCORE_MAX / SEGMENTS;
/** In degrees. */
const GAP = 7;
const BAND_GAP = 16;

const startsBand = (index: number) =>
  index === 0 || bandForScore(index * STEP) !== bandForScore((index - 1) * STEP);
/** What lies in front of each segment. */
const GAPS: readonly number[] = Array.from({ length: SEGMENTS }, (_, index) =>
  startsBand(index) ? BAND_GAP : GAP,
);
const LENGTH = (360 - GAPS.reduce((sum, gap) => sum + gap, 0)) / SEGMENTS;
/** Half of the first gap stands on either side of the top. */
const STARTS = GAPS.map((_, index) => {
  const before = GAPS.slice(1, index + 1).reduce((sum, gap) => sum + gap, 0);
  return BAND_GAP / 2 + before + index * LENGTH;
});

/** The segments from one to another as a pattern of dashes, on a circle of 360 units. */
function dashes(from: number, to: number): string {
  const pattern = [0, STARTS[from] ?? 0];
  for (let index = from; index < to; index += 1) {
    const end = (STARTS[index] ?? 0) + LENGTH;
    const next = index + 1 < to ? (STARTS[index + 1] ?? 360) : 360;
    pattern.push(LENGTH, next - end);
  }
  return pattern.map((value) => Number(value.toFixed(2))).join(" ");
}

/** One pattern for each number of lit segments. */
const LIT = Array.from({ length: SEGMENTS + 1 }, (_, count) => dashes(0, count));
const UNLIT = Array.from({ length: SEGMENTS + 1 }, (_, count) => dashes(count, SEGMENTS));

interface RiskRingProps {
  score: number | null;
  /** `large` is the first thing on the page of one email. */
  size?: "row" | "large";
}

/** The colour is that of the score's band, so an email released from quarantine keeps it. */
export function RiskRing({ score, size = "row" }: RiskRingProps) {
  const lit = score === null ? 0 : Math.ceil(score / STEP);
  const isLarge = size === "large";
  const circle = {
    cx: 22,
    cy: 22,
    r: isLarge ? 20.25 : 19.75,
    pathLength: 360,
    transform: "rotate(-90 22 22)",
  };
  return (
    <span
      className={cx(
        "relative grid shrink-0 place-items-center",
        // On a phone that lies on its side the decision stands next to it.
        isLarge ? "size-24 short:size-20" : "size-10",
      )}
    >
      <svg
        aria-hidden
        viewBox="0 0 44 44"
        className="absolute inset-0 size-full fill-none"
        strokeWidth={isLarge ? 3.25 : 3.75}
      >
        {lit < SEGMENTS && (
          <circle
            {...circle}
            // The large one stands on the colour of the decision.
            className={isLarge ? "stroke-text/15" : "stroke-track"}
            strokeDasharray={UNLIT[lit]}
          />
        )}
        {score !== null && lit > 0 && (
          <circle
            {...circle}
            className={DECISION_STROKE[bandForScore(score)]}
            strokeDasharray={LIT[lit]}
          />
        )}
      </svg>
      <span
        className={cx(
          "tabular-nums",
          isLarge ? "text-score font-bold short:text-figure" : "text-label font-semibold",
        )}
      >
        <span className="sr-only">{t.score.label}: </span>
        {score ?? (
          <>
            <span aria-hidden>–</span>
            <span className="sr-only">{t.common.notProvided}</span>
          </>
        )}
      </span>
    </span>
  );
}
