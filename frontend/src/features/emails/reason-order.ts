import type { Reason } from "@/lib/domain/reasons";

/** Heaviest first, by the points engines/decision_engine.py gives each one. */
const BY_WEIGHT: readonly Reason["code"][] = [
  "virustotal_malicious",
  "link_risk_high",
  "gateway_spam_very_high",
  "suspicious_phrases",
  "link_risk_medium",
  "gateway_spam_high",
  "money_and_reward",
  "sender_unverified",
  "sender_pattern",
  "link_risk_noted",
  "domain_mismatch",
  "other",
  "gateway_spam_unreadable",
  "nothing_significant",
];

export function sortByWeight(reasons: readonly Reason[]): Reason[] {
  return [...reasons].sort((a, b) => BY_WEIGHT.indexOf(a.code) - BY_WEIGHT.indexOf(b.code));
}
