import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { SectionHeader } from "@/components/ui/section-header";
import { Cell, HeadCell, Row, RowHeadCell, Table, TableHead } from "@/components/ui/table";
import { UntrustedText } from "@/components/ui/untrusted-text";
import { useShowMore } from "@/components/ui/use-show-more";
import { splitFileName } from "@/lib/domain/file-name";
import type { Attachment } from "@/lib/domain/types";
import { format, formatBytes, formatNumber } from "@/lib/format";
import { revealAsText } from "@/lib/security/hidden-characters";
import { t } from "@/lib/texts";

const ATTACHMENTS_PER_STEP = 25;

interface AttachmentsProps {
  attachments: readonly Attachment[];
}

export function Attachments({ attachments }: AttachmentsProps) {
  const { visible, remaining, showMore, listRef } = useShowMore(attachments, ATTACHMENTS_PER_STEP);
  return (
    <section aria-labelledby="attachments-title" className="phone-section">
      <SectionHeader
        id="attachments-title"
        title={
          <>
            {t.result.attachments}{" "}
            <span className="font-normal text-muted tabular-nums">
              {formatNumber(attachments.length)}
            </span>
          </>
        }
        note={attachments.length > 0 && t.result.attachmentsNote}
      />
      {attachments.length === 0 ? (
        <p className="text-muted">{t.result.noAttachments}</p>
      ) : (
        <Table caption={t.result.attachments}>
          <TableHead>
            <HeadCell>{t.result.attachmentName}</HeadCell>
            <HeadCell className="@max-table-md:hidden">{t.result.attachmentHash}</HeadCell>
            <HeadCell className="w-px pr-1.5 pl-0">
              <span className="sr-only">{t.result.copyHash}</span>
            </HeadCell>
          </TableHead>
          <tbody ref={listRef}>
            {visible.map((attachment, index) => {
              const { filename, contentType, size, sha256 } = attachment;
              const hash = sha256 ? (
                <span className="wrap-untrusted lookalikes-apart">{sha256}</span>
              ) : (
                t.common.notProvided
              );
              return (
                <Row key={index} className="align-top">
                  <RowHeadCell>
                    <AttachmentName filename={filename} />
                    {/* The database keeps neither. */}
                    {(contentType || size !== null) && (
                      <p className="wrap-untrusted text-label text-muted">
                        {contentType && <UntrustedText value={contentType} maxLength={120} />}
                        {contentType && size !== null && ", "}
                        {size !== null && formatBytes(size)}
                      </p>
                    )}
                    <p className="pt-1 text-label text-muted @table-md:hidden">
                      {t.result.attachmentHash}: {hash}
                    </p>
                  </RowHeadCell>
                  <Cell className="w-1/2 text-label text-muted @max-table-md:hidden">{hash}</Cell>
                  <Cell className="w-px pr-1.5 pl-0">
                    {sha256 && <CopyButton value={sha256} label={t.result.copyHash} />}
                  </Cell>
                </Row>
              );
            })}
          </tbody>
        </Table>
      )}
      {remaining > 0 && (
        <Button className="mt-3 max-md:w-full" onClick={showMore}>
          {format(t.common.showMore, { count: Math.min(remaining, ATTACHMENTS_PER_STEP) })}
        </Button>
      )}
    </section>
  );
}

/**
 * The extension decides what a file is, so it stands out: "invoice.pdf.exe" is a
 * program. Direction overrides that try to hide that are spelled out first.
 */
function AttachmentName({ filename }: { filename: string | null }) {
  if (!filename) return <span className="text-muted">{t.result.unnamedAttachment}</span>;
  const { base, extension } = splitFileName(filename);
  return (
    <span className="wrap-untrusted" title={revealAsText(filename)}>
      <UntrustedText value={base} maxLength={200} />
      {extension && (
        <UntrustedText
          value={extension}
          maxLength={40}
          className="inline-block max-w-full font-semibold"
        />
      )}
    </span>
  );
}
