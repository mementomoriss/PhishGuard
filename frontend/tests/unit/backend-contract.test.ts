import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { QUARANTINE_FROM, TAG_FROM } from "@/lib/domain/decision";
import { parseReason, reasonsFromScores } from "@/lib/domain/reasons";
import { QUARANTINE_PAGE_SIZE } from "@/lib/server/backend";
import { readServerConfig } from "@/lib/server/config";
import { parseAnalysis } from "@/lib/server/parse-analysis";
import deliver from "./fixtures/deliver.json";

/**
 * Reads the backend source in this repository and fails when a sentence, a limit
 * or a field that the frontend depends on is changed there. Skipped when only
 * the frontend folder is checked out, as in a hosting build.
 */
const repository = new URL("../../../", import.meta.url);
const hasBackend = existsSync(new URL("engines/decision_engine.py", repository));
const source = (path: string) =>
  readFileSync(new URL(path, repository), "utf8").replaceAll("\r\n", "\n");
const literals = (text: string, call: string) =>
  [...text.matchAll(new RegExp(`${call}\\s*f?"([^"]+)"`, "g"))].map((match) => match[1] ?? "");

/** Sentences that end in a colon are completed with a value at run time. */
const COMPLETIONS: Record<string, string> = {
  "Şüpheli e-posta ifadeleri: ": "ödül, hediye",
  "Gönderen ve bağlantı alan adı farklı: ": "a.example / b.example",
};

const EMAIL_FIELDS = ["id", "sender", "subject", "risk_score", "decision", "created_at"];

/** The fields the frontend reads from each answer. */
const ENDPOINTS: [route: string, fields: string[]][] = [
  ['get("/health")', ["status"]],
  [
    'get("/dashboard/stats")',
    [
      "total_emails",
      "delivered_emails",
      "tagged_emails",
      "quarantined_emails",
      "average_risk_score",
    ],
  ],
  ['get("/dashboard/recent")', ["emails", ...EMAIL_FIELDS]],
  ['get("/quarantine")', ["total", "emails", ...EMAIL_FIELDS]],
  [
    'get("/reports/threats")',
    [
      "total_threats",
      "tagged_emails",
      "quarantined_emails",
      "average_threat_risk",
      "top_threats",
      ...EMAIL_FIELDS,
    ],
  ],
  [
    'get("/emails/{email_id}")',
    [
      ...EMAIL_FIELDS,
      ...["recipient", "message_id", "summary"],
      ...["urls", "url", "risk_level"],
      ...["attachments", "filename", "sha256"],
    ],
  ],
  ['post("/quarantine/{email_id}/release")', []],
  ['delete("/quarantine/{email_id}")', []],
];

/** The answer to POST /analyze is put together from these: [file, where it starts, fields]. */
const ANALYSIS: [file: string, start: string, fields: string[]][] = [
  [
    "email_analyzer.py",
    "analysis_result = {",
    [
      ...["email", "sender", "recipient", "subject", "date", "message_id"],
      ...["pmg", "spam_score", "urls", "virustotal", "attachments"],
    ],
  ],
  ["decision_engine.py", "return {", ["decision", "risk_score", "reasons"]],
  [
    "url_analyzer.py",
    "return {",
    ["url", "domain", "registered_domain", "risk_score", "status", "findings"],
  ],
  ["email_parser.py", '["attachments"].append(', ["filename", "content_type", "size", "sha256"]],
  [
    "virustotal.py",
    "stats = ",
    ["url", "status", "harmless", "malicious", "suspicious", "undetected", "message"],
  ],
];

describe.skipIf(!hasBackend)("backend contract", () => {
  it.each(ENDPOINTS)("still has %s with the fields it reads", (route, fields) => {
    const handlers = source("backend/main.py").split("\n@app.");
    const handler = handlers.find((text) => text.startsWith(route));
    expect(handler, "the endpoint").toBeDefined();
    for (const field of fields) expect(handler).toContain(`"${field}":`);
  });

  it("still takes an upload in the way the app sends it", () => {
    const handlers = source("backend/main.py").split("\n@app.");
    const handler = handlers.find((text) => text.startsWith('post("/analyze")')) ?? "";
    expect(handler).toMatch(/\bfile: UploadFile = File\(/);
    expect(handler).toMatch(/\bcheck_virustotal: bool = Query\(/);
    expect(handler).toContain('result["database_id"] = ');
    expect(source("engines/email_analyzer.py")).toContain('analysis_result["decision"] = ');
  });

  it.each(ANALYSIS)("still gets the fields of an analysis from %s", (file, start, fields) => {
    const text = source(`engines/${file}`);
    // The last one: url_analyzer.py returns less for a link that is not valid.
    const position = text.lastIndexOf(start);
    expect(position, start).toBeGreaterThan(-1);
    for (const field of fields) expect(text.slice(position)).toContain(`"${field}":`);
  });

  it("tells a record that is gone from one that is not quarantined by the status", () => {
    const handlers = source("backend/main.py").split("\n@app.");
    for (const route of ['post("/quarantine', 'delete("/quarantine']) {
      const handler = handlers.find((text) => text.startsWith(route)) ?? "";
      expect(handler).toMatch(/status_code=404,\s+detail="E-posta bulunamadı\."/);
      expect(handler).toMatch(/status_code=400,\s+detail="Bu e-posta karantinada değil\."/);
    }
  });

  it("answers as many emails at a time as are asked for", () => {
    const limits = [...source("backend/main.py").matchAll(/limit: int = Query\(.*le=(\d+)\)/g)];
    expect(limits).toHaveLength(2);
    for (const [, limit] of limits)
      expect(Number(limit)).toBeGreaterThanOrEqual(QUARANTINE_PAGE_SIZE);
  });

  it("knows every reason the decision engine can give", () => {
    const reasons = literals(source("engines/decision_engine.py"), "reasons\\.append\\(");
    expect(reasons.length).toBeGreaterThanOrEqual(13);
    for (const reason of reasons) {
      const sentence = reason + (COMPLETIONS[reason] ?? "");
      expect(parseReason(sentence), sentence).not.toMatchObject({ code: "other" });
    }
  });

  it("uses the same score bands", () => {
    const engine = source("engines/decision_engine.py");
    const band = (from: number, decision: string) =>
      new RegExp(`risk_score >= ${from}:\\s+decision = "${decision}"`);
    expect(engine).toMatch(band(QUARANTINE_FROM, "QUARANTINE"));
    expect(engine).toMatch(band(TAG_FROM, "TAG"));
  });

  it("draws the same conclusions from the scores of a stored email", () => {
    const engine = source("engines/decision_engine.py");
    // Each limit, and the reason that the engine gives from there on.
    const rules = [...engine.matchAll(/(max_url_risk|pmg_score) >= (\d+):[^"]+"([^"]+)"/g)];
    expect(rules).toHaveLength(5);

    const link = {
      url: "",
      host: null,
      registeredDomain: null,
      risk: "low",
      findings: null,
    } as const;
    for (const [, kind, limit, sentence = ""] of rules) {
      const reasonsAt = (value: number) =>
        kind === "pmg_score"
          ? reasonsFromScores({ links: [], gatewayScore: value })
          : reasonsFromScores({ links: [{ ...link, riskScore: value }], gatewayScore: null });
      expect(reasonsAt(Number(limit)), sentence).toEqual([parseReason(sentence)]);
      expect(reasonsAt(Number(limit) - 1), sentence).not.toEqual([parseReason(sentence)]);
    }
  });

  it("knows every finding and status the URL analyzer can give", () => {
    const analyzer = source("engines/url_analyzer.py");
    const findings = [
      ...literals(analyzer, "findings\\.append\\("),
      ...literals(analyzer, '"findings": \\['),
    ];
    const statuses = [...literals(analyzer, "status = "), ...literals(analyzer, '"status": ')];
    expect(findings.length).toBeGreaterThanOrEqual(5);
    expect(statuses.length).toBeGreaterThanOrEqual(4);

    const urls = [
      { url: "https://a.example", findings },
      ...statuses.map((status) => ({ url: "https://a.example", status, risk_score: 0 })),
    ];
    const result = parseAnalysis({ ...deliver, urls }, { virusTotalRequested: false });
    if (!result.ok) throw new Error("the fixture should parse");

    const [withFindings, ...others] = result.data.links;
    expect(withFindings?.findings?.filter(({ code }) => code === "other")).toEqual([]);
    expect(new Set(others.map(({ risk }) => risk))).toEqual(
      new Set(["high", "medium", "low", "invalid"]),
    );
  });

  it("knows why a VirusTotal lookup can fail", () => {
    const messages = literals(source("engines/virustotal.py"), "message = ");
    const missingKey = literals(source("engines/virustotal.py"), '"message": ');
    const virustotal = [...missingKey, ...messages].map((message) => ({
      url: "https://a.example",
      status: "error",
      message,
    }));
    const result = parseAnalysis({ ...deliver, virustotal }, { virusTotalRequested: true });
    const checks = (result.ok && result.data.virusTotal?.checks) || [];
    const failures = checks.map((check) => "failure" in check && check.failure);
    expect(failures).toEqual(expect.arrayContaining(["no_api_key", "unauthorized", "quota"]));
  });

  it("names an attachment without a name in the way the parser expects", () => {
    expect(source("engines/email_parser.py")).toContain('or "unnamed_attachment"');
  });

  it("allows files as large as the backend does", () => {
    expect(source("backend/main.py")).toContain("len(content) > 10 * 1024 * 1024");
    expect(readServerConfig({}).maxUploadBytes).toBe(10 * 1024 * 1024);
  });
});
