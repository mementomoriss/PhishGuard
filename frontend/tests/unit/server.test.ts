import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  analyzeEmail,
  checkHealth,
  deleteEmail,
  getDashboardStats,
  getQuarantine,
  getRecentEmails,
  getStoredAnalysis,
  releaseEmail,
} from "@/lib/server/backend";
import { fail } from "@/lib/domain/errors";
import { readServerConfig } from "@/lib/server/config";
import { respond } from "@/lib/server/respond";
import { isSameOrigin } from "@/lib/server/same-origin";
import { readAnalyzeUpload } from "@/lib/server/upload";
import deliver from "./fixtures/deliver.json";
import record from "./fixtures/record.json";

describe("readServerConfig", () => {
  it("uses the local backend only when it is not on Vercel", () => {
    expect(readServerConfig({}).backendUrl).toBe("http://127.0.0.1:8000");
    expect(readServerConfig({ VERCEL: "1" })).toMatchObject({
      backendUrl: null,
      maxUploadBytes: 4 * 1024 * 1024,
    });
  });

  it.each([
    ["https://api.example.com/", "https://api.example.com"],
    ["https://example.com/phishguard/", "https://example.com/phishguard"],
    ["ftp://example.com", null],
    ["not a url", null],
  ])("reads %s", (value, expected) => {
    expect(readServerConfig({ BACKEND_API_URL: value }).backendUrl).toBe(expected);
  });

  it("falls back when a number is not usable", () => {
    const config = readServerConfig({ BACKEND_READ_TIMEOUT_MS: "soon", MAX_UPLOAD_MB: "-1" });
    expect(config).toMatchObject({ readTimeoutMs: 8_000, maxUploadBytes: 10 * 1024 * 1024 });
  });
});

describe("isSameOrigin", () => {
  it.each([
    [{ "sec-fetch-site": "same-origin" }, true],
    [{ "sec-fetch-site": "cross-site", origin: "https://app.example", host: "app.example" }, false],
    [{ "sec-fetch-site": "same-site" }, false],
    [{ origin: "http://192.168.1.4:3000", host: "192.168.1.4:3000" }, true],
    [{ origin: "https://evil.example", host: "app.example" }, false],
    [{ origin: "null", host: "app.example" }, false],
    [{ host: "app.example" }, false],
  ])("%j gives %s", (headers, expected) => {
    expect(isSameOrigin(new Headers(headers as Record<string, string>))).toBe(expected);
  });
});

describe("readAnalyzeUpload", () => {
  const limit = 1_000;
  const post = (fill: (form: FormData) => void) => {
    const form = new FormData();
    fill(form);
    return new Request("http://app.example/api/analyze", { method: "POST", body: form });
  };
  const eml = (content: string, name = "mail.eml") => new File([content], name);

  it.each([
    ["LF", "\n\n"],
    ["CRLF", "\r\n\r\n"],
    ["CR", "\r\r"],
  ])("reads a long body after a short header, with %s line endings", async (_, emptyLine) => {
    const file = eml(`Subject: x${emptyLine}${"text ".repeat(20_000)}`);
    const request = post((form) => form.append("file", file));
    expect(await readAnalyzeUpload(request, 1024 * 1024)).toMatchObject({ ok: true });
  });

  it("refuses a header that would fill every list the backend returns", async () => {
    // One line break is not the end of the header, whichever kind it is.
    const file = eml(`Subject: ${"x\r\n ".repeat(20_000)}\r\n\r\nHello`);
    const request = post((form) => form.append("file", file));
    expect(await readAnalyzeUpload(request, 1024 * 1024)).toEqual({
      ok: false,
      error: { code: "header_too_long" },
    });
  });

  it("accepts one .eml file and the VirusTotal choice", async () => {
    const result = await readAnalyzeUpload(
      post((form) => {
        form.append("file", eml("Subject: x"));
        form.append("check_virustotal", "true");
      }),
      limit,
    );
    expect(result).toMatchObject({ ok: true, data: { checkVirusTotal: true } });
  });

  it.each([
    ["no_file", post(() => undefined)],
    ["no_file", post((form) => form.append("file", "just text"))],
    ["wrong_type", post((form) => form.append("file", eml("x", "mail.pdf")))],
    ["empty_file", post((form) => form.append("file", eml("")))],
    ["too_large", post((form) => form.append("file", eml("x".repeat(limit + 1))))],
    ["too_large", post((form) => form.append("file", eml("x".repeat(limit + 60_000))))],
    [
      "multiple_files",
      post((form) => {
        form.append("file", eml("a"));
        form.append("file", eml("b"));
      }),
    ],
    ["no_file", new Request("http://app.example/api/analyze", { method: "POST", body: "{}" })],
  ])("answers %s", async (code, request) => {
    expect(await readAnalyzeUpload(request, limit)).toMatchObject({ ok: false, error: { code } });
  });

  it("stops reading an upload that is too long and does not say so", async () => {
    let pieces = 0;
    const init = {
      method: "POST",
      headers: { "Content-Type": "multipart/form-data; boundary=x" },
      body: new ReadableStream({
        pull(stream) {
          pieces += 1;
          if (pieces > 500) stream.close();
          else stream.enqueue(new Uint8Array(4_096));
        },
      }),
      // Node asks for it, and the types of the browser do not know it.
      duplex: "half",
    };
    const request = new Request("http://app.example/api/analyze", init);
    expect(await readAnalyzeUpload(request, limit)).toMatchObject({ error: { code: "too_large" } });
    expect(pieces).toBeLessThan(50);
  });
});

describe("respond", () => {
  it.each([
    ["forbidden", 403],
    ["record_not_found", 404],
    ["not_quarantined", 409],
    ["too_large", 413],
    ["header_too_long", 413],
    ["timeout", 504],
    ["server_error", 502],
  ] as const)("answers %s with status %i, not to be stored", async (code, status) => {
    const response = respond(fail(code));
    expect(response.status).toBe(status);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ ok: false, error: { code } });
  });
});

describe("backend requests", () => {
  type Handler = (request: IncomingMessage, response: ServerResponse) => void;
  let server: Server;
  let handler: Handler;
  let calls: string[];

  const json =
    (body: unknown, status = 200): Handler =>
    (_, response) => {
      response.writeHead(status, { "Content-Type": "application/json" });
      response.end(JSON.stringify(body));
    };
  const send = () => analyzeEmail(new Blob(["Subject: x"]), { checkVirusTotal: false });
  const stats = {
    total_emails: 3,
    delivered_emails: 3,
    tagged_emails: 0,
    quarantined_emails: 0,
    average_risk_score: 0,
  };

  beforeEach(async () => {
    calls = [];
    server = createServer((request, response) => {
      calls.push(`${request.method} ${request.url}`);
      handler(request, response);
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    vi.stubEnv("BACKEND_API_URL", `http://127.0.0.1:${port}`);
    vi.stubEnv("BACKEND_READ_TIMEOUT_MS", "300");
    vi.stubEnv("BACKEND_ANALYZE_TIMEOUT_MS", "300");
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    server.closeAllConnections();
    server.close();
  });

  it("repeats a read once after a server error", async () => {
    handler = (request, response) =>
      calls.length === 1 ? json({}, 500)(request, response) : json(stats)(request, response);
    expect(await getDashboardStats()).toMatchObject({ ok: true, data: { total: 3 } });
    expect(calls).toEqual(["GET /dashboard/stats", "GET /dashboard/stats"]);
  });

  it("never asks for a stored copy of an answer", async () => {
    const fetched = vi.spyOn(globalThis, "fetch");
    handler = json(stats);
    await getDashboardStats();
    await send();
    expect(fetched.mock.calls.map(([, init]) => init?.cache)).toEqual(["no-store", "no-store"]);
  });

  it("does not repeat a read for an endpoint that is not there", async () => {
    handler = json({ detail: "Not Found" }, 404);
    expect(await getRecentEmails()).toEqual({
      ok: false,
      error: { code: "not_found", status: 404 },
    });
    expect(calls).toEqual(["GET /dashboard/recent?limit=50"]);
  });

  it("asks for one page of the quarantine at a time", async () => {
    handler = json({ count: 0, total: 0, emails: [] });
    await getQuarantine(1);
    await getQuarantine(3);
    expect(calls).toEqual([
      "GET /quarantine?limit=100&offset=0",
      "GET /quarantine?limit=100&offset=200",
    ]);
  });

  it("tells a missing record from a missing endpoint", async () => {
    handler = json(record);
    expect(await getStoredAnalysis(record.id)).toMatchObject({ ok: true, data: { id: record.id } });
    handler = json({ detail: "E-posta bulunamadı." }, 404);
    expect(await getStoredAnalysis(8)).toMatchObject({ error: { code: "record_not_found" } });
    expect(calls).toEqual([`GET /emails/${record.id}`, "GET /emails/8"]);
  });

  describe.each([
    ["release", releaseEmail, "POST /quarantine/5/release"],
    ["delete", deleteEmail, "DELETE /quarantine/5"],
  ] as const)("a %s", (_, change, request) => {
    const shown = { id: 5, analyzedAt: "2026-12-25T10:00:00.123Z" };
    const stored = { id: 5, created_at: "2026-12-25T10:00:00.123456" };
    const look = "GET /emails/5";

    /** Answers the look at the record first, then the change. */
    const answer =
      (record: Handler, changed: Handler): Handler =>
      (incoming, response) =>
        (incoming.method === "GET" ? record : changed)(incoming, response);

    it.each([
      [200, { ok: true, data: null }],
      [400, { ok: false, error: { code: "not_quarantined", status: 400 } }],
      [404, { ok: false, error: { code: "record_not_found", status: 404 } }],
      [422, { ok: false, error: { code: "rejected", status: 422 } }],
      [500, { ok: false, error: { code: "server_error", status: 500 } }],
    ])("answered with %i is sent once", async (status, expected) => {
      handler = answer(json(stored), json({ detail: "C:\\secret\\path" }, status));
      expect(await change(shown)).toEqual(expected);
      expect(calls).toEqual([look, request]);
    });

    it("is not repeated after a timeout, because it may have worked", async () => {
      handler = answer(json(stored), () => undefined);
      const error = { code: "timeout", maybeDone: true };
      expect(await change(shown)).toEqual({ ok: false, error });
      expect(calls).toEqual([look, request]);
    });

    it("is not repeated when the connection breaks", async () => {
      handler = answer(json(stored), (incoming) => incoming.socket.destroy());
      const error = { code: "unreachable", maybeDone: true };
      expect(await change(shown)).toEqual({ ok: false, error });
      expect(calls).toEqual([look, request]);
    });

    it.each([
      ["another email has the number now", json({ ...stored, created_at: "2026-12-25T11:00:00" })],
      ["the time cannot be read", json({ ...stored, created_at: null })],
      ["the record is gone", json({ detail: "E-posta bulunamadı." }, 404)],
    ])("is not sent if %s", async (_reason, record) => {
      handler = answer(record, json({}));
      expect(await change(shown)).toMatchObject({ error: { code: "record_not_found" } });
      expect(calls).toEqual([look]);
    });

    it("is not sent if the record cannot be looked at", async () => {
      handler = answer(json({}, 500), json({}));
      expect(await change(shown)).toMatchObject({ error: { code: "server_error" } });
      expect(calls).toEqual([look]);
    });

    it("is still possible for a record whose details cannot be read", async () => {
      handler = answer((_request, response) => response.end("not JSON"), json({}));
      expect(await change(shown)).toEqual({ ok: true, data: null });
      expect(calls).toEqual([look, request]);
    });
  });

  it("never sends an email twice", async () => {
    handler = json({ detail: "C:\\secret\\path" }, 500);
    expect(await send()).toEqual({ ok: false, error: { code: "analysis_failed", status: 500 } });
    expect(calls).toEqual(["POST /analyze?check_virustotal=false"]);

    handler = (request) => request.socket.destroy();
    const error = { code: "unreachable", maybeDone: true };
    expect(await send()).toEqual({ ok: false, error });
    expect(calls).toHaveLength(2);
  });

  it("writes the names of unexpected fields into the log, but nothing they contain", async () => {
    const logged = [vi.mocked(console.warn), vi.spyOn(console, "error"), vi.spyOn(console, "log")];
    handler = json({ detail: "secret path" }, 500);
    await getDashboardStats();
    handler = json({ emails: [{ id: "secret id", subject: "secret subject" }] });
    await getRecentEmails();
    handler = json({ email: { subject: "secret subject" }, decision: "secret decision" });
    await send();
    await getStoredAnalysis(4711);

    const lines = JSON.stringify(logged.map((method) => method.mock.calls));
    expect(lines).toContain("GET /dashboard/recent: unexpected response (emails.0.id)");
    expect(lines).toContain("POST /analyze");
    expect(lines).toContain("GET /emails/{id}");
    expect(lines).not.toMatch(/secret|4711/);
  });

  it("sends a neutral file name and the raw message", async () => {
    let received = "";
    handler = (request, response) => {
      request.setEncoding("utf8").on("data", (chunk: string) => (received += chunk));
      request.on("end", () => json(deliver)(request, response));
    };
    const result = await analyzeEmail(new File(["Subject: x"], "case 4411 Jane Doe.eml"), {
      checkVirusTotal: true,
    });
    expect(result).toMatchObject({ ok: true, data: { decision: "DELIVER" } });
    expect(calls).toEqual(["POST /analyze?check_virustotal=true"]);
    expect(received).toContain('name="file"; filename="message.eml"');
    expect(received).toContain("Subject: x");
    expect(received).not.toContain("Jane");
  });

  it("follows no redirect", async () => {
    handler = (_, response) => {
      response.writeHead(307, { Location: "/elsewhere" });
      response.end();
    };
    expect(await send()).toMatchObject({ ok: false, error: { code: "unreachable" } });
    expect(await getDashboardStats()).toMatchObject({ ok: false, error: { code: "unreachable" } });
    expect(calls.filter((call) => call.endsWith(" /elsewhere"))).toEqual([]);
  });

  it("stops reading an answer that does not end", async () => {
    handler = (_, response) => {
      response.writeHead(200, { "Content-Type": "application/json" });
      const piece = Buffer.alloc(1024 * 1024, " ");
      const more = () => {
        while (!response.destroyed && response.write(piece));
        response.once("drain", more);
      };
      more();
    };
    expect(await getDashboardStats()).toMatchObject({
      error: { code: "invalid_response", fields: ["yanıtın tamamı (8 MB sınırını aşıyor)"] },
    });
  });

  it("tells a timeout, a cancellation and a stopped backend apart", async () => {
    handler = () => undefined;
    expect(await send()).toMatchObject({ error: { code: "timeout" } });

    const controller = new AbortController();
    const cancelled = analyzeEmail(new Blob(["x"]), {
      checkVirusTotal: false,
      signal: controller.signal,
    });
    setTimeout(() => controller.abort(), 50);
    expect(await cancelled).toMatchObject({ error: { code: "cancelled" } });

    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    expect(await checkHealth()).toMatchObject({ error: { code: "unreachable" } });
  });

  it("waits less for data that a page can do without, but never longer than configured", async () => {
    handler = () => undefined;
    const timeOf = async (timeoutMs?: number) => {
      const start = performance.now();
      expect(await getStoredAnalysis(5, { timeoutMs })).toMatchObject({
        error: { code: "timeout" },
      });
      return performance.now() - start;
    };
    expect(await timeOf(50)).toBeLessThan(250);
    expect(await timeOf()).toBeGreaterThan(250);
    expect(await timeOf(5_000)).toBeLessThan(2_000);
  });

  it("does not take a web page for data", async () => {
    handler = (_, response) => response.end("<h1>Proxy login</h1>");
    expect(await getDashboardStats()).toMatchObject({
      ok: false,
      error: { code: "invalid_response", fields: ["yanıtın tamamı (JSON değil)"] },
    });
  });
});
