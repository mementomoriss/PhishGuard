import { UntrustedText } from "@/components/ui/untrusted-text";
import { EmailItem, EmailList } from "@/features/emails/email-list";
import { format } from "@/lib/format";
import { t } from "@/lib/texts";
import { signalsOf } from "./signals";
import { IndicatorText, SignalText, type Threat } from "./threats-table";

const SIGNALS_PER_EMAIL = 2;
const INDICATORS_PER_SIGNAL = 2;

interface ThreatsListProps {
  threats: readonly Threat[];
  loadedAt: string;
}

/** On a phone each email comes with its heaviest signals. The others are one touch away. */
export function ThreatsList({ threats, loadedAt }: ThreatsListProps) {
  return (
    <EmailList label={t.threats.top}>
      {threats.map((threat) => (
        <EmailItem key={threat.email.id} email={threat.email} now={loadedAt}>
          <HeaviestSignals threat={threat} />
        </EmailItem>
      ))}
    </EmailList>
  );
}

function HeaviestSignals({ threat: { analysis } }: { threat: Threat }) {
  if (!analysis) return <p className="pt-1 text-label text-muted">{t.threats.noDetails}</p>;
  const { recipient } = analysis.email;
  const signals = signalsOf(analysis);
  const others = signals.length - SIGNALS_PER_EMAIL;
  return (
    <>
      {recipient && (
        <p className="wrap-untrusted pt-1 text-label text-muted">
          {t.threats.sentTo} <UntrustedText value={recipient} maxLength={200} />
        </p>
      )}
      {signals.length > 0 && (
        <ul
          aria-label={t.threats.signals}
          className="wrap-untrusted mt-2.5 flex flex-col gap-2 rounded-control bg-canvas p-3 text-label"
        >
          {signals.slice(0, SIGNALS_PER_EMAIL).map(({ reason, indicators }, index) => (
            <li key={index}>
              <p className="font-medium">
                <SignalText reason={reason} />
              </p>
              {indicators.slice(0, INDICATORS_PER_SIGNAL).map((indicator, place) => (
                <p key={place} className="pt-0.5 text-muted">
                  <IndicatorText indicator={indicator} />
                </p>
              ))}
              {indicators.length > INDICATORS_PER_SIGNAL && (
                <p className="pt-0.5 text-muted">
                  {format(t.threats.moreIndicators, {
                    count: indicators.length - INDICATORS_PER_SIGNAL,
                  })}
                </p>
              )}
            </li>
          ))}
          {others > 0 && (
            <li className="text-muted">{format(t.threats.moreSignals, { count: others })}</li>
          )}
        </ul>
      )}
    </>
  );
}
