import { foldForSearch } from "./search";
import type { Analysis } from "./types";

/**
 * The backend explains itself in fixed sentences. Known ones are mapped to codes here,
 * so the interface can word them more clearly, sort them by weight and show what they
 * are about. A sentence that is not recognised is kept and shown exactly as received.
 *
 * Source: engines/decision_engine.py. A contract test reads that file and fails
 * when a sentence is added or reworded there.
 */
export type ReasonCode =
  | "sender_unverified"
  | "sender_pattern"
  | "suspicious_phrases"
  | "money_and_reward"
  | "domain_mismatch"
  | "link_risk_high"
  | "link_risk_medium"
  | "link_risk_noted"
  | "gateway_spam_very_high"
  | "gateway_spam_high"
  | "gateway_spam_unreadable"
  | "virustotal_malicious"
  | "nothing_significant";

/** Reasons that carry no value of their own. */
type PlainReasonCode = Exclude<ReasonCode, "suspicious_phrases" | "domain_mismatch">;

export type Reason =
  | { code: PlainReasonCode }
  | { code: "suspicious_phrases"; phrases: string[] }
  | { code: "domain_mismatch"; senderDomain: string; linkDomain: string }
  | { code: "other"; text: string };

const PLAIN_REASONS: ReadonlyMap<string, PlainReasonCode> = new Map([
  ["Gönderen e-posta adresi doğrulanamadı.", "sender_unverified"],
  ["Gönderen alan adında şüpheli karakter örüntüsü var.", "sender_pattern"],
  ["Para miktarı ile ödül/kazanç ifadesi birlikte tespit edildi.", "money_and_reward"],
  ["Yüksek riskli URL tespit edildi.", "link_risk_high"],
  ["Orta seviyede URL riski tespit edildi.", "link_risk_medium"],
  ["Şüpheli URL özellikleri tespit edildi.", "link_risk_noted"],
  ["PMG spam puanı çok yüksek.", "gateway_spam_very_high"],
  ["PMG spam puanı yüksek.", "gateway_spam_high"],
  ["PMG spam puanı sayısal olarak okunamadı.", "gateway_spam_unreadable"],
  ["VirusTotal zararlı URL tespit etti.", "virustotal_malicious"],
  ["Mevcut kontrollerde belirgin risk bulunmadı.", "nothing_significant"],
]);

const PHRASES_PREFIX = "Şüpheli e-posta ifadeleri:";
const DOMAIN_MISMATCH_PREFIX = "Gönderen ve bağlantı alan adı farklı:";

/**
 * The backend looks for each phrase with and without Turkish letters and then
 * lists both, as in "ücretsiz, ucretsiz". One spelling says it all.
 */
function withoutRespellings(phrases: readonly string[]): string[] {
  const seen = new Set<string>();
  return phrases.filter((phrase) => {
    const folded = foldForSearch(phrase);
    if (seen.has(folded)) return false;
    seen.add(folded);
    return true;
  });
}

export function parseReason(sentence: string): Reason {
  const text = sentence.trim();
  const code = PLAIN_REASONS.get(text);
  if (code) return { code };

  if (text.startsWith(PHRASES_PREFIX)) {
    const phrases = text
      .slice(PHRASES_PREFIX.length)
      .split(",")
      .map((phrase) => phrase.trim())
      .filter(Boolean);
    if (phrases.length > 0) {
      return { code: "suspicious_phrases", phrases: withoutRespellings(phrases) };
    }
  }

  if (text.startsWith(DOMAIN_MISMATCH_PREFIX)) {
    const [senderDomain, linkDomain, ...rest] = text
      .slice(DOMAIN_MISMATCH_PREFIX.length)
      .split(" / ")
      .map((domain) => domain.trim());
    if (senderDomain && linkDomain && rest.length === 0) {
      return { code: "domain_mismatch", senderDomain, linkDomain };
    }
  }

  return { code: "other", text };
}

/**
 * What a stored record still proves without its reasons. Both sentences state a
 * score that is in the record; the limits are those of engines/decision_engine.py.
 */
export function reasonsFromScores({
  links,
  gatewayScore,
}: Pick<Analysis, "links" | "gatewayScore">): Reason[] {
  const reasons: Reason[] = [];
  const riskiest = links.reduce((highest, { riskScore }) => Math.max(highest, riskScore), 0);
  if (riskiest >= 70) reasons.push({ code: "link_risk_high" });
  else if (riskiest >= 30) reasons.push({ code: "link_risk_medium" });
  else if (riskiest >= 15) reasons.push({ code: "link_risk_noted" });

  if (gatewayScore !== null && gatewayScore >= 10) reasons.push({ code: "gateway_spam_very_high" });
  else if (gatewayScore !== null && gatewayScore >= 5) reasons.push({ code: "gateway_spam_high" });
  return reasons;
}
