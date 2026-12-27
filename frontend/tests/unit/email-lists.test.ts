import { describe, expect, it } from "vitest";
import type { SessionAnalysis } from "@/features/analysis/analysis-store";
import { binScores } from "@/features/dashboard/score-histogram";
import { findSessionAnalysis, rowsFromSession, withReasons } from "@/features/emails/email-rows";
import { selectRows } from "@/features/quarantine/select-rows";
import { signalsOf } from "@/features/threats/signals";
import type { StoredEmail } from "@/lib/domain/types";
import { parseAnalysis } from "@/lib/server/parse-analysis";
import { parseStoredAnalysis } from "@/lib/server/parse-records";
import deliver from "./fixtures/deliver.json";
import quarantine from "./fixtures/quarantine.json";
import record from "./fixtures/record.json";
import tag from "./fixtures/tag.json";

function inSession(payload: unknown): SessionAnalysis {
  const result = parseAnalysis(payload, { virusTotalRequested: false });
  if (!result.ok) throw new Error("the fixture should parse");
  return {
    fileName: "mail.eml",
    analyzedAt: "2026-12-25T10:00:00.000Z",
    analysis: result.data,
  };
}

function listed(overrides: Partial<StoredEmail> = {}): StoredEmail {
  return {
    id: 1,
    sender: "a@example.com",
    subject: "Hello",
    analyzedAt: "2026-12-25T10:00:00.000Z",
    riskScore: 80,
    decision: "QUARANTINE",
    ...overrides,
  };
}

const open = inSession(quarantine);
const analyses = [open, inSession(tag), inSession(deliver)];

describe("finding a stored email among the results of this tab", () => {
  const same = listed({
    id: open.analysis.id,
    sender: open.analysis.email.sender,
    subject: open.analysis.email.subject,
    riskScore: 100,
  });

  it("needs more than the same number, which a reset database gives out again", () => {
    expect(findSessionAnalysis(same, analyses)).toBe(open);
    expect(findSessionAnalysis({ ...same, subject: "Another email" }, analyses)).toBeNull();
    expect(findSessionAnalysis({ ...same, sender: "b@example.com" }, analyses)).toBeNull();
    expect(findSessionAnalysis({ ...same, riskScore: 90 }, analyses)).toBeNull();
    expect(findSessionAnalysis({ ...same, id: 1 }, analyses)).toBeNull();
  });

  it("still finds an email that was released meanwhile", () => {
    const released = { ...same, decision: "DELIVER" as const };
    expect(withReasons([released], analyses)).toEqual([
      { ...released, reasons: open.analysis.reasons },
    ]);
  });

  it("gives no reasons where there are none", () => {
    expect(withReasons([listed()], analyses)[0]?.reasons).toBeNull();
  });

  it("lists the same emails as the results themselves", () => {
    expect(rowsFromSession(analyses).map(({ id, decision }) => [id, decision])).toEqual([
      [quarantine.database_id, "QUARANTINE"],
      [tag.database_id, "TAG"],
      [deliver.database_id, "DELIVER"],
    ]);
  });
});

describe("binScores", () => {
  it("puts thresholds in the band they belong to", () => {
    const bins = binScores([0, 9, 29, 30, 69, 70, 100]);
    expect(bins).toHaveLength(10);
    expect(bins.map(({ count }) => count)).toEqual([2, 0, 1, 1, 0, 0, 1, 1, 0, 1]);
    expect(bins.map(({ band }) => band[0]).join("")).toBe("DDDTTTTQQQ");
    expect(bins.at(-1)).toMatchObject({ from: 90, to: 100 });
  });
});

describe("selectRows", () => {
  const now = Date.parse("2026-12-25T12:00:00.000Z");
  const [OLD, NEW, UNDATED] = [1, 2, 3];
  const rows = withReasons(
    [
      listed({ id: OLD, subject: "Şifre", analyzedAt: "2026-12-10T12:00:00.000Z", riskScore: 95 }),
      listed({ id: NEW, subject: "Ödül", analyzedAt: "2026-12-25T11:00:00.000Z", riskScore: 70 }),
      listed({ id: UNDATED, subject: null, analyzedAt: null, riskScore: null }),
    ],
    [],
  );
  const ids = (options: Partial<Parameters<typeof selectRows>[1]>) =>
    selectRows(rows, { query: "", period: "all", sort: "newest", now, ...options }).map(
      ({ id }) => id,
    );

  it("sorts, with missing values last in both directions", () => {
    expect(ids({ sort: "newest" })).toEqual([NEW, OLD, UNDATED]);
    expect(ids({ sort: "oldest" })).toEqual([OLD, NEW, UNDATED]);
    expect(ids({ sort: "highest" })).toEqual([OLD, NEW, UNDATED]);
    expect(ids({ sort: "lowest" })).toEqual([NEW, OLD, UNDATED]);
  });

  it("filters by period and text", () => {
    expect(ids({ period: "day" })).toEqual([NEW]);
    expect(ids({ period: "month" })).toEqual([NEW, OLD]);
    expect(ids({ query: "sifre" })).toEqual([OLD]);
    expect(ids({ query: "nothing like it" })).toEqual([]);
  });
});

describe("signalsOf", () => {
  const link = { kind: "link", url: "http://192.0.2.44/giris/dogrula" };

  it("names the evidence behind each signal, the heaviest first", () => {
    const signals = signalsOf(open.analysis);
    expect(signals.map(({ reason, indicators }) => [reason.code, indicators])).toEqual([
      ["gateway_spam_very_high", [{ kind: "score", value: 11.4 }]],
      [
        "suspicious_phrases",
        ["ödül", "ödülünüz", "hemen tıklayın"].map((value) => ({ kind: "phrase", value })),
      ],
      ["link_risk_medium", [link]],
      ["sender_pattern", [{ kind: "address", value: "destek@guvenlik78213.example" }]],
      ["domain_mismatch", [link]],
    ]);
  });

  it("finds none in a clean email", () => {
    expect(signalsOf(inSession(deliver).analysis)).toEqual([]);
  });

  it("states only what the scores prove when the reasons were not stored", () => {
    const stored = parseStoredAnalysis(record);
    if (!stored.ok) throw new Error("the fixture should parse");
    expect(
      signalsOf(stored.data).map(({ reason, indicators }) => [reason.code, indicators]),
    ).toEqual([
      ["gateway_spam_very_high", [{ kind: "score", value: 11.4 }]],
      ["link_risk_medium", [link]],
    ]);
    expect(signalsOf({ ...stored.data, links: [], gatewayScore: 4.9 })).toEqual([]);
  });
});
