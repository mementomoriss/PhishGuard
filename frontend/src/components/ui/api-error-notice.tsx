import type { ReactNode } from "react";
import { RecheckBackend } from "@/components/backend-status-provider";
import type { ApiError } from "@/lib/domain/errors";
import { format } from "@/lib/format";
import { t } from "@/lib/texts";
import { Notice } from "./notice";

interface ApiErrorNoticeProps {
  error: ApiError;
  action?: ReactNode;
  /** Replaces the general advice where the page can say something better. */
  children?: ReactNode;
}

/** What happened, what to do about it, and the technical facts for a report. */
export function ApiErrorNotice({ error, action, children }: ApiErrorNoticeProps) {
  const message = t.errors[error.code];
  const facts = [
    error.status && format(t.errors.status, { status: error.status }),
    error.fields?.length && format(t.errors.fields, { fields: error.fields.join(", ") }),
  ].filter(Boolean);
  const isConnectionProblem = error.code === "unreachable" || error.code === "timeout";

  return (
    <Notice tone="error" title={message.title} action={action}>
      <p>{children ?? message.body}</p>
      {facts.length > 0 && <p className="wrap-untrusted text-label">{facts.join(". ")}</p>}
      {isConnectionProblem && <RecheckBackend />}
    </Notice>
  );
}
