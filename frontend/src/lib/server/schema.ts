import "server-only";

import { z } from "zod";
import { SCORE_MAX } from "@/lib/domain/decision";
import { fail, ok, type Result } from "@/lib/domain/errors";
import type { LinkRisk } from "@/lib/domain/types";
import { t } from "@/lib/texts";

/** What the readers of the different endpoints have in common. */

export const text = z.string().nullish();
export const averageScore = z.number().min(0).max(SCORE_MAX);
export const score = averageScore.transform(Math.round);
export const recordId = z.number().int().positive();
/** Anything else is no hash, and would only be one more untrusted text to show. */
export const sha256 = z
  .string()
  .regex(/^[0-9a-f]{64}$/i)
  .nullable()
  .catch(null);

const MAX_REPORTED_FIELDS = 8;

/** Checks a response. A failure names the fields, never the values in them. */
export function validate<Schema extends z.ZodType>(
  schema: Schema,
  payload: unknown,
): Result<z.infer<Schema>> {
  const parsed = schema.safeParse(payload);
  if (parsed.success) return ok(parsed.data);

  const fields = parsed.error.issues.map((issue) => issue.path.join(".") || t.errors.wholeAnswer);
  return fail("invalid_response", { fields: [...new Set(fields)].slice(0, MAX_REPORTED_FIELDS) });
}

/** Strings the backend uses when it has nothing to say count as missing. */
export function presence(value: string | null | undefined): string | null {
  return value?.trim() || null;
}

/** engines/email_parser.py names an attachment that has no name of its own. */
export function toFileName(value: string | null | undefined): string | null {
  const name = presence(value);
  return name === "unnamed_attachment" ? null : name;
}

const LINK_RISKS: ReadonlyMap<string, LinkRisk> = new Map([
  ["Yüksek yapısal risk", "high"],
  ["Orta yapısal risk", "medium"],
  ["Düşük yapısal risk", "low"],
  ["Geçersiz URL", "invalid"],
]);

/** Falls back on the cut-offs of engines/url_analyzer.py for an unknown wording. */
export function toLinkRisk(status: string | null | undefined, linkScore: number): LinkRisk {
  const known = LINK_RISKS.get(status ?? "");
  if (known) return known;
  if (linkScore >= 30) return "high";
  return linkScore >= 15 ? "medium" : "low";
}
