import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { LocalTime } from "@/components/ui/local-time";
import { RichText } from "@/components/ui/rich-text";
import { AddressText, Sender } from "@/components/ui/sender";
import { UntrustedText } from "@/components/ui/untrusted-text";
import { cx } from "@/lib/cx";
import { parseSender } from "@/lib/domain/sender";
import type { Analysis } from "@/lib/domain/types";
import { formatNumber } from "@/lib/format";
import { t } from "@/lib/texts";
import type { ResultSource } from "./result-view";

/** Which email this is. The decision must not stand there without it. */
export function EmailHeading({ analysis }: { analysis: Analysis }) {
  const { subject, sender } = analysis.email;
  return (
    <div>
      <p
        className={cx(
          "wrap-untrusted text-section font-semibold max-md:pb-1 max-md:font-bold",
          !subject && "text-muted",
        )}
      >
        {subject ? <UntrustedText value={subject} maxLength={300} /> : t.common.noSubject}
      </p>
      <p className="wrap-untrusted text-muted">
        <Sender value={sender} nameClassName="max-md:text-text" />
      </p>
      <AddressWarning sender={sender} />
    </div>
  );
}

interface EmailDetailsProps {
  analysis: Analysis;
  /** Larger screens show it below the title of the page. */
  source: ResultSource;
  /** The database does not keep the Date header. */
  isStoredCopy: boolean;
}

export function EmailDetails({ analysis, source, isStoredCopy }: EmailDetailsProps) {
  const { email, gatewayScore, id } = analysis;
  const text = (value: string | null) =>
    value ? (
      <UntrustedText value={value} />
    ) : (
      <span className="text-muted">{t.common.notProvided}</span>
    );

  return (
    <section aria-labelledby="details-title" className="phone-section">
      <h2 id="details-title" className="pb-3 text-section font-semibold max-md:font-bold">
        {t.result.message}
      </h2>
      <dl className="grid gap-x-6 gap-y-3 sm:max-xl:grid-cols-2">
        {source.fileName && (
          <Detail label={t.result.file} className="md:hidden">
            {text(source.fileName)}
          </Detail>
        )}
        {source.analyzedAt && (
          <Detail label={t.table.analyzed} className="md:hidden">
            <LocalTime iso={source.analyzedAt} className="tabular-nums" />
          </Detail>
        )}
        <Detail label={t.result.to}>{text(email.recipient)}</Detail>
        {!isStoredCopy && <Detail label={t.result.date}>{text(email.dateHeader)}</Detail>}
        <Detail label={t.result.gateway}>
          {gatewayScore === null ? (
            <span className="text-muted">{t.result.noGateway}</span>
          ) : (
            <span className="tabular-nums">
              {formatNumber(gatewayScore, { maximumFractionDigits: 2 })}
            </span>
          )}
        </Detail>
        <Detail label={t.result.messageId}>{text(withoutBrackets(email.messageId))}</Detail>
        <Detail label={t.result.record}>
          <span className="tabular-nums">{id}</span>
        </Detail>
      </dl>
    </section>
  );
}

/** The angle brackets around a Message-ID are punctuation, not part of the id. */
function withoutBrackets(messageId: string | null): string | null {
  return messageId?.replace(/^<([\s\S]*)>$/, "$1") ?? null;
}

interface DetailProps {
  label: string;
  className?: string;
  children: ReactNode;
}

function Detail({ label, className, children }: DetailProps) {
  return (
    <div className={cx("min-w-0", className)}>
      <dt className="text-label text-muted">{label}</dt>
      <dd className="wrap-untrusted">{children}</dd>
    </div>
  );
}

/** For a name such as "service@bank.example", which is not where the email came from. */
function AddressWarning({ sender }: { sender: string | null }) {
  const address = sender && parseSender(sender).addressInName;
  if (!address) return null;
  return (
    <div className="flex gap-3 pt-1 text-label text-tag-text max-md:mt-3 max-md:rounded-control max-md:bg-tag-tint max-md:p-3">
      <TriangleAlert aria-hidden className="size-5 shrink-0 text-tag md:hidden" />
      <p className="wrap-untrusted">
        <RichText
          template={t.result.nameHasAddress}
          values={{ address: <AddressText value={address} /> }}
        />
      </p>
    </div>
  );
}
