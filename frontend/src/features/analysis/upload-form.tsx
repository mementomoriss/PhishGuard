"use client";

import { Check } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { ApiErrorNotice } from "@/components/ui/api-error-notice";
import { cx } from "@/lib/cx";
import { checkEmailFile } from "@/lib/domain/email-file";
import type { ApiError, ApiErrorCode } from "@/lib/domain/errors";
import { format, formatBytes } from "@/lib/format";
import { t } from "@/lib/texts";
import { useAnalysisActions, useAnalysisState } from "./analysis-store";
import { FilePicker, FOCUS_OF_INPUT } from "./file-picker";

/** Not the fault of the file: the same one may well work the next time. */
const FILE_IS_FINE: ReadonlySet<ApiErrorCode> = new Set([
  "unreachable",
  "timeout",
  "analysis_failed",
  "server_error",
  "invalid_response",
  "offline",
  "cancelled",
]);

/**
 * One step at a time: first there is only a file to choose. The option and the button
 * that sends it come with the file, in the same frame.
 */
export function UploadForm({ maxUploadBytes }: { maxUploadBytes: number }) {
  const { draft, job } = useAnalysisState();
  const { updateDraft, start, markFailureSeen } = useAnalysisActions();
  const [problem, setProblem] = useState<ApiError | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const failure = useRef<HTMLDivElement>(null);
  const id = useId();

  const jobError = job.status === "failed" ? job.error : null;
  const error = problem ?? jobError;
  const errorId = error ? `${id}-error` : undefined;

  // The form returns in place of the waiting panel, where the focus was.
  useEffect(() => {
    if (!jobError) return;
    failure.current?.focus();
    markFailureSeen();
  }, [jobError, markFailureSeen]);

  function adviceFor({ code, maybeDone }: ApiError): string | undefined {
    if (code === "too_large") {
      return format(t.errors.too_large.body, { limit: formatBytes(maxUploadBytes) });
    }
    if (code === "rejected") return t.errors.analysisRejected;
    if (code === "timeout") return t.errors.analysisTimeout;
    if (maybeDone) return `${t.errors[code].body} ${t.errors.maybeStored}`;
    return undefined;
  }

  function pick(files: File[]) {
    const [file] = files;
    const code = files.length > 1 ? "multiple_files" : file && checkEmailFile(file, maxUploadBytes);
    setProblem(code ? { code } : null);
    updateDraft({ file: code ? null : (file ?? null) });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (draft.file) void start(draft.file, { checkVirusTotal: draft.checkVirusTotal });
  }

  const notice = error && (
    <div id={errorId} ref={failure} tabIndex={-1}>
      <ApiErrorNotice error={error}>{adviceFor(error)}</ApiErrorNotice>
    </div>
  );

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label={t.analysis.file}
      // After an analysis was cancelled it comes back under the finger.
      className={cx("flex flex-col gap-3", jobError && "animate-open")}
    >
      <FilePicker
        id={`${id}-file`}
        inputRef={input}
        errorId={error && !FILE_IS_FINE.has(error.code) ? errorId : undefined}
        file={draft.file}
        maxUploadBytes={maxUploadBytes}
        onPick={pick}
        onRemove={() => {
          setProblem(null);
          updateDraft({ file: null });
          input.current?.focus();
        }}
      >
        {notice && <div className="px-6 pb-5 max-md:px-4 max-md:pb-4">{notice}</div>}
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-line bg-canvas px-6 py-4 max-md:mx-4 max-md:px-0 max-md:pt-2">
          <div className="min-w-0 flex-1 basis-72">
            <label className="flex min-h-control w-fit items-center gap-3 font-medium max-md:min-h-11 max-md:font-semibold">
              {/* Drawn here, because a browser fills an empty box with grey in the dark. */}
              <span className="relative size-4.5 shrink-0 max-md:size-5">
                <input
                  type="checkbox"
                  checked={draft.checkVirusTotal}
                  onChange={(event) => updateDraft({ checkVirusTotal: event.target.checked })}
                  aria-describedby={`${id}-virustotal-note`}
                  className="peer block size-full appearance-none rounded-chip border border-control bg-surface transition-colors checked:border-brand checked:bg-brand"
                />
                <Check
                  aria-hidden
                  className="pointer-events-none absolute inset-0.5 size-3.5 text-on-brand not-peer-checked:hidden max-md:size-4"
                  strokeWidth={3}
                />
              </span>
              {t.analysis.virusTotal}
            </label>
            <p
              id={`${id}-virustotal-note`}
              className="max-w-prose pl-7.5 text-label text-muted max-md:pl-8"
            >
              {t.analysis.virusTotalNote}
            </p>
          </div>
          <div className="contents max-md:flex max-md:w-full max-md:flex-col max-md:gap-2">
            <Button type="submit" variant="primary" className="min-w-44 max-md:min-h-11">
              {t.analysis.submit}
            </Button>
            <label
              htmlFor={`${id}-file`}
              className={buttonClass(
                "secondary",
                cx("cursor-pointer max-md:min-h-11 md:hidden", FOCUS_OF_INPUT),
              )}
            >
              {t.analysis.replace}
            </label>
          </div>
        </div>
      </FilePicker>
      {!draft.file && notice}
    </form>
  );
}
