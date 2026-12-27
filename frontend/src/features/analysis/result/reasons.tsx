import { AtSign, Bug, Info, Link2, Server, TextQuote, type LucideIcon } from "lucide-react";
import { SectionHeader } from "@/components/ui/section-header";
import { ReasonText, reasonType, type ReasonType } from "@/features/emails/reason-text";
import { isReleased } from "@/lib/domain/decision";
import { reasonsFromScores } from "@/lib/domain/reasons";
import type { Analysis } from "@/lib/domain/types";
import { t } from "@/lib/texts";

/** On a phone, in front of each reason. */
const ICONS: Record<ReasonType, LucideIcon> = {
  sender: AtSign,
  wording: TextQuote,
  link: Link2,
  gateway: Server,
  virustotal: Bug,
  other: Info,
};

interface ReasonsProps {
  analysis: Analysis;
}

export function Reasons({ analysis }: ReasonsProps) {
  const isComplete = analysis.reasons !== null;
  const reasons = (analysis.reasons ?? reasonsFromScores(analysis)).filter(
    ({ code }) => code !== "nothing_significant",
  );
  return (
    <section aria-labelledby="reasons-title" className="phone-section">
      <SectionHeader
        id="reasons-title"
        title={isReleased(analysis) ? t.result.reasonsBeforeRelease : t.result.reasons}
        note={
          !isComplete &&
          reasons.length > 0 && (
            <>
              {t.result.reasonsFromScores} <span className="block">{t.result.analyzeAgain}</span>
            </>
          )
        }
      />
      {reasons.length === 0 ? (
        <p className="max-w-prose text-muted">
          {analysis.reasons === null
            ? `${t.result.reasonsNotStored} ${t.result.analyzeAgain}`
            : analysis.reasons.length === 0
              ? t.result.noReasons
              : t.reasons.nothing_significant}
        </p>
      ) : (
        <ul className="phone-edge divide-y divide-line rounded-panel border border-line max-md:rounded-none max-md:border-x-0">
          {reasons.map((reason, index) => {
            const type = reasonType(reason);
            const Icon = ICONS[type];
            return (
              <li
                key={index}
                className="grid gap-x-4 px-cell py-3 max-md:grid-cols-[auto_minmax(0,1fr)] max-md:gap-x-3 md:grid-cols-[8rem_minmax(0,1fr)]"
              >
                <span
                  aria-hidden
                  className="row-span-2 grid size-9 place-items-center rounded-full bg-selected md:hidden"
                >
                  <Icon className="size-4.5" />
                </span>
                <span className="text-muted max-md:text-label">{t.reasons.types[type]}</span>
                <span className="wrap-untrusted">
                  <ReasonText reason={reason} />
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
