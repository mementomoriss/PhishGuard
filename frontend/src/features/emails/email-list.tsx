import Link from "next/link";
import type { ReactNode, Ref } from "react";
import { DECISION_ICONS, DECISION_TEXT, DECISION_TINT } from "@/components/ui/icons";
import { RecentTime } from "@/components/ui/local-time";
import { RiskRing } from "@/components/ui/risk-ring";
import { Sender } from "@/components/ui/sender";
import { UntrustedText } from "@/components/ui/untrusted-text";
import { analysisHref } from "@/features/analysis/analysis-link";
import { cx } from "@/lib/cx";
import { isReleased } from "@/lib/domain/decision";
import type { StoredEmail } from "@/lib/domain/types";
import { t } from "@/lib/texts";

interface EmailListProps {
  label: string;
  listRef?: Ref<HTMLUListElement>;
  children: ReactNode;
}

/** Emails on a phone, one below the other like posts. Larger screens show a table instead. */
export function EmailList({ label, listRef, children }: EmailListProps) {
  return (
    <ul ref={listRef} aria-label={label} className="phone-edge md:hidden">
      {children}
    </ul>
  );
}

interface EmailItemProps {
  email: StoredEmail;
  /** When the list was read, which decides what "today" is. */
  now: string;
  /** Why the email is in the list. */
  children?: ReactNode;
  /** What can be done with it. That takes the place of the decision, where all have the same. */
  actions?: ReactNode;
}

/**
 * At the top the score and who the email came from, below it the subject across the full
 * width. All of it is one touch target that opens the email, except for its buttons.
 */
export function EmailItem({ email, now, children, actions }: EmailItemProps) {
  const { id, subject, sender, riskScore, analyzedAt } = email;
  return (
    <li className="relative border-t-8 border-canvas px-gutter py-3.5 transition-colors has-[a:active]:bg-selected">
      <div className="flex items-center gap-3 tiny:flex-col tiny:items-start">
        <RiskRing score={riskScore} />
        {/* The address is never cut without a word, and always at its start: its end says who it belongs to. */}
        <p className="wrap-untrusted flex-1 text-label text-muted">
          <span className="float-right pl-3 text-caption">
            <span className="sr-only">{t.table.analyzed}: </span>
            {analyzedAt ? <RecentTime iso={analyzedAt} now={now} /> : t.common.notProvided}
          </span>
          <Sender value={sender} nameClassName="text-body font-semibold text-text" />
        </p>
      </div>
      <p
        className={cx(
          "wrap-untrusted mt-2.5 line-clamp-2 text-lead font-semibold",
          !subject && "text-muted",
        )}
      >
        <Link
          href={analysisHref(id)}
          prefetch={false}
          className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-text"
        >
          {subject ? <UntrustedText value={subject} maxLength={160} /> : t.common.noSubject}
        </Link>
      </p>
      {children}
      <div className="mt-2.5">
        {actions ? (
          // After the link, so they lie above the area of the link.
          <div className="relative grid grid-cols-2 gap-2 tiny:grid-cols-1">{actions}</div>
        ) : (
          <DecisionPill email={email} />
        )}
      </div>
    </li>
  );
}

/** A released email has no colour: green would vouch for it. */
function DecisionPill({ email }: { email: StoredEmail }) {
  const { decision } = email;
  if (!decision) return <span className="text-label text-muted">{t.decision.unknown}</span>;
  const Icon = DECISION_ICONS[decision];
  const released = isReleased(email);
  return (
    <span
      className={cx(
        "inline-flex min-h-6 items-center gap-1 rounded-full pr-2.5 pl-2 text-caption font-semibold",
        released ? "bg-selected" : cx(DECISION_TINT[decision], DECISION_TEXT[decision]),
      )}
    >
      <Icon aria-hidden className="size-3.5 shrink-0" strokeWidth={2.25} />
      <span>
        <span className="sr-only">{t.table.decision}: </span>
        {released ? t.decision.released : t.decision[decision]}
      </span>
    </span>
  );
}
