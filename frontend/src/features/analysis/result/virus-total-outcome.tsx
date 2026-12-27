import type { VirusTotalCheck } from "@/lib/domain/types";
import { format } from "@/lib/format";
import { t } from "@/lib/texts";

interface VirusTotalOutcomeProps {
  /** Undefined when the backend returned nothing for this link. */
  check: VirusTotalCheck | undefined;
}

/**
 * "No report", "check failed" and "nothing flagged" mean very different things,
 * so each has its own words and none of them reads as "safe".
 */
export function VirusTotalOutcome({ check }: VirusTotalOutcomeProps) {
  if (!check) return <span className="text-muted">{t.virusTotal.missing}</span>;
  if (check.outcome === "no_report") {
    return <span className="text-muted">{t.virusTotal.noReport}</span>;
  }
  if (check.outcome === "failed") {
    return <span className="text-muted">{t.virusTotal.failed[check.failure]}</span>;
  }

  const { malicious, suspicious, harmless, undetected } = check;
  const total = malicious + suspicious + harmless + undetected;
  if (total === 0) return <span className="text-muted">{t.virusTotal.noEngines}</span>;
  if (malicious === 0 && suspicious === 0) {
    return format(t.virusTotal.clear, { total });
  }
  return (
    <>
      {malicious > 0 && (
        <span className="block font-semibold text-quarantine-text">
          {format(t.virusTotal.flagged, { count: malicious, total })}
        </span>
      )}
      {suspicious > 0 && (
        <span className="block font-medium text-tag-text">
          {format(t.virusTotal.suspicious, { count: suspicious })}
        </span>
      )}
    </>
  );
}
