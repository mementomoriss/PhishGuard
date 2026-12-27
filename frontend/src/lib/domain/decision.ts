/** The three outcomes of `make_decision` in engines/decision_engine.py. */
export const DECISIONS = ["DELIVER", "TAG", "QUARANTINE"] as const;
export type Decision = (typeof DECISIONS)[number];

/** Score bands used by the backend: 0–29 deliver, 30–69 tag, 70–100 quarantine. */
export const SCORE_MAX = 100;
export const TAG_FROM = 30;
export const QUARANTINE_FROM = 70;

export const BAND_RANGES: Readonly<Record<Decision, { from: number; to: number }>> = {
  DELIVER: { from: 0, to: TAG_FROM - 1 },
  TAG: { from: TAG_FROM, to: QUARANTINE_FROM - 1 },
  QUARANTINE: { from: QUARANTINE_FROM, to: SCORE_MAX },
};

export function bandForScore(score: number): Decision {
  if (score >= QUARANTINE_FROM) return "QUARANTINE";
  if (score >= TAG_FROM) return "TAG";
  return "DELIVER";
}

/**
 * True for an email that was released from quarantine. The backend changes the
 * decision and keeps the score, and a score this high never leads to Deliver.
 */
export function isReleased(email: {
  decision: Decision | null;
  riskScore: number | null;
}): boolean {
  return email.decision === "DELIVER" && (email.riskScore ?? 0) >= QUARANTINE_FROM;
}

export interface DecisionCounts {
  DELIVER: number;
  TAG: number;
  QUARANTINE: number;
}

export function countDecisions(items: Iterable<{ decision: Decision | null }>): DecisionCounts {
  const counts: DecisionCounts = { DELIVER: 0, TAG: 0, QUARANTINE: 0 };
  for (const item of items) {
    if (item.decision) counts[item.decision] += 1;
  }
  return counts;
}
