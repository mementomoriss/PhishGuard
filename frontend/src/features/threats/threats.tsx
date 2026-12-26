"use client";

import { Gauge, ShieldAlert, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Figures } from "@/components/ui/figures";
import { SectionHeader } from "@/components/ui/section-header";
import { Tiles } from "@/components/ui/tiles";
import { useAnalysisState } from "@/features/analysis/analysis-store";
import { RECENT_HASH } from "@/features/dashboard/recent-emails";
import { findSessionAnalysis } from "@/features/emails/email-rows";
import type { StoredAnalysis, ThreatReport } from "@/lib/domain/types";
import { format, formatNumber } from "@/lib/format";
import { t } from "@/lib/texts";
import { ThreatsList } from "./threats-list";
import { ThreatsTable, type Threat } from "./threats-table";

interface ThreatsProps {
  report: ThreatReport;
  /** The stored details of the emails in the report, where they could be read. */
  records: readonly StoredAnalysis[];
  /** When the server read the report. */
  loadedAt: string;
}

export function Threats({ report, records, loadedAt }: ThreatsProps) {
  const { analyses } = useAnalysisState();
  const { total, tagged, quarantined, averageRiskScore, top } = report;

  if (total === 0) {
    return (
      <EmptyState
        icon={ShieldCheck}
        as="h2"
        title={t.threats.empty.title}
        action={
          <Link href="/analysis" className={buttonClass("primary")}>
            {t.common.analyzeEmail}
          </Link>
        }
      >
        {t.threats.empty.body}
      </EmptyState>
    );
  }

  const threats = top.map((email): Threat => ({
    email,
    // The tab that ran the analysis knows more than the database.
    analysis:
      findSessionAnalysis(email, analyses)?.analysis ??
      records.find(({ id }) => id === email.id) ??
      null,
  }));
  const lacksReasons = threats.some(({ analysis }) => !analysis?.reasons);
  const average = formatNumber(averageRiskScore, { maximumFractionDigits: 1 });

  return (
    <div className="flex flex-col gap-8 max-md:gap-0">
      <Figures
        label={t.threats.figures}
        figures={[
          {
            label: t.threats.total,
            value: formatNumber(total),
            note: t.threats.totalNote,
          },
          {
            label: t.dashboard.quarantined,
            value: formatNumber(quarantined),
            note: format(t.decision.note, { decision: t.decision.QUARANTINE }),
            decision: "QUARANTINE",
          },
          {
            label: t.dashboard.suspicious,
            value: formatNumber(tagged),
            note: format(t.decision.note, { decision: t.decision.TAG }),
            decision: "TAG",
          },
          {
            label: t.threats.average,
            value: average,
            note: t.threats.averageNote,
          },
        ]}
      />
      <Tiles
        label={t.threats.figures}
        tiles={[
          { icon: ShieldAlert, label: t.threats.total, value: formatNumber(total) },
          { icon: Gauge, label: t.tiles.average, value: average },
          {
            decision: "QUARANTINE",
            label: t.tiles.QUARANTINE,
            value: formatNumber(quarantined),
            href: "/quarantine",
          },
          {
            decision: "TAG",
            label: t.tiles.TAG,
            value: formatNumber(tagged),
            href: `/?decision=TAG${RECENT_HASH}`,
          },
        ]}
      />
      <section aria-labelledby="top-threats-title" className="phone-section">
        <SectionHeader
          id="top-threats-title"
          title={t.threats.top}
          note={
            <>
              {format(t.threats.topNote, { count: threats.length })}
              {lacksReasons && (
                <span className="block max-md:hidden">{t.threats.reasonsNotStored}</span>
              )}
            </>
          }
        />
        <ThreatsTable threats={threats} />
        <ThreatsList threats={threats} loadedAt={loadedAt} />
        {/* On a phone the emails come first. */}
        {lacksReasons && (
          <p className="pt-3 text-label text-muted md:hidden">{t.threats.reasonsNotStored}</p>
        )}
      </section>
    </div>
  );
}
