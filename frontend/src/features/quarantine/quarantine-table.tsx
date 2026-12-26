import type { RefCallback } from "react";
import { Cell, COLUMN, HeadCell, Row, RowHeadCell, Table, TableHead } from "@/components/ui/table";
import { AnalyzedAt, EmailIdentity, FoldedDate, Score } from "@/features/emails/email-cells";
import { EmailItem, EmailList } from "@/features/emails/email-list";
import type { EmailRow } from "@/features/emails/email-rows";
import { sortByWeight } from "@/features/emails/reason-order";
import { ReasonText } from "@/features/emails/reason-text";
import { RecordButtons } from "@/features/records/record-buttons";
import type { RecordChange } from "@/features/records/record-dialog";
import { cx } from "@/lib/cx";
import type { Reason } from "@/lib/domain/reasons";
import { format } from "@/lib/format";
import { t } from "@/lib/texts";

const REASONS_PER_ROW = 2;

interface QuarantineTableProps {
  rows: readonly EmailRow[];
  /** Belongs on both forms of the list, see `useShowMore`. */
  listRef: RefCallback<HTMLElement>;
  loadedAt: string;
  onAsk: (change: RecordChange) => void;
}

export function QuarantineTable({ rows, listRef, loadedAt, onAsk }: QuarantineTableProps) {
  return (
    <>
      <EmailList label={t.quarantine.title} listRef={listRef}>
        {rows.map((row) => (
          <EmailItem
            key={row.id}
            email={row}
            now={loadedAt}
            actions={<RecordButtons email={row} onAsk={onAsk} />}
          >
            {row.reasons && <TopReasons reasons={row.reasons} shown={1} />}
          </EmailItem>
        ))}
      </EmailList>
      <Table caption={t.quarantine.title} className="max-md:hidden">
        <TableHead>
          <HeadCell>{t.table.email}</HeadCell>
          <HeadCell className={cx(COLUMN.date, "@max-table-md:hidden")}>
            {t.table.analyzed}
          </HeadCell>
          <HeadCell className={COLUMN.score}>{t.table.score}</HeadCell>
          <HeadCell className="w-px @max-table-lg:hidden">{t.table.actions}</HeadCell>
        </TableHead>
        <tbody ref={listRef}>
          {rows.map((row) => (
            <Row key={row.id} className="transition-colors hover:bg-hover">
              <RowHeadCell>
                <EmailIdentity email={row} />
                {row.reasons && <TopReasons reasons={row.reasons} shown={REASONS_PER_ROW} />}
                <FoldedDate iso={row.analyzedAt} />
                <div className="flex flex-wrap gap-2 pt-3 @table-lg:hidden">
                  <RecordButtons email={row} onAsk={onAsk} />
                </div>
              </RowHeadCell>
              <Cell className="text-muted @max-table-md:hidden">
                <AnalyzedAt iso={row.analyzedAt} />
              </Cell>
              <Cell>
                <Score score={row.riskScore} />
              </Cell>
              <Cell className="@max-table-lg:hidden">
                <div className="flex gap-2">
                  <RecordButtons email={row} onAsk={onAsk} />
                </div>
              </Cell>
            </Row>
          ))}
        </tbody>
      </Table>
    </>
  );
}

interface TopReasonsProps {
  reasons: readonly Reason[];
  /** How many of them; the others are only counted. */
  shown: number;
}

/**
 * The heaviest reasons, under the email. They have no column, because most rows
 * could only say that the API did not store any. The full list is in the analysis.
 */
function TopReasons({ reasons, shown }: TopReasonsProps) {
  const others = reasons.length - shown;
  return (
    <ul className="wrap-untrusted flex flex-col gap-0.5 pt-2 text-label">
      {sortByWeight(reasons)
        .slice(0, shown)
        .map((reason, index) => (
          <li key={index}>
            <ReasonText reason={reason} />
          </li>
        ))}
      {others > 0 && (
        <li className="text-muted">{format(t.quarantine.moreReasons, { count: others })}</li>
      )}
    </ul>
  );
}
