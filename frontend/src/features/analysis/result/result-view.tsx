import type { ReactNode } from "react";
import type { Analysis } from "@/lib/domain/types";
import { Attachments } from "./attachments";
import { EmailDetails, EmailHeading } from "./email-details";
import { Links } from "./links";
import { PmgVerdict } from "./pmg-verdict";
import { Reasons } from "./reasons";
import { Verdict } from "./verdict";

export interface ResultSource {
  /** Known only in the tab that ran the analysis. */
  fileName: string | null;
  analyzedAt: string | null;
}

interface ResultViewProps {
  analysis: Analysis;
  source: ResultSource;
  /** Read back from the database, which keeps less than an analysis returns. */
  isStoredCopy: boolean;
  /** Says where this copy comes from, if that needs saying. */
  notice: ReactNode;
  /** What can be done with the email. */
  actions: ReactNode;
}

/** Decision first, then why, then the evidence. */
export function ResultView({ analysis, source, isStoredCopy, notice, actions }: ResultViewProps) {
  return (
    <div className="flex flex-col gap-8 max-md:gap-0">
      <div className="flex flex-col gap-4 max-md:gap-3.5 max-md:pb-4">
        <EmailHeading analysis={analysis} />
        <Verdict key={analysis.decision} analysis={analysis} actions={actions} />
      </div>
      {analysis.email.subject && (
        <div className="max-md:pb-4">
          <PmgVerdict
            key={analysis.id}
            subject={analysis.email.subject}
            analyzedAt={source.analyzedAt}
          />
        </div>
      )}
      {notice && <div className="max-md:pb-4">{notice}</div>}
      <div className="grid gap-8 max-md:gap-0 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="flex min-w-0 flex-col gap-8 max-md:gap-0">
          <Reasons analysis={analysis} />
          <Links links={analysis.links} virusTotal={analysis.virusTotal} />
          <Attachments attachments={analysis.attachments} />
        </div>
        <EmailDetails analysis={analysis} source={source} isStoredCopy={isStoredCopy} />
      </div>
    </div>
  );
}
