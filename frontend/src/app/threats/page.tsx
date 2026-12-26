import type { Metadata } from "next";
import { ApiErrorNotice } from "@/components/ui/api-error-notice";
import { PageHeader } from "@/components/ui/page-header";
import { RefreshButton } from "@/components/ui/refresh-button";
import { Threats } from "@/features/threats/threats";
import { getStoredAnalysis, getThreatReport } from "@/lib/server/backend";
import { t } from "@/lib/texts";

export const metadata: Metadata = { title: t.threats.title };

/** One slow record must not hold back the report, which says a lot without it. */
const DETAILS_TIMEOUT_MS = 4_000;

/** The report names at most ten emails; their links and scores are read one by one. */
async function loadThreats() {
  const report = await getThreatReport();
  if (!report.ok) return { report, records: [] };
  const records = await Promise.all(
    report.data.top.map(({ id }) => getStoredAnalysis(id, { timeoutMs: DETAILS_TIMEOUT_MS })),
  );
  return { report, records: records.flatMap((record) => (record.ok ? [record.data] : [])) };
}

export default async function ThreatsPage() {
  const { report, records } = await loadThreats();
  const loadedAt = new Date().toISOString();
  return (
    <>
      <PageHeader
        title={t.threats.title}
        description={t.threats.description}
        loadedAt={report.ok ? loadedAt : null}
      />
      {report.ok ? (
        <Threats report={report.data} records={records} loadedAt={loadedAt} />
      ) : (
        <ApiErrorNotice error={report.error} action={<RefreshButton purpose="retry" />} />
      )}
    </>
  );
}
