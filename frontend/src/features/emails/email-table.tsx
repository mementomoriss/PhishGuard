import type { Ref } from "react";
import { Cell, COLUMN, HeadCell, Row, RowHeadCell, Table, TableHead } from "@/components/ui/table";
import { cx } from "@/lib/cx";
import type { StoredEmail } from "@/lib/domain/types";
import { t } from "@/lib/texts";
import { AnalyzedAt, Decision, EmailIdentity, FoldedDate, Score } from "./email-cells";

interface EmailTableProps {
  caption: string;
  emails: readonly StoredEmail[];
  rowsRef?: Ref<HTMLTableSectionElement>;
}

/** Emails with the time, the score and the decision. A phone has <EmailList> instead. */
export function EmailTable({ caption, emails, rowsRef }: EmailTableProps) {
  return (
    <Table caption={caption} className="max-md:hidden">
      <TableHead>
        <HeadCell>{t.table.email}</HeadCell>
        <HeadCell className={cx(COLUMN.date, "@max-table-md:hidden")}>{t.table.analyzed}</HeadCell>
        <HeadCell className={COLUMN.score}>{t.table.score}</HeadCell>
        <HeadCell className={COLUMN.decision}>{t.table.decision}</HeadCell>
      </TableHead>
      <tbody ref={rowsRef}>
        {emails.map((email) => (
          <Row key={email.id} className="transition-colors hover:bg-hover">
            <RowHeadCell>
              <EmailIdentity email={email} />
              <FoldedDate iso={email.analyzedAt} />
            </RowHeadCell>
            <Cell className="text-muted @max-table-md:hidden">
              <AnalyzedAt iso={email.analyzedAt} />
            </Cell>
            <Cell>
              <Score score={email.riskScore} />
            </Cell>
            <Cell>
              <Decision email={email} />
            </Cell>
          </Row>
        ))}
      </tbody>
    </Table>
  );
}
