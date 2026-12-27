import { DefangedUrl } from "@/components/ui/defanged-url";
import { AddressText } from "@/components/ui/sender";
import { Cell, HeadCell, RowHeadCell, Table, TableHead } from "@/components/ui/table";
import { UntrustedText } from "@/components/ui/untrusted-text";
import {
  AnalyzedAt,
  Decision,
  EmailIdentity,
  FoldedDate,
  Score,
} from "@/features/emails/email-cells";
import { ReasonText } from "@/features/emails/reason-text";
import type { Analysis, StoredEmail } from "@/lib/domain/types";
import { format, formatNumber } from "@/lib/format";
import { t } from "@/lib/texts";
import { signalsOf, type Indicator, type ThreatSignal } from "./signals";

const INDICATORS_PER_SIGNAL = 3;

export interface Threat {
  email: StoredEmail;
  /** Null when the details could not be read. */
  analysis: Analysis | null;
}

/** In order of risk. Each email is followed by the signals found in it. */
export function ThreatsTable({ threats }: { threats: readonly Threat[] }) {
  return (
    <Table caption={t.threats.top} className="max-md:hidden">
      <TableHead>
        <HeadCell className="w-px pr-0">
          <span className="sr-only">{t.threats.rank}</span>
        </HeadCell>
        <HeadCell>{t.table.email}</HeadCell>
        <HeadCell className="w-px whitespace-nowrap @max-table-md:hidden">
          {t.table.analyzed}
        </HeadCell>
        <HeadCell className="w-px whitespace-nowrap">{t.table.score}</HeadCell>
        <HeadCell className="w-px">{t.table.decision}</HeadCell>
      </TableHead>
      {threats.map(({ email, analysis }, index) => {
        const signals = analysis ? signalsOf(analysis) : [];
        const recipient = analysis?.email.recipient;
        return (
          <tbody
            key={email.id}
            className="border-b border-line transition-colors last:border-b-0 hover:bg-hover"
          >
            <tr className="align-top">
              <Cell className="pr-0 text-right text-muted tabular-nums">{index + 1}</Cell>
              <RowHeadCell scope="rowgroup">
                <EmailIdentity email={email} />
                {recipient && (
                  <p className="wrap-untrusted text-label text-muted">
                    {t.threats.sentTo} <UntrustedText value={recipient} maxLength={200} />
                  </p>
                )}
                <FoldedDate iso={email.analyzedAt} />
              </RowHeadCell>
              <Cell className="text-muted @max-table-md:hidden">
                <AnalyzedAt iso={email.analyzedAt} />
              </Cell>
              <Cell>
                <Score score={email.riskScore} />
              </Cell>
              <Cell>
                <Decision email={email} />
              </Cell>
            </tr>
            {(signals.length > 0 || !analysis) && (
              <tr>
                <td />
                <td colSpan={4} className="px-cell pb-4">
                  {analysis ? (
                    <Signals signals={signals} />
                  ) : (
                    <p className="text-label text-muted">{t.threats.noDetails}</p>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        );
      })}
    </Table>
  );
}

function Signals({ signals }: { signals: readonly ThreatSignal[] }) {
  return (
    <ul aria-label={t.threats.signals} className="flex flex-col gap-2 text-label">
      {signals.map(({ type, reason, indicators }, index) => (
        <li
          key={index}
          className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 @table-md:grid-cols-[6.5rem_minmax(0,1fr)_minmax(0,1fr)] @min-[60rem]:grid-cols-[6.5rem_24rem_minmax(0,1fr)]"
        >
          <p className="text-muted">{t.reasons.types[type]}</p>
          <p className="wrap-untrusted">
            <SignalText reason={reason} />
          </p>
          <Indicators indicators={indicators} />
        </li>
      ))}
    </ul>
  );
}

/** The phrases themselves are the indicators next to it. */
export function SignalText({ reason }: Pick<ThreatSignal, "reason">) {
  return reason.code === "suspicious_phrases" ? t.threats.phrases : <ReasonText reason={reason} />;
}

function Indicators({ indicators }: { indicators: readonly Indicator[] }) {
  if (indicators.length === 0) return null;
  const others = indicators.length - INDICATORS_PER_SIGNAL;
  return (
    <ul
      aria-label={t.threats.indicators}
      className="wrap-untrusted col-start-2 flex flex-col gap-0.5 @table-md:col-start-3"
    >
      {indicators.slice(0, INDICATORS_PER_SIGNAL).map((indicator, index) => (
        <li key={index}>
          <IndicatorText indicator={indicator} />
        </li>
      ))}
      {others > 0 && (
        <li className="text-muted">{format(t.threats.moreIndicators, { count: others })}</li>
      )}
    </ul>
  );
}

export function IndicatorText({ indicator }: { indicator: Indicator }) {
  switch (indicator.kind) {
    case "link":
      return <DefangedUrl url={indicator.url} maxLength={80} />;
    case "address":
      return <AddressText value={indicator.value} />;
    case "phrase":
      return <UntrustedText value={indicator.value} maxLength={160} />;
    case "score":
      return format(t.threats.gatewayScore, {
        score: formatNumber(indicator.value, { maximumFractionDigits: 2 }),
      });
  }
}
