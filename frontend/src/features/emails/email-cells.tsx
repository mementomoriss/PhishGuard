import Link from "next/link";
import { DecisionBadge } from "@/components/ui/decision-badge";
import { LocalTime } from "@/components/ui/local-time";
import { RiskMeter } from "@/components/ui/risk-ticks";
import { Sender } from "@/components/ui/sender";
import { UntrustedText } from "@/components/ui/untrusted-text";
import { analysisHref } from "@/features/analysis/analysis-link";
import { isReleased } from "@/lib/domain/decision";
import type { StoredEmail } from "@/lib/domain/types";
import { t } from "@/lib/texts";

/**
 * Subject over sender: the two things that tell one email from another. The subject is
 * the link; a finger may touch the sender as well.
 */
export function EmailIdentity({ email }: { email: StoredEmail }) {
  const { id, subject, sender } = email;
  return (
    <div className="relative">
      <p className={subject ? "wrap-untrusted font-medium" : "font-medium text-muted"}>
        <Link
          href={analysisHref(id)}
          prefetch={false}
          className="underline decoration-control underline-offset-3 hover:text-accent hover:decoration-accent active:text-accent pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-px"
        >
          {subject ? <UntrustedText value={subject} maxLength={160} /> : t.common.noSubject}
        </Link>
      </p>
      <p className="wrap-untrusted text-label text-muted">
        <Sender value={sender} />
      </p>
    </div>
  );
}

export function Score({ score }: { score: number | null }) {
  if (score === null) return <span className="text-label text-muted">{t.common.notProvided}</span>;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      {/* As wide as 100, so the ticks line up from row to row. */}
      <span className="w-[3ch] text-right font-medium text-text tabular-nums">{score}</span>
      <RiskMeter score={score} />
    </span>
  );
}

/**
 * The decision, and why a high score can stand next to "Deliver". Green would vouch
 * for an email that the checks found dangerous, so a released one has no colour.
 */
export function Decision({ email }: { email: StoredEmail }) {
  const isException = isReleased(email);
  return (
    <>
      <DecisionBadge decision={email.decision} isNeutral={isException} />
      {isException && (
        <span className="block pt-0.5 pl-2 text-caption whitespace-nowrap text-muted">
          {t.decision.released}
        </span>
      )}
    </>
  );
}

export function AnalyzedAt({ iso }: { iso: string | null }) {
  if (!iso) return t.common.notProvided;
  return <LocalTime iso={iso} className="whitespace-nowrap tabular-nums" />;
}

/** What the date column says, under the email where the table is too narrow for it. */
export function FoldedDate({ iso }: { iso: string | null }) {
  return (
    <p className="pt-2 text-label text-muted @table-md:hidden">
      {t.table.analyzed}: <AnalyzedAt iso={iso} />
    </p>
  );
}
