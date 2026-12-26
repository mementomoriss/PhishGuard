"use client";

import { FileText, MailPlus, X } from "lucide-react";
import { useState, type DragEvent, type ReactNode, type RefObject } from "react";
import { Button, buttonClass, ROUND_ON_PHONE } from "@/components/ui/button";
import { UntrustedText } from "@/components/ui/untrusted-text";
import { cx } from "@/lib/cx";
import { EMAIL_FILE_ACCEPT } from "@/lib/domain/email-file";
import { splitFileName } from "@/lib/domain/file-name";
import { format, formatBytes } from "@/lib/format";
import { capText, revealAsText } from "@/lib/security/hidden-characters";
import { t } from "@/lib/texts";

/** The input itself is invisible, so its focus shows on the button that stands for it. */
export const FOCUS_OF_INPUT = cx(
  "group-has-[[type=file]:focus-visible]/picker:outline-2",
  "group-has-[[type=file]:focus-visible]/picker:outline-offset-2",
  "group-has-[[type=file]:focus-visible]/picker:outline-text",
);

interface FilePickerProps {
  id: string;
  inputRef: RefObject<HTMLInputElement | null>;
  /** Id of the error message, when the file is the problem. */
  errorId: string | undefined;
  file: File | null;
  maxUploadBytes: number;
  onPick: (files: File[]) => void;
  onRemove: () => void;
  /** What can be done with the chosen file. It stands below it in the same frame. */
  children: ReactNode;
}

/**
 * One native file input does all the work. The drop area and both of its buttons are
 * labels for it, so mouse, keyboard and screen reader use the same control. It is
 * emptied after every choice and then reports "no file chosen" itself, so the name
 * of the file belongs to its description.
 *
 * The frame keeps its height when a file is chosen or dragged over it, so nothing
 * below it moves. On a phone it is a plain panel, because nothing can be dropped there,
 * and what comes with the file takes the room it needs.
 */
export function FilePicker({
  id,
  inputRef,
  errorId,
  file,
  maxUploadBytes,
  onPick,
  onRemove,
  children,
}: FilePickerProps) {
  const [isDragging, setIsDragging] = useState(false);

  const actionId = `${id}-action`;
  const askId = `${id}-ask`;
  const nameId = `${id}-name`;
  const limitId = `${id}-limit`;
  const spokenName = file ? capText(revealAsText(file.name), 200).shown : "";

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setIsDragging(false);
    // Dropped text or a link brings no file and must not remove the chosen one.
    const files = [...event.dataTransfer.files];
    if (files.length > 0) onPick(files);
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
        setIsDragging(true);
      }}
      onDragLeave={(event) => {
        const goesTo = event.relatedTarget;
        if (!(goesTo instanceof Node && event.currentTarget.contains(goesTo))) setIsDragging(false);
      }}
      onDrop={handleDrop}
      className={cx(
        "group/picker relative flex min-h-64 lg:max-xl:min-h-68 flex-col overflow-hidden rounded-panel border transition-colors max-md:min-h-0 max-md:border-0 max-md:bg-canvas",
        isDragging
          ? "border-text"
          : file
            ? "border-line"
            : "border-dashed border-control bg-canvas hover:bg-selected",
      )}
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={EMAIL_FILE_ACCEPT}
        aria-labelledby={actionId}
        aria-describedby={cx(file ? nameId : askId, limitId, errorId)}
        aria-invalid={errorId ? true : undefined}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          // Lets the same file be chosen again after it was fixed on disk.
          event.target.value = "";
          if (files.length > 0) onPick(files);
        }}
        // The browser scrolls to it, so on a phone it stands where its focus shows.
        className={cx("sr-only", file && "max-md:bottom-4")}
      />
      <p role="status" className="sr-only">
        {spokenName && format(t.analysis.selected, { name: spokenName })}
      </p>
      {file ? (
        <>
          <div className="flex flex-1 flex-wrap items-center gap-4 px-6 py-5 max-md:flex-nowrap max-md:gap-3 max-md:p-4 tiny:flex-wrap">
            <span className="shrink-0 max-md:grid max-md:size-10 max-md:place-items-center max-md:rounded-control max-md:bg-selected tiny:hidden">
              <FileText
                aria-hidden
                className="size-7 text-muted max-md:size-5.5"
                strokeWidth={1.75}
              />
            </span>
            <div className="min-w-0 flex-1 basis-40 max-md:basis-0 tiny:basis-full">
              <FileName id={nameId} name={file.name} />
              <p id={limitId} className="text-label text-muted tabular-nums">
                {formatBytes(file.size)}
              </p>
            </div>
            <div className="flex gap-2">
              {/* On a phone it stands with the other buttons, see <UploadForm>. */}
              <label
                id={actionId}
                htmlFor={id}
                className={buttonClass(
                  "secondary",
                  cx("cursor-pointer max-md:hidden", FOCUS_OF_INPUT),
                )}
              >
                {t.analysis.replace}
              </label>
              <Button
                aria-label={format(t.analysis.removeFile, { name: spokenName })}
                onClick={onRemove}
                className={cx(ROUND_ON_PHONE, "max-md:min-h-0 max-md:px-0")}
              >
                {/* Not a bin: nothing is deleted, the file just is not chosen any more. */}
                <X aria-hidden className="size-4 max-md:size-5" />
                <span className="max-md:hidden">{t.analysis.remove}</span>
              </Button>
            </div>
          </div>
          {children}
        </>
      ) : (
        <label
          htmlFor={id}
          className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-1 p-6 text-center max-md:p-4 max-md:pt-7 max-md:short:pt-4"
        >
          <span className="mb-2 max-md:mb-3 max-md:grid max-md:size-16 max-md:place-items-center max-md:rounded-full max-md:bg-selected max-md:short:hidden">
            <MailPlus
              aria-hidden
              className="size-7 text-muted max-md:text-text"
              strokeWidth={1.75}
            />
          </span>
          <span id={askId} className="text-section font-semibold max-md:font-bold">
            <span className="pointer-coarse:hidden">{t.analysis.drop}</span>
            <span className="hidden pointer-coarse:inline">{t.analysis.choose}</span>
          </span>
          <span id={limitId} className="text-label text-muted">
            {format(t.analysis.limit, { limit: formatBytes(maxUploadBytes) })}
          </span>
          <span
            id={actionId}
            className={buttonClass(
              "primary",
              cx("mt-4 min-w-40 max-md:mt-5 max-md:min-h-11 max-md:w-full", FOCUS_OF_INPUT),
            )}
          >
            {t.analysis.browse}
          </span>
        </label>
      )}
      {isDragging && (
        // Laid over the content and not in its place: if that went away under the
        // pointer, the browser would not say when the file is dragged out again.
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-selected p-6 text-center"
        >
          <MailPlus className="size-7 text-muted" strokeWidth={1.75} />
          <p className="text-section font-semibold">{t.analysis.dropActive}</p>
        </div>
      )}
    </div>
  );
}

function FileName({ id, name }: { id: string; name: string }) {
  const { base, extension } = splitFileName(name);
  return (
    <p id={id} className="wrap-untrusted text-section font-semibold max-md:text-lead">
      <UntrustedText value={base} maxLength={200} />
      {extension}
    </p>
  );
}
