import "server-only";

import { z } from "zod";
import { DECISIONS } from "@/lib/domain/decision";
import { ok, type Result } from "@/lib/domain/errors";
import { parseReason } from "@/lib/domain/reasons";
import { parseBackendTimestamp } from "@/lib/domain/timestamps";
import type {
  DashboardStats,
  QuarantinePage,
  StoredAnalysis,
  StoredEmail,
  ThreatReport,
} from "@/lib/domain/types";
import {
  averageScore,
  presence,
  recordId,
  score,
  sha256,
  text,
  toFileName,
  toLinkRisk,
  validate,
} from "./schema";

/** The endpoints of backend/main.py that read stored emails. */

const total = z.number().int().nonnegative();

/** One unreadable value leaves a gap in its line; it does not hide the list. */
const emailSchema = z.looseObject({
  id: recordId,
  sender: text.catch(null),
  subject: text.catch(null),
  risk_score: score.nullish().catch(null),
  decision: z.enum(DECISIONS).nullish().catch(null),
  created_at: z.unknown().optional(),
});

function toStoredEmail(raw: z.infer<typeof emailSchema>): StoredEmail {
  return {
    id: raw.id,
    sender: presence(raw.sender),
    subject: presence(raw.subject),
    analyzedAt: parseBackendTimestamp(raw.created_at),
    riskScore: raw.risk_score ?? null,
    decision: raw.decision ?? null,
  };
}

const statsSchema = z.looseObject({
  total_emails: total,
  delivered_emails: total,
  tagged_emails: total,
  quarantined_emails: total,
  average_risk_score: averageScore,
});

/** GET /dashboard/stats */
export function parseDashboardStats(payload: unknown): Result<DashboardStats> {
  const result = validate(statsSchema, payload);
  if (!result.ok) return result;
  return ok({
    total: result.data.total_emails,
    delivered: result.data.delivered_emails,
    tagged: result.data.tagged_emails,
    quarantined: result.data.quarantined_emails,
    averageRiskScore: result.data.average_risk_score,
  });
}

const recentSchema = z.looseObject({ emails: z.array(emailSchema) });

/** GET /dashboard/recent */
export function parseRecentEmails(payload: unknown): Result<StoredEmail[]> {
  const result = validate(recentSchema, payload);
  return result.ok ? ok(result.data.emails.map(toStoredEmail)) : result;
}

const quarantineSchema = z.looseObject({ total, emails: z.array(emailSchema) });

/** GET /quarantine */
export function parseQuarantine(payload: unknown): Result<QuarantinePage> {
  const result = validate(quarantineSchema, payload);
  if (!result.ok) return result;
  return ok({ total: result.data.total, emails: result.data.emails.map(toStoredEmail) });
}

const threatsSchema = z.looseObject({
  total_threats: total,
  tagged_emails: total,
  quarantined_emails: total,
  average_threat_risk: averageScore,
  top_threats: z.array(emailSchema),
});

/** GET /reports/threats */
export function parseThreatReport(payload: unknown): Result<ThreatReport> {
  const result = validate(threatsSchema, payload);
  if (!result.ok) return result;
  return ok({
    total: result.data.total_threats,
    tagged: result.data.tagged_emails,
    quarantined: result.data.quarantined_emails,
    averageRiskScore: result.data.average_threat_risk,
    top: result.data.top_threats.map(toStoredEmail),
  });
}

const recordSchema = z.looseObject({
  id: recordId,
  sender: text,
  recipient: text,
  subject: text,
  message_id: text,
  risk_score: score,
  decision: z.enum(DECISIONS),
  summary: z
    .looseObject({
      pmg_spam_score: z.number().nullish().catch(null),
      // Not sent today. API_INTEGRATION.md proposes to store the reasons here.
      reasons: z.array(z.string()).nullish().catch(null),
    })
    .nullish(),
  urls: z.array(
    z.looseObject({ url: z.string(), risk_score: score.nullish().catch(null), risk_level: text }),
  ),
  attachments: z.array(z.looseObject({ filename: text, sha256 })),
  created_at: z.unknown().optional(),
});

/** Only the time of the analysis from GET /emails/{id}, whatever the rest looks like. */
export function parseAnalyzedAt(payload: unknown): string | null {
  const isRecord = typeof payload === "object" && payload !== null && "created_at" in payload;
  return isRecord ? parseBackendTimestamp(payload.created_at) : null;
}

/** GET /emails/{id} */
export function parseStoredAnalysis(payload: unknown): Result<StoredAnalysis> {
  const result = validate(recordSchema, payload);
  if (!result.ok) return result;

  const { id, decision, risk_score, summary, urls, attachments, created_at, ...email } =
    result.data;
  return ok({
    id,
    decision,
    riskScore: risk_score,
    analyzedAt: parseBackendTimestamp(created_at),
    reasons: summary?.reasons?.map(parseReason) ?? null,
    email: {
      sender: presence(email.sender),
      recipient: presence(email.recipient),
      subject: presence(email.subject),
      dateHeader: null,
      messageId: presence(email.message_id),
    },
    gatewayScore: summary?.pmg_spam_score ?? null,
    links: urls.map((link) => ({
      url: link.url,
      host: null,
      registeredDomain: null,
      riskScore: link.risk_score ?? 0,
      risk: toLinkRisk(link.risk_level, link.risk_score ?? 0),
      findings: null,
    })),
    virusTotal: null,
    attachments: attachments.map((attachment) => ({
      filename: toFileName(attachment.filename),
      contentType: null,
      size: null,
      sha256: attachment.sha256,
    })),
  });
}
