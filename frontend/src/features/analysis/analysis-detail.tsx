"use client";

import { FileSearch, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiErrorNotice } from "@/components/ui/api-error-notice";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LocalTime } from "@/components/ui/local-time";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { RefreshButton } from "@/components/ui/refresh-button";
import { RichText } from "@/components/ui/rich-text";
import { UntrustedText } from "@/components/ui/untrusted-text";
import { useFocusOnMount } from "@/components/ui/use-focus-on-mount";
import { findSessionAnalysis } from "@/features/emails/email-rows";
import { RecordButtons } from "@/features/records/record-buttons";
import { RecordDialog, type RecordChange } from "@/features/records/record-dialog";
import { RecordOutcome } from "@/features/records/record-outcome";
import type { Result } from "@/lib/domain/errors";
import type { Analysis, StoredAnalysis } from "@/lib/domain/types";
import { t } from "@/lib/texts";
import { useAnalysisActions, useAnalysisState, type SessionAnalysis } from "./analysis-store";
import { ResultView } from "./result/result-view";

interface AnalysisDetailProps {
  id: number;
  stored: Result<StoredAnalysis>;
}

/**
 * One email. The database keeps the decision, the links and the attachments; if
 * this tab ran the analysis, it adds the reasons and the other details that only
 * the answer to the upload had. Only the decision can change afterwards, so that
 * always comes from the database.
 */
export function AnalysisDetail({ id, stored }: AnalysisDetailProps) {
  const { analyses } = useAnalysisState();
  const { recordChanged } = useAnalysisActions();
  const router = useRouter();
  const [change, setChange] = useState<RecordChange | null>(null);
  const [released, setReleased] = useState<RecordChange | null>(null);
  const [isDeleted, setIsDeleted] = useState(false);

  const record = stored.ok ? withRelease(stored.data, released) : null;
  const session = findInSession(id, record, analyses);
  const isReleasedElsewhere =
    record?.decision === "DELIVER" && session?.analysis.decision === "QUARANTINE";

  useEffect(() => {
    if (isReleasedElsewhere) recordChanged("release", id);
  }, [id, isReleasedElsewhere, recordChanged]);

  if (isDeleted) return <Deleted />;

  const analysis: Analysis | null =
    session && record
      ? { ...session.analysis, decision: record.decision }
      : (session?.analysis ?? record);
  const analyzedAt = record?.analyzedAt ?? session?.analyzedAt;
  const isMissing = !stored.ok && stored.error.code === "record_not_found";

  const another = (className?: string) => (
    <Link href="/analysis" className={buttonClass("primary", className)}>
      {t.result.another}
    </Link>
  );

  if (!analysis) {
    return (
      <>
        <PageHeader title={t.result.title} hasWayBack />
        {isMissing ? (
          <EmptyState icon={FileSearch} as="h2" title={t.result.notFound.title} action={another()}>
            {t.result.notFound.body}
          </EmptyState>
        ) : (
          !stored.ok && (
            <div className="flex flex-col gap-6">
              {released && <RecordOutcome change={released} onDismiss={() => setReleased(null)} />}
              <ApiErrorNotice error={stored.error} action={<RefreshButton purpose="retry" />} />
            </div>
          )
        )}
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={t.result.title}
        hasWayBack
        description={
          <>
            {session && (
              <>
                <UntrustedText value={session.fileName} maxLength={200} />
                <br />
              </>
            )}
            {analyzedAt && (
              <RichText
                template={t.result.analyzedAt}
                values={{ time: <LocalTime iso={analyzedAt} className="tabular-nums" /> }}
              />
            )}
          </>
        }
        actions={another("max-md:hidden")}
      />
      <ResultView
        analysis={analysis}
        source={{ fileName: session?.fileName ?? null, analyzedAt: analyzedAt ?? null }}
        isStoredCopy={!session}
        notice={
          isMissing ? (
            <Notice>{t.result.sessionCopy}</Notice>
          ) : (
            !stored.ok && (
              <ApiErrorNotice error={stored.error} action={<RefreshButton purpose="retry" />}>
                {t.result.tabCopy}{" "}
                {analysis.decision === "QUARANTINE" && t.result.actionsNeedRecord}
              </ApiErrorNotice>
            )
          )
        }
        actions={
          // Not offered while the record cannot be read: the button would fail.
          record?.decision === "QUARANTINE" && (
            <RecordButtons
              email={{
                id,
                sender: analysis.email.sender,
                subject: analysis.email.subject,
                analyzedAt: record.analyzedAt,
              }}
              onAsk={setChange}
            />
          )
        }
      />
      {/* On a phone it follows when the result has been read. */}
      {another("min-h-11 w-full md:hidden")}
      {change && (
        <RecordDialog
          change={change}
          onClose={() => setChange(null)}
          onDone={(finished) => {
            setChange(null);
            if (finished.action === "delete") setIsDeleted(true);
            else setReleased(finished);
            router.refresh();
          }}
        />
      )}
    </>
  );
}

/**
 * A release counts from the moment the API has confirmed it, not only once the
 * record has been read again. The time makes sure that it is the same record.
 */
function withRelease(record: StoredAnalysis, released: RecordChange | null): StoredAnalysis {
  const isSame = released !== null && released.email.analyzedAt === record.analyzedAt;
  return isSame ? { ...record, decision: "DELIVER" } : record;
}

function findInSession(
  id: number,
  record: StoredAnalysis | null,
  analyses: readonly SessionAnalysis[],
): SessionAnalysis | null {
  if (!record) return analyses.find(({ analysis }) => analysis.id === id) ?? null;
  const { sender, subject } = record.email;
  return findSessionAnalysis({ id, sender, subject, riskScore: record.riskScore }, analyses);
}

function Deleted() {
  const message = useFocusOnMount<HTMLDivElement>();
  return (
    <>
      <PageHeader title={t.result.title} hasWayBack />
      <div ref={message} tabIndex={-1}>
        <EmptyState
          icon={Trash2}
          as="h2"
          title={t.result.deleted.title}
          action={
            <Link href="/quarantine" className={buttonClass("secondary")}>
              {t.result.deleted.action}
            </Link>
          }
        >
          {t.result.deleted.body}
        </EmptyState>
      </div>
    </>
  );
}
