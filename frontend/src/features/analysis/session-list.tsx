import { useState } from "react";
import { SectionHeader } from "@/components/ui/section-header";
import { EmailItem, EmailList } from "@/features/emails/email-list";
import { rowsFromSession } from "@/features/emails/email-rows";
import { EmailTable } from "@/features/emails/email-table";
import { t } from "@/lib/texts";
import type { SessionAnalysis } from "./analysis-store";

interface SessionListProps {
  analyses: readonly SessionAnalysis[];
}

/** The way back to results that only this tab can show with their reasons. */
export function SessionList({ analyses }: SessionListProps) {
  const emails = rowsFromSession(analyses);
  const [openedAt] = useState(() => new Date().toISOString());
  return (
    <section aria-labelledby="session-title" className="phone-section">
      <SectionHeader
        id="session-title"
        title={t.analysis.session.title}
        note={t.analysis.session.note}
      />
      <EmailTable caption={t.analysis.session.title} emails={emails} />
      <EmailList label={t.analysis.session.title}>
        {emails.map((email) => (
          <EmailItem key={email.id} email={email} now={openedAt} />
        ))}
      </EmailList>
    </section>
  );
}
