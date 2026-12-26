import "server-only";

import { z } from "zod";
import { DECISIONS } from "@/lib/domain/decision";
import { ok, type Result } from "@/lib/domain/errors";
import { parseReason } from "@/lib/domain/reasons";
import type {
  Analysis,
  AnalyzedLink,
  Attachment,
  LinkFinding,
  VirusTotalCheck,
  VirusTotalFailure,
} from "@/lib/domain/types";
import {
  presence,
  recordId,
  score,
  sha256,
  text,
  toFileName,
  toLinkRisk,
  validate,
} from "./schema";

/**
 * The response of POST /analyze, as returned by backend/main.py.
 *
 * The verdict is strict: without a known decision and a score from 0 to 100
 * there is nothing safe to show. Everything around it may be missing, in which
 * case the interface says so.
 */
const count = z.number().int().nonnegative().catch(0);

const linkSchema = z.looseObject({
  url: z.string(),
  domain: text,
  registered_domain: text,
  risk_score: score.catch(0),
  status: text,
  findings: z.array(z.string()).catch([]),
});

const virusTotalSchema = z.looseObject({
  url: z.string(),
  status: z.string(),
  message: text,
  malicious: count,
  suspicious: count,
  harmless: count,
  undetected: count,
});

const attachmentSchema = z.looseObject({
  filename: text,
  content_type: text,
  size: z.number().nonnegative().nullish(),
  sha256,
});

const analysisSchema = z.looseObject({
  database_id: recordId,
  decision: z.looseObject({
    decision: z.enum(DECISIONS),
    risk_score: score,
    reasons: z.array(z.string()).nullish(),
  }),
  email: z
    .looseObject({ sender: text, recipient: text, subject: text, date: text, message_id: text })
    .nullish(),
  pmg: z.looseObject({ spam_score: z.number().nullish() }).nullish(),
  urls: z.array(linkSchema).nullish(),
  virustotal: z.union([z.array(virusTotalSchema), virusTotalSchema]).nullish(),
  attachments: z.array(attachmentSchema).nullish(),
});

const LINK_FINDINGS: ReadonlyMap<string, Exclude<LinkFinding["code"], "other">> = new Map([
  ["HTTP kullanılıyor", "plain_http"],
  ["Uzun URL / takip parametreleri", "long_url"],
  ["IP adresi üzerinden bağlantı", "ip_host"],
  ["Harici alan adı", "external_domain"],
  ["Geçerli bir alan adı bulunamadı.", "no_valid_host"],
]);

function toLink(raw: z.infer<typeof linkSchema>): AnalyzedLink {
  return {
    url: raw.url,
    host: presence(raw.domain),
    registeredDomain: presence(raw.registered_domain),
    riskScore: raw.risk_score,
    risk: toLinkRisk(raw.status, raw.risk_score),
    findings: raw.findings.map((finding) => {
      const code = LINK_FINDINGS.get(finding);
      return code ? { code } : { code: "other", text: finding };
    }),
  };
}

/**
 * The backend puts the exception text of a failed lookup into `message`. It can
 * hold internal addresses, so only the kind of failure is passed on.
 */
function virusTotalFailure(message: string | null | undefined): VirusTotalFailure {
  switch (message) {
    case "VirusTotal API anahtarı bulunamadı.":
      return "no_api_key";
    case "API anahtarı geçersiz veya yetkisiz.":
      return "unauthorized";
    case "API istek kotası aşıldı.":
      return "quota";
    default:
      return "other";
  }
}

function toVirusTotalCheck(raw: z.infer<typeof virusTotalSchema>): VirusTotalCheck {
  if (raw.status === "success") {
    const { url, malicious, suspicious, harmless, undetected } = raw;
    return { url, outcome: "report", malicious, suspicious, harmless, undetected };
  }
  if (raw.status === "not_found") return { url: raw.url, outcome: "no_report" };
  return { url: raw.url, outcome: "failed", failure: virusTotalFailure(raw.message) };
}

function toAttachment(raw: z.infer<typeof attachmentSchema>): Attachment {
  return {
    filename: toFileName(raw.filename),
    contentType: presence(raw.content_type),
    size: raw.size ?? null,
    sha256: raw.sha256,
  };
}

export function parseAnalysis(
  payload: unknown,
  options: { virusTotalRequested: boolean },
): Result<Analysis> {
  const result = validate(analysisSchema, payload);
  if (!result.ok) return result;

  const { database_id, decision, email, pmg, urls, virustotal, attachments } = result.data;
  const checks = virustotal ? [virustotal].flat() : [];

  return ok({
    id: database_id,
    decision: decision.decision,
    riskScore: decision.risk_score,
    reasons: (decision.reasons ?? []).map(parseReason),
    email: {
      sender: presence(email?.sender),
      recipient: presence(email?.recipient),
      subject: presence(email?.subject),
      dateHeader: presence(email?.date),
      messageId: presence(email?.message_id),
    },
    gatewayScore: pmg?.spam_score ?? null,
    links: (urls ?? []).map(toLink),
    virusTotal: {
      requested: options.virusTotalRequested,
      checks: checks.map(toVirusTotalCheck),
    },
    attachments: (attachments ?? []).map(toAttachment),
  });
}
