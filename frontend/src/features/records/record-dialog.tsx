"use client";

import { LockOpen, Trash2, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ApiErrorNotice } from "@/components/ui/api-error-notice";
import { Button } from "@/components/ui/button";
import { ignoreSecondTap } from "@/components/ui/second-tap";
import { Sender } from "@/components/ui/sender";
import { SHEET_SHAPE } from "@/components/ui/sheet";
import { SteadyLabel } from "@/components/ui/steady-label";
import { UntrustedText } from "@/components/ui/untrusted-text";
import { useAnalysisActions } from "@/features/analysis/analysis-store";
import { requestRecordAction, type RecordAction } from "@/lib/api/client";
import { cx } from "@/lib/cx";
import type { ApiError, ApiErrorCode } from "@/lib/domain/errors";
import type { StoredEmail } from "@/lib/domain/types";
import { t } from "@/lib/texts";

/** What the user asked to do, before it is confirmed. */
export interface RecordChange {
  action: RecordAction;
  email: Pick<StoredEmail, "id" | "sender" | "subject" | "analyzedAt">;
  /** The button that was pressed. Safari does not focus it by itself. */
  opener: HTMLElement;
}

/** Someone else was faster. Trying again cannot help. */
const OUTDATED: ReadonlySet<ApiErrorCode> = new Set(["record_not_found", "not_quarantined"]);

const ICONS: Record<RecordAction, LucideIcon> = { release: LockOpen, delete: Trash2 };

interface RecordDialogProps {
  change: RecordChange;
  onClose: () => void;
  /** The record is changed; what the page shows still has to be read again. */
  onDone: (change: RecordChange) => void;
}

/**
 * Asks before a stored record is changed, because the API has no way back. It
 * starts on Cancel and stays open until the API has answered. On a phone Cancel
 * stands lowest, in the easiest place to reach.
 */
export function RecordDialog({ change, onClose, onDone }: RecordDialogProps) {
  const { recordChanged } = useAnalysisActions();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const isSent = useRef(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const id = useId();

  const { action, email, opener } = change;
  const text = t.record[action];
  const Icon = ICONS[action];
  const isOutdated = error !== null && OUTDATED.has(error.code);
  const isInDoubt = error?.maybeDone === true;

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    return () => ignoreSecondTap(document.body);
  }, []);

  // The button that was pressed is gone then.
  useEffect(() => {
    if (isOutdated) closeButton.current?.focus();
  }, [isOutdated]);

  // The message must not hide behind the buttons, which stay in view on a phone. And it
  // may come so fast that the second tap of a double tap would send the request again.
  useEffect(() => {
    if (!error || !dialog.current) return;
    dialog.current.scrollTop = dialog.current.scrollHeight;
    ignoreSecondTap(dialog.current);
  }, [error]);

  async function confirm() {
    // The ref, unlike state, is already set when a second click arrives.
    if (isSent.current) return;
    isSent.current = true;
    setIsSending(true);
    const result = await requestRecordAction(action, email);
    isSent.current = false;
    setIsSending(false);

    if (result.ok) {
      recordChanged(action, email.id);
      onDone(change);
      return;
    }
    setError(result.error);
    if (result.error.code === "not_quarantined") recordChanged("release", email.id);
  }

  return (
    <dialog
      ref={dialog}
      role="alertdialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      // Browsers let a second Escape close a dialog in spite of onCancel.
      onKeyDown={(event) => {
        if (isSending && event.key === "Escape") event.preventDefault();
      }}
      onCancel={(event) => {
        if (isSending) event.preventDefault();
      }}
      onClose={() => {
        // Closed in a way that cannot be prevented: the answer is still to come.
        if (isSent.current) {
          dialog.current?.showModal();
          return;
        }
        // Only now, so that the answer can be read first.
        if (isOutdated || isInDoubt) router.refresh();
        opener.focus();
        onClose();
      }}
      className={cx(SHEET_SHAPE, "p-5 max-md:px-4 max-md:pb-0 max-md:short:pt-3")}
    >
      <span
        aria-hidden
        className={cx(
          // Only where the text needs none of its room.
          "mx-auto mb-3 grid size-12 place-items-center rounded-full md:hidden [@media(height<38rem)]:hidden",
          action === "delete" ? "bg-danger-tint text-danger-text" : "bg-selected",
        )}
      >
        <Icon className="size-6" />
      </span>
      <h2
        id={`${id}-title`}
        className="text-section font-semibold max-md:text-center max-md:font-bold"
      >
        {text.title}
      </h2>
      <div className="my-3 border-y border-line py-2.5 max-md:rounded-control max-md:border-0 max-md:bg-canvas max-md:px-3 max-md:py-2.5 max-md:short:my-2 max-md:short:py-2">
        <p
          className={cx(
            "wrap-untrusted font-medium max-md:font-semibold",
            !email.subject && "text-muted",
          )}
        >
          {email.subject ? (
            <UntrustedText value={email.subject} maxLength={200} />
          ) : (
            t.common.noSubject
          )}
        </p>
        <p className="wrap-untrusted text-label text-muted">
          <Sender value={email.sender} />
        </p>
      </div>
      <p id={`${id}-text`}>{text.body}</p>
      {error && (
        <div className="pt-4">
          <ApiErrorNotice error={error}>
            {isInDoubt ? t.record.uncertain : undefined}
          </ApiErrorNotice>
        </div>
      )}
      {/* Always in view on a phone: the focus starts on Cancel, but the question is read first. */}
      <div className="flex flex-wrap justify-end gap-2 pt-5 max-md:sticky max-md:bottom-0 max-md:flex-col-reverse max-md:flex-nowrap max-md:bg-raised max-md:pt-4 max-md:pb-[calc(var(--spacing-safe-bottom)+1rem)] max-md:*:min-h-11 max-md:short:flex-row max-md:short:pt-3 max-md:short:pb-[calc(var(--spacing-safe-bottom)+0.75rem)] max-md:short:*:min-h-control max-md:short:*:flex-1 low:static">
        <Button
          ref={closeButton}
          aria-disabled={isSending}
          onClick={() => !isSending && dialog.current?.close()}
        >
          {isOutdated || isInDoubt ? t.common.close : t.record.cancel}
        </Button>
        {!isOutdated && (
          <Button
            variant="primary"
            isDeleting={action === "delete"}
            aria-disabled={isSending}
            onClick={confirm}
          >
            <SteadyLabel options={[text.button, text.pending, t.common.tryAgain]}>
              {isSending ? text.pending : error ? t.common.tryAgain : text.button}
            </SteadyLabel>
          </Button>
        )}
      </div>
    </dialog>
  );
}
