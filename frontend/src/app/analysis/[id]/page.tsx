import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { AnalysisDetail } from "@/features/analysis/analysis-detail";
import { ResultSeen } from "@/features/analysis/result-seen";
import { parsePositiveInteger } from "@/lib/domain/positive-integer";
import { getStoredAnalysis } from "@/lib/server/backend";
import { t } from "@/lib/texts";

/** The title names the record, not its subject, which would end up in the browser history. */
export async function generateMetadata({ params }: PageProps<"/analysis/[id]">) {
  const { id } = await params;
  return {
    title: parsePositiveInteger(id) === null ? t.notFound.title : `${t.result.title} ${id}`,
  };
}

/**
 * The skeleton is a boundary in here, not a loading.tsx: that would send the
 * page's status before an address that cannot exist is answered with a 404.
 */
export default async function AnalysisDetailPage({ params }: PageProps<"/analysis/[id]">) {
  const id = parsePositiveInteger((await params).id);
  if (id === null) notFound();
  return (
    <>
      <ResultSeen id={id} />
      <Suspense key={id} fallback={<PageSkeleton title={t.result.title} page="result" />}>
        <Record id={id} />
      </Suspense>
    </>
  );
}

async function Record({ id }: { id: number }) {
  return <AnalysisDetail id={id} stored={await getStoredAnalysis(id)} />;
}
