"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ApiErrorNotice } from "@/components/ui/api-error-notice";
import { Notice } from "@/components/ui/notice";
import { RefreshButton } from "@/components/ui/refresh-button";
import { RecordDialog, type RecordChange } from "@/features/records/record-dialog";
import { RecordOutcome } from "@/features/records/record-outcome";
import type { Result } from "@/lib/domain/errors";
import type { QuarantinePage } from "@/lib/domain/types";
import { t } from "@/lib/texts";
import { quarantineHref } from "./page-href";
import { QuarantineList } from "./quarantine-list";

interface QuarantineProps {
  list: Result<QuarantinePage>;
  page: number;
  pageSize: number;
  /** When the server read the list. */
  loadedAt: string;
}

/**
 * Asks before a record is changed and says that it was. This also stands when the list
 * cannot be read again afterwards: otherwise an error message would take the place of the
 * confirmation, and a deletion would look as if it had failed.
 */
export function Quarantine({ list, page, pageSize, loadedAt }: QuarantineProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [change, setChange] = useState<RecordChange | null>(null);
  const [done, setDone] = useState<RecordChange | null>(null);

  function finish(finished: RecordChange) {
    setChange(null);
    setDone(finished);
    // A page that held only this email does not exist any more. Whoever has left the
    // quarantine meanwhile is not brought back to it.
    const isHere = window.location.pathname === "/quarantine";
    const wasLast = list.ok && list.data.emails.length === 1;
    if (isHere && page > 1 && wasLast) {
      router.replace(quarantineHref(searchParams, page - 1));
    } else {
      router.refresh();
    }
  }

  return (
    <div className="flex flex-col gap-6 max-md:gap-3">
      {list.ok && (
        // On a phone it stands below the list, and in the window that asks.
        <div className="max-md:hidden">
          <Notice tone="note">{t.quarantine.recordsOnly}</Notice>
        </div>
      )}
      {done && <RecordOutcome key={done.email.id} change={done} onDismiss={() => setDone(null)} />}
      {list.ok ? (
        <QuarantineList
          emails={list.data.emails}
          total={list.data.total}
          page={page}
          pageSize={pageSize}
          loadedAt={loadedAt}
          onAsk={setChange}
        />
      ) : (
        <ApiErrorNotice error={list.error} action={<RefreshButton purpose="retry" />} />
      )}
      {change && <RecordDialog change={change} onClose={() => setChange(null)} onDone={finish} />}
    </div>
  );
}
