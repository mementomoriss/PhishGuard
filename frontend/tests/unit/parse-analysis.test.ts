import { describe, expect, it } from "vitest";
import { parseAnalysis } from "@/lib/server/parse-analysis";
import deliver from "./fixtures/deliver.json";
import quarantine from "./fixtures/quarantine.json";
import tag from "./fixtures/tag.json";

/** The fixtures are answers of the real backend to the files in samples/. */
const parse = (payload: unknown, virusTotalRequested = false) => {
  const result = parseAnalysis(payload, { virusTotalRequested });
  if (!result.ok) throw new Error(`unexpected failure: ${JSON.stringify(result.error)}`);
  return result.data;
};

describe("parseAnalysis", () => {
  it("reads a quarantined email", () => {
    const analysis = parse(quarantine);
    expect(analysis).toMatchObject({
      id: quarantine.database_id,
      decision: "QUARANTINE",
      riskScore: 100,
      email: {
        sender: "Ödül Merkezi <destek@guvenlik78213.example>",
        subject: "Ödülünüz hazır: hemen tıklayın",
      },
      gatewayScore: 11.4,
      virusTotal: { requested: false, checks: [] },
    });
    expect(analysis.reasons).toEqual([
      { code: "sender_pattern" },
      { code: "suspicious_phrases", phrases: ["ödül", "ödülünüz", "hemen tıklayın"] },
      {
        code: "domain_mismatch",
        senderDomain: "guvenlik78213.example",
        linkDomain: "192.0.2.44",
      },
      { code: "link_risk_medium" },
      { code: "gateway_spam_very_high" },
    ]);
    expect(analysis.links[0]).toEqual({
      url: "http://192.0.2.44/giris/dogrula",
      host: "192.0.2.44",
      registeredDomain: null,
      riskScore: 45,
      risk: "high",
      findings: [{ code: "plain_http" }, { code: "ip_host" }],
    });
    expect(analysis.attachments[0]).toMatchObject({ filename: "odul_formu.pdf.exe", size: 41 });
  });

  it("reads delivered and tagged emails", () => {
    expect(parse(deliver)).toMatchObject({
      decision: "DELIVER",
      riskScore: 0,
      reasons: [{ code: "nothing_significant" }],
      gatewayScore: 0.1,
    });
    expect(parse(tag)).toMatchObject({ decision: "TAG", riskScore: 55, gatewayScore: 2.3 });
  });

  it("rounds a score, which the backend sends without decimals today", () => {
    const decision = { ...tag.decision, risk_score: 54.6 };
    expect(parse({ ...tag, decision }).riskScore).toBe(55);
  });

  it.each([
    ["no decision", { ...deliver, decision: undefined }],
    ["an unknown decision", { ...deliver, decision: { ...deliver.decision, decision: "ALLOW" } }],
    ["a score above 100", { ...deliver, decision: { ...deliver.decision, risk_score: 101 } }],
    ["a score that is text", { ...deliver, decision: { ...deliver.decision, risk_score: "12" } }],
    ["no record number", { ...deliver, database_id: undefined }],
    ["a list instead of an object", []],
    ["nothing", null],
  ])("refuses an answer with %s", (_, payload) => {
    expect(parseAnalysis(payload, { virusTotalRequested: false })).toMatchObject({
      ok: false,
      error: { code: "invalid_response" },
    });
  });

  it("reports the field names of a bad answer, never its values", () => {
    const result = parseAnalysis(
      { database_id: 1, decision: { decision: "private@example.com", risk_score: 5 } },
      { virusTotalRequested: false },
    );
    expect(result).toMatchObject({ ok: false, error: { fields: ["decision.decision"] } });
    expect(JSON.stringify(result)).not.toContain("private@example.com");
  });

  it("keeps missing details missing", () => {
    expect(parse({ database_id: 7, decision: { decision: "TAG", risk_score: 40 } })).toEqual({
      id: 7,
      decision: "TAG",
      riskScore: 40,
      reasons: [],
      email: { sender: null, recipient: null, subject: null, dateHeader: null, messageId: null },
      gatewayScore: null,
      links: [],
      virusTotal: { requested: false, checks: [] },
      attachments: [],
    });
  });

  it("does not take placeholder strings for data", () => {
    const analysis = parse({
      ...deliver,
      email: { ...deliver.email, subject: "", sender: "  " },
      attachments: [{ filename: "unnamed_attachment", content_type: "", size: 3, sha256: "" }],
    });
    expect(analysis.email).toMatchObject({ subject: null, sender: null });
    expect(analysis.attachments).toEqual([
      { filename: null, contentType: null, size: 3, sha256: null },
    ]);
  });

  it("takes only a real SHA-256 for a hash", () => {
    const hash = "0123456789abcdef".repeat(4);
    const analysis = parse({
      ...deliver,
      attachments: [hash, hash.toUpperCase(), hash.slice(1), `${hash.slice(1)}\u202e`, 7, null].map(
        (sha256) => ({ filename: "a.pdf", content_type: "application/pdf", size: 3, sha256 }),
      ),
    });
    expect(analysis.attachments.map(({ sha256 }) => sha256)).toEqual([
      hash,
      hash.toUpperCase(),
      null,
      null,
      null,
      null,
    ]);
  });

  it("passes on the kind of a VirusTotal failure but not its text", () => {
    const analysis = parse(
      {
        ...deliver,
        virustotal: [
          { url: "https://a.example", status: "success", malicious: 3, harmless: 60 },
          { url: "https://b.example", status: "not_found", message: "-" },
          {
            url: "https://c.example",
            status: "error",
            message: "HTTPSConnectionPool(host='10.0.0.5')",
          },
        ],
      },
      true,
    );
    expect(analysis.virusTotal).toEqual({
      requested: true,
      checks: [
        {
          url: "https://a.example",
          outcome: "report",
          malicious: 3,
          suspicious: 0,
          harmless: 60,
          undetected: 0,
        },
        { url: "https://b.example", outcome: "no_report" },
        { url: "https://c.example", outcome: "failed", failure: "other" },
      ],
    });
  });
});
