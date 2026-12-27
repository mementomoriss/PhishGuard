import { RichText } from "@/components/ui/rich-text";
import { UntrustedText } from "@/components/ui/untrusted-text";
import type { Reason } from "@/lib/domain/reasons";
import { defangDomain } from "@/lib/security/defang";
import { revealAsText } from "@/lib/security/hidden-characters";
import { t } from "@/lib/texts";

export type ReasonType = keyof typeof t.reasons.types;

const TYPE_BY_CODE: Record<Reason["code"], ReasonType> = {
  sender_unverified: "sender",
  sender_pattern: "sender",
  suspicious_phrases: "wording",
  money_and_reward: "wording",
  domain_mismatch: "link",
  link_risk_high: "link",
  link_risk_medium: "link",
  link_risk_noted: "link",
  gateway_spam_very_high: "gateway",
  gateway_spam_high: "gateway",
  gateway_spam_unreadable: "gateway",
  virustotal_malicious: "virustotal",
  nothing_significant: "other",
  other: "other",
};

export function reasonType(reason: Reason): ReasonType {
  return TYPE_BY_CODE[reason.code];
}

/** False for the sentences that report no risk: nothing found, or a score not read. */
export function isRiskSignal({ code }: Reason): boolean {
  return code !== "nothing_significant" && code !== "gateway_spam_unreadable";
}

interface ReasonTextProps {
  reason: Reason;
}

export function ReasonText({ reason }: ReasonTextProps) {
  // In one piece on the next line: half a domain reads like another domain.
  const domain = (value: string) => (
    <UntrustedText
      value={defangDomain(revealAsText(value))}
      maxLength={300}
      className="letters-apart inline-block max-w-full font-medium"
    />
  );

  switch (reason.code) {
    case "other":
      // A sentence this version does not know, shown as the backend wrote it.
      return <UntrustedText value={reason.text} maxLength={300} />;
    case "suspicious_phrases":
      return (
        <RichText
          template={t.reasons.suspicious_phrases}
          values={{
            phrases: (
              <UntrustedText
                value={reason.phrases.join(", ")}
                maxLength={300}
                className="font-medium"
              />
            ),
          }}
        />
      );
    case "domain_mismatch":
      return (
        <RichText
          template={t.reasons.domain_mismatch}
          values={{
            linkDomain: domain(reason.linkDomain),
            senderDomain: domain(reason.senderDomain),
          }}
        />
      );
    default:
      return t.reasons[reason.code];
  }
}
