"use client";

import { Mail, MailSearch } from "lucide-react";
import Link from "next/link";
import { ApiErrorNotice } from "@/components/ui/api-error-notice";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Figures } from "@/components/ui/figures";
import { RefreshButton } from "@/components/ui/refresh-button";
import { Tiles } from "@/components/ui/tiles";
import type { Decision } from "@/lib/domain/decision";
import type { Result } from "@/lib/domain/errors";
import type { DashboardStats, StoredEmail } from "@/lib/domain/types";
import { format, formatNumber } from "@/lib/format";
import { t } from "@/lib/texts";
import { DecisionDistribution } from "./decision-distribution";
import { RecentEmails, showRecent, useDecisionFilter } from "./recent-emails";
import { ScoreHistogram } from "./score-histogram";

/** Says what is missing. A larger screen shows it by the place that stays empty. */
const PHONE_TITLE = "pb-3 text-section font-bold md:hidden";

interface DashboardProps {
  stats: Result<DashboardStats>;
  recent: Result<StoredEmail[]>;
  /** When the server read them. */
  loadedAt: string;
}

/**
 * A client component because of the charts. React streams server markup in
 * pieces, and one that starts inside an <svg> gets an inline style, which the
 * Content-Security-Policy blocks.
 */
export function Dashboard({ stats, recent, loadedAt }: DashboardProps) {
  const retry = <RefreshButton purpose="retry" />;

  // The same problem twice is one problem: the API as a whole did not answer.
  if (!stats.ok && !recent.ok && stats.error.code === recent.error.code) {
    return <ApiErrorNotice error={stats.error} action={retry} />;
  }

  const isEmpty = recent.ok && recent.data.length === 0;
  return (
    <div className="flex flex-col gap-8 max-md:gap-0">
      {stats.ok ? (
        <Totals stats={stats.data} hasList={recent.ok && !isEmpty} />
      ) : (
        <section aria-labelledby="totals-title" className="max-md:pb-4">
          <h2 id="totals-title" className={PHONE_TITLE}>
            {t.dashboard.figures}
          </h2>
          <ApiErrorNotice error={stats.error} action={retry} />
        </section>
      )}

      {isEmpty ? (
        <EmptyState
          icon={MailSearch}
          as="h2"
          title={t.dashboard.empty.title}
          action={
            <Link href="/analysis" className={buttonClass("primary")}>
              {t.common.analyzeEmail}
            </Link>
          }
        >
          {t.dashboard.empty.body}
        </EmptyState>
      ) : (
        <div className="grid gap-8 max-md:gap-0 xl:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="min-w-0">
            {recent.ok ? (
              <RecentEmails emails={recent.data} loadedAt={loadedAt} />
            ) : (
              <section aria-labelledby="recent-title" className="phone-section">
                <h2 id="recent-title" className={PHONE_TITLE}>
                  {t.dashboard.recent}
                </h2>
                <ApiErrorNotice error={recent.error} action={retry} />
              </section>
            )}
          </div>
          <div className="grid content-start gap-8 max-md:gap-0 md:max-xl:grid-cols-2">
            {stats.ok && <DecisionDistribution stats={stats.data} />}
            {recent.ok && (
              <ScoreHistogram
                emails={recent.data}
                average={stats.ok ? stats.data.averageRiskScore : null}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface TotalsProps {
  stats: DashboardStats;
  /** Whether there are emails below that a total can lead to. */
  hasList: boolean;
}

function Totals({ stats, hasList }: TotalsProps) {
  const { total, delivered, tagged, quarantined } = stats;
  const [, setFilter] = useDecisionFilter();
  const decided = (decision: Decision) =>
    format(t.decision.note, { decision: t.decision[decision] });
  /** Shows the emails of a decision in the list on this page. */
  const leadTo = (filter: Decision | "all") =>
    hasList && {
      href: filter === "all" ? ("/" as const) : (`/?decision=${filter}` as const),
      onOpen: () => {
        setFilter(filter);
        showRecent();
      },
    };
  return (
    <>
      <Figures
        label={t.dashboard.figures}
        figures={[
          {
            label: t.dashboard.total,
            value: formatNumber(total),
            note: t.dashboard.totalNote,
          },
          {
            label: t.dashboard.safe,
            value: formatNumber(delivered),
            // A released email counts here whatever its score.
            note: t.dashboard.safeNote,
            decision: "DELIVER",
          },
          {
            label: t.dashboard.suspicious,
            value: formatNumber(tagged),
            note: decided("TAG"),
            decision: "TAG",
          },
          {
            label: t.dashboard.quarantined,
            value: formatNumber(quarantined),
            note: decided("QUARANTINE"),
            decision: "QUARANTINE",
          },
        ]}
      />
      <Tiles
        label={t.dashboard.figures}
        tiles={[
          {
            icon: Mail,
            label: t.dashboard.total,
            value: formatNumber(total),
            ...leadTo("all"),
          },
          {
            decision: "DELIVER",
            label: t.tiles.DELIVER,
            value: formatNumber(delivered),
            ...leadTo("DELIVER"),
          },
          {
            decision: "TAG",
            label: t.tiles.TAG,
            value: formatNumber(tagged),
            ...leadTo("TAG"),
          },
          {
            decision: "QUARANTINE",
            label: t.tiles.QUARANTINE,
            value: formatNumber(quarantined),
            href: "/quarantine",
          },
        ]}
        note={t.tiles.safeNote}
      />
    </>
  );
}
