import type { SessionAnalysis } from "@/features/analysis/analysis-store";
import type { Reason } from "@/lib/domain/reasons";
import type { StoredEmail } from "@/lib/domain/types";

/** One line in a list of emails. */
export interface EmailRow extends StoredEmail {
  /** Null when this tab did not run the analysis: the API does not store them. */
  reasons: Reason[] | null;
}

export function rowsFromSession(analyses: readonly SessionAnalysis[]): EmailRow[] {
  return analyses.map(({ analyzedAt, analysis }) => ({
    id: analysis.id,
    sender: analysis.email.sender,
    subject: analysis.email.subject,
    analyzedAt,
    riskScore: analysis.riskScore,
    decision: analysis.decision,
    reasons: analysis.reasons,
  }));
}

/**
 * The full analysis of a stored email, if this tab ran it. The id alone is not
 * proof, because numbers start again when the database is reset. Showing the
 * reasons of another email would be worse than showing none. The decision may
 * differ: it changes when an email is released.
 */
export function findSessionAnalysis(
  email: Pick<StoredEmail, "id" | "sender" | "subject" | "riskScore">,
  analyses: readonly SessionAnalysis[],
): SessionAnalysis | null {
  const match = analyses.find(
    ({ analysis }) =>
      analysis.id === email.id &&
      analysis.email.sender === email.sender &&
      analysis.email.subject === email.subject &&
      analysis.riskScore === email.riskScore,
  );
  return match ?? null;
}

export function withReasons(
  emails: readonly StoredEmail[],
  analyses: readonly SessionAnalysis[],
): EmailRow[] {
  return emails.map((email) => ({
    ...email,
    reasons: findSessionAnalysis(email, analyses)?.analysis.reasons ?? null,
  }));
}
