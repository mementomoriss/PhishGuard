import { describe, expect, it } from "vitest";
import {
  parseDashboardStats,
  parseQuarantine,
  parseRecentEmails,
  parseStoredAnalysis,
  parseThreatReport,
} from "@/lib/server/parse-records";
import record from "./fixtures/record.json";

const refused = { ok: false, error: { code: "invalid_response" } };

const row = {
  id: 7,
  sender: "a@example.com",
  recipient: "b@example.com",
  subject: "Hello",
  risk_score: 45,
  decision: "TAG",
  created_at: "2026-12-25T10:00:00.123456",
};
const email = {
  id: 7,
  sender: "a@example.com",
  subject: "Hello",
  analyzedAt: "2026-12-25T10:00:00.123Z",
  riskScore: 45,
  decision: "TAG",
};

describe("parseDashboardStats", () => {
  const stats = {
    total_emails: 12,
    delivered_emails: 7,
    tagged_emails: 3,
    quarantined_emails: 2,
    threat_emails: 5,
    average_risk_score: 31.25,
    distribution: { delivered: 7, tagged: 3, quarantined: 2 },
  };

  it("reads the totals and the average", () => {
    expect(parseDashboardStats(stats)).toEqual({
      ok: true,
      data: { total: 12, delivered: 7, tagged: 3, quarantined: 2, averageRiskScore: 31.25 },
    });
  });

  it.each([
    ["a missing count", { ...stats, tagged_emails: undefined }],
    ["a negative count", { ...stats, delivered_emails: -1 }],
    ["a count that is text", { ...stats, total_emails: "12" }],
    ["an average above 100", { ...stats, average_risk_score: 140 }],
    ["a list", []],
    ["nothing", null],
  ])("refuses %s instead of filling it in", (_, payload) => {
    expect(parseDashboardStats(payload)).toMatchObject(refused);
  });
});

describe("lists of emails", () => {
  it("are read with the time in UTC", () => {
    expect(parseRecentEmails({ count: 1, emails: [row] })).toEqual({ ok: true, data: [email] });
    expect(parseQuarantine({ count: 1, total: 140, emails: [row] })).toEqual({
      ok: true,
      data: { total: 140, emails: [email] },
    });
    expect(parseRecentEmails({ count: 0, emails: [] })).toEqual({ ok: true, data: [] });
  });

  it("keep a line with a value that cannot be read, and leave the gap visible", () => {
    const broken = {
      ...row,
      subject: " ",
      risk_score: 400,
      decision: "MAYBE",
      created_at: "today",
    };
    expect(parseRecentEmails({ emails: [broken, row] })).toEqual({
      ok: true,
      data: [{ ...email, subject: null, riskScore: null, decision: null, analyzedAt: null }, email],
    });
  });

  it("keep a line with a value of the wrong kind, or without one", () => {
    const odd = { id: 7, sender: 5, subject: ["Hello"], risk_score: 45, decision: "TAG" };
    expect(parseQuarantine({ total: 2, emails: [odd, row] })).toEqual({
      ok: true,
      data: {
        total: 2,
        emails: [{ ...email, sender: null, subject: null, analyzedAt: null }, email],
      },
    });
  });

  it("are refused when a line has no record number", () => {
    expect(parseRecentEmails({ emails: [row, { ...row, id: null }] })).toMatchObject({
      ok: false,
      error: { code: "invalid_response", fields: ["emails.1.id"] },
    });
    expect(parseRecentEmails([row])).toMatchObject(refused);
    expect(parseQuarantine({ emails: [row] })).toMatchObject(refused);
  });
});

describe("parseThreatReport", () => {
  it("reads the totals and the emails in the order given", () => {
    const report = {
      total_threats: 5,
      tagged_emails: 3,
      quarantined_emails: 2,
      average_threat_risk: 61.4,
      top_threats: [{ ...row, id: 9, risk_score: 100, decision: "QUARANTINE" }, row],
    };
    expect(parseThreatReport(report)).toEqual({
      ok: true,
      data: {
        total: 5,
        tagged: 3,
        quarantined: 2,
        averageRiskScore: 61.4,
        top: [{ ...email, id: 9, riskScore: 100, decision: "QUARANTINE" }, email],
      },
    });
  });
});

describe("parseStoredAnalysis", () => {
  const read = (payload: unknown) => {
    const result = parseStoredAnalysis(payload);
    if (!result.ok) throw new Error(`unexpected failure: ${JSON.stringify(result.error)}`);
    return result.data;
  };

  it("reads what the database keeps and marks what it does not", () => {
    expect(read(record)).toEqual({
      id: record.id,
      decision: "QUARANTINE",
      riskScore: 100,
      analyzedAt: `${record.created_at.slice(0, 23)}Z`,
      reasons: null,
      email: {
        sender: "Ödül Merkezi <destek@guvenlik78213.example>",
        recipient: "user@example.com",
        subject: "Ödülünüz hazır: hemen tıklayın",
        dateHeader: null,
        messageId: "<claim-4471@guvenlik78213.example>",
      },
      gatewayScore: 11.4,
      links: [
        {
          url: "http://192.0.2.44/giris/dogrula",
          host: null,
          registeredDomain: null,
          riskScore: 45,
          risk: "high",
          findings: null,
        },
        {
          url: "https://bank.example.com",
          host: null,
          registeredDomain: null,
          riskScore: 0,
          risk: "low",
          findings: null,
        },
      ],
      virusTotal: null,
      attachments: [
        {
          filename: "odul_formu.pdf.exe",
          contentType: null,
          size: null,
          sha256: record.attachments[0]?.sha256,
        },
      ],
    });
  });

  it("reads the reasons as soon as the backend stores them in the summary", () => {
    const summary = { ...record.summary, reasons: ["PMG spam puanı yüksek."] };
    expect(read({ ...record, summary }).reasons).toEqual([{ code: "gateway_spam_high" }]);
  });

  it("does without a summary", () => {
    expect(read({ ...record, summary: null })).toMatchObject({ gatewayScore: null, reasons: null });
  });

  it("falls back on the link score for a wording it does not know", () => {
    const urls = [31, 15, 14].map((risk_score) => ({ url: "https://a.example", risk_score }));
    expect(read({ ...record, urls }).links.map(({ risk }) => risk)).toEqual([
      "high",
      "medium",
      "low",
    ]);
  });

  it("refuses a record without a verdict", () => {
    expect(parseStoredAnalysis({ ...record, decision: "MAYBE" })).toMatchObject(refused);
    expect(parseStoredAnalysis({ ...record, risk_score: null })).toMatchObject(refused);
  });
});
