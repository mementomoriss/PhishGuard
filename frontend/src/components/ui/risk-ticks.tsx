import {
  BAND_RANGES,
  bandForScore,
  DECISIONS,
  SCORE_MAX,
  type Decision,
} from "@/lib/domain/decision";
import { cx } from "@/lib/cx";
import { t } from "@/lib/texts";
import { DECISION_FILL } from "./icons";

/**
 * The risk scale, PhishGuard's one recurring graphic: a row of ticks like the
 * routing code printed on an envelope, with gaps where the backend's decision
 * changes (30 and 70). The gaps make the bands readable without colour.
 */
interface Tick {
  x: number;
  /** The score at which this tick starts. */
  from: number;
}

function layOutTicks(count: number, tickWidth: number, gap: number, bandGap: number) {
  const step = SCORE_MAX / count;
  const ticks: Tick[] = [];
  let x = 0;
  for (let index = 0; index < count; index += 1) {
    const from = index * step;
    if (index > 0) {
      const startsBand = bandForScore(from) !== bandForScore(from - step);
      x += tickWidth + gap + (startsBand ? bandGap : 0);
    }
    ticks.push({ x, from });
  }
  return { ticks, width: x + tickWidth };
}

const METER = { ...layOutTicks(10, 3, 2, 2), tickWidth: 3, height: 14 };

/**
 * Ten ticks for a table row. The score is always printed next to it. The colour
 * is that of the score's band, so an email released from quarantine keeps it.
 */
export function RiskMeter({ score }: { score: number }) {
  const fill = DECISION_FILL[bandForScore(score)];
  return (
    <svg
      aria-hidden
      width={METER.width}
      height={METER.height}
      className="shrink-0"
      shapeRendering="crispEdges"
    >
      {METER.ticks.map((tick) => (
        <rect
          key={tick.from}
          x={tick.x}
          width={METER.tickWidth}
          height={METER.height}
          className={score > tick.from ? fill : "fill-track"}
        />
      ))}
    </svg>
  );
}

/** One tick for each point. */
const SCALE = { ...layOutTicks(100, 4, 6, 17), tickWidth: 4, height: 40 };
/** One for every two points, where there is less room. Both fit the labels below them. */
const KEY_SCALE = { ...layOutTicks(50, 5, 5, 6), tickWidth: 5, height: 40 };

/**
 * The result of one analysis across the full width. The tick at the score itself is
 * lit too, so a score of 70 reaches into the last band. A phone has a `RiskRing`.
 */
export function RiskScale({ score }: { score: number }) {
  const { ticks, tickWidth, width, height } = SCALE;
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="block h-9 w-full"
    >
      <g className="fill-text/15">
        {ticks.map((tick) => (
          <rect key={tick.from} x={tick.x} width={tickWidth} height={height} />
        ))}
      </g>
      <g className={cx(DECISION_FILL[bandForScore(score)], "animate-reveal")}>
        {ticks
          .filter((tick) => score > 0 && score >= tick.from)
          .map((tick) => (
            <rect key={tick.from} x={tick.x} width={tickWidth} height={height} />
          ))}
      </g>
    </svg>
  );
}

/** Every tick in the colour of its band: the key to the scale. */
export function BandScale() {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${KEY_SCALE.width} ${KEY_SCALE.height}`}
      preserveAspectRatio="none"
      className="block h-6 w-full"
    >
      {KEY_SCALE.ticks.map((tick) => (
        <rect
          key={tick.from}
          x={tick.x}
          width={KEY_SCALE.tickWidth}
          height={KEY_SCALE.height}
          className={DECISION_FILL[bandForScore(tick.from)]}
        />
      ))}
    </svg>
  );
}

/** Names under the bands. The column widths match where the ticks start. */
export function BandLabels({ current }: { current?: Decision }) {
  return (
    <ul className="grid grid-cols-[156fr_206fr_145fr] pt-2 text-caption">
      {DECISIONS.map((decision) => (
        <li
          key={decision}
          className={cx("pr-1", current === decision ? "font-semibold text-text" : "text-muted")}
        >
          <span className="block">{t.decision[decision]}</span>
          <span className="block tabular-nums">
            {BAND_RANGES[decision].from}–{BAND_RANGES[decision].to}
          </span>
        </li>
      ))}
    </ul>
  );
}

const SWEEP_DELAYS = [
  "sweep-delay-0",
  "sweep-delay-1",
  "sweep-delay-2",
  "sweep-delay-3",
  "sweep-delay-4",
  "sweep-delay-5",
  "sweep-delay-6",
  "sweep-delay-7",
  "sweep-delay-8",
  "sweep-delay-9",
];

/** The same ticks while waiting. It shows activity and claims no progress. */
export function WaitingTicks({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${METER.width} ${METER.height}`}
      className={cx("fill-brand", className)}
    >
      {METER.ticks.map((tick, index) => (
        <rect
          key={tick.from}
          x={tick.x}
          width={METER.tickWidth}
          height={METER.height}
          className={cx("animate-sweep", SWEEP_DELAYS[index])}
        />
      ))}
    </svg>
  );
}
