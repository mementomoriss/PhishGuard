import { sortByWeight } from "@/features/emails/reason-order";
import { isRiskSignal, reasonType, type ReasonType } from "@/features/emails/reason-text";
import { reasonsFromScores, type Reason } from "@/lib/domain/reasons";
import { parseSender } from "@/lib/domain/sender";
import type { Analysis } from "@/lib/domain/types";

export type Indicator =
  | { kind: "link"; url: string }
  | { kind: "address"; value: string }
  | { kind: "phrase"; value: string }
  | { kind: "score"; value: number };

/** One thing that speaks against an email, with the evidence behind it. */
export interface ThreatSignal {
  type: ReasonType;
  reason: Reason;
  indicators: Indicator[];
}

const link = ({ url }: { url: string }): Indicator => ({ kind: "link", url });

function linksScoring({ links }: Analysis, minimum: number): Indicator[] {
  return [...links]
    .filter((item) => item.riskScore >= minimum)
    .sort((a, b) => b.riskScore - a.riskScore)
    .map(link);
}

/** The backend names a reason but not the item; the item is in the same result. */
function indicatorsFor(reason: Reason, analysis: Analysis): Indicator[] {
  const { email, links, virusTotal, gatewayScore } = analysis;
  switch (reason.code) {
    case "sender_unverified":
    case "sender_pattern": {
      const address = email.sender && (parseSender(email.sender).address ?? email.sender);
      return address ? [{ kind: "address", value: address }] : [];
    }
    case "suspicious_phrases":
      return reason.phrases.map((value) => ({ kind: "phrase", value }));
    case "domain_mismatch":
      return links
        .filter(({ registeredDomain, host }) =>
          [registeredDomain, host].includes(reason.linkDomain),
        )
        .map(link);
    case "link_risk_high":
      return linksScoring(analysis, 70);
    case "link_risk_medium":
      return linksScoring(analysis, 30);
    case "link_risk_noted":
      return linksScoring(analysis, 15);
    case "gateway_spam_very_high":
    case "gateway_spam_high":
      return gatewayScore === null ? [] : [{ kind: "score", value: gatewayScore }];
    case "virustotal_malicious":
      return (virusTotal?.checks ?? [])
        .filter((check) => check.outcome === "report" && check.malicious > 0)
        .map(link);
    default:
      return [];
  }
}

/** The heaviest signal first. */
export function signalsOf(analysis: Analysis): ThreatSignal[] {
  return sortByWeight(analysis.reasons ?? reasonsFromScores(analysis))
    .filter(isRiskSignal)
    .map((reason) => ({
      type: reasonType(reason),
      reason,
      indicators: indicatorsFor(reason, analysis),
    }));
}
