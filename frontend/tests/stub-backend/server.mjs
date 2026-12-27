/**
 * A stand-in for the FastAPI backend, for tests only.
 *
 *   node tests/stub-backend/server.mjs [port]
 *
 * PUT /__scenario/<name> refills its database and switches how it behaves;
 * `?emails=3` keeps only the newest three. An uploaded message picks its own
 * result with a header line such as `X-Stub-Result: quarantine`.
 */
import { createServer } from "node:http";
import { setTimeout as wait } from "node:timers/promises";
import { ANALYSES, storedEmails, toStoredEmail } from "./fixtures.mjs";

/** Each scenario names the requests it breaks, and how. */
const READS = ["stats", "recent", "quarantine", "threats", "email"];
const SCENARIOS = {
  ok: {},
  "old-backend": { broken: READS, answer: notFound },
  "server-error": { broken: READS, answer: serverError },
  malformed: { broken: READS, answer: webPage },
  hang: { broken: [...READS, "health"], answer: () => undefined },
  "no-health": { broken: ["health"], answer: serverError },
  "no-recent": { broken: ["recent"], answer: serverError },
  "no-details": { broken: ["email"], answer: serverError },
  "analyze-error": { broken: ["analyze"], answer: serverError },
  "analyze-malformed": {
    broken: ["analyze"],
    answer: (response) => json(response, 200, { decision: { decision: "MAYBE", risk_score: 900 } }),
  },
  "analyze-hang": { broken: ["analyze"], answer: () => undefined },
  "change-error": { broken: ["release", "delete"], answer: serverError },
  "change-hang": { broken: ["release", "delete"], answer: () => undefined },
};

const port = Number(process.argv[2] ?? 8100);
/** The same for every refill, so a page that is open meanwhile still shows existing emails. */
const startedAt = Date.now();
let scenario = SCENARIOS.ok;
let delay = 0;
/** Newest first, like every list of the API. */
let emails = storedEmails(startedAt);
let calls = {};

function json(response, status, body) {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
}

function notFound(response) {
  json(response, 404, { detail: "Not Found" });
}

function serverError(response) {
  json(response, 500, { detail: "secret: C:\\secret\\path" });
}

function webPage(response) {
  response.writeHead(200, { "Content-Type": "text/html" });
  response.end("<!doctype html><h1>Proxy login</h1>");
}

const unknownEmail = (response) => json(response, 404, { detail: "E-posta bulunamadı." });
const withDecision = (decision) => emails.filter((email) => email.decision === decision);
const listed = ({ id, sender, recipient, subject, risk_score, decision, created_at }) => ({
  id,
  sender,
  recipient,
  subject,
  risk_score,
  decision,
  created_at,
});

function average(list) {
  const sum = list.reduce((total, { risk_score }) => total + risk_score, 0);
  return list.length ? Math.round((sum / list.length) * 100) / 100 : 0;
}

/** The handlers follow the functions of backend/main.py with the same paths. */
const HANDLERS = {
  health: ({ response }) => json(response, 200, { status: "healthy", project: "PhishGuard" }),

  stats: ({ response }) => {
    const [delivered, tagged, quarantined] = ["DELIVER", "TAG", "QUARANTINE"].map(
      (decision) => withDecision(decision).length,
    );
    json(response, 200, {
      total_emails: emails.length,
      delivered_emails: delivered,
      tagged_emails: tagged,
      quarantined_emails: quarantined,
      threat_emails: tagged + quarantined,
      average_risk_score: average(emails),
      distribution: { delivered, tagged, quarantined },
    });
  },

  recent: ({ response, query }) => {
    const page = emails.slice(0, Number(query.get("limit") ?? 10)).map(listed);
    json(response, 200, { count: page.length, emails: page });
  },

  quarantine: ({ response, query }) => {
    const all = withDecision("QUARANTINE");
    const offset = Number(query.get("offset") ?? 0);
    const page = all.slice(offset, offset + Number(query.get("limit") ?? 10)).map(listed);
    json(response, 200, { count: page.length, total: all.length, emails: page });
  },

  threats: ({ response }) => {
    const threats = emails.filter(({ decision }) => decision !== "DELIVER");
    const top = [...threats].sort((a, b) => b.risk_score - a.risk_score).slice(0, 10);
    json(response, 200, {
      total_threats: threats.length,
      tagged_emails: withDecision("TAG").length,
      quarantined_emails: withDecision("QUARANTINE").length,
      average_threat_risk: average(threats),
      top_threats: top.map(({ id, sender, subject, risk_score, decision, created_at }) => ({
        id,
        sender,
        subject,
        risk_score,
        decision,
        created_at,
      })),
    });
  },

  email: ({ response, id }) => {
    const email = emails.find((item) => item.id === id);
    return email ? json(response, 200, email) : unknownEmail(response);
  },

  release: ({ response, id }) =>
    change(response, id, (email) => {
      email.decision = "DELIVER";
      return { message: "E-posta teslim edilecek olarak işaretlendi.", email_id: id, decision: "DELIVER" };
    }),

  delete: ({ response, id }) =>
    change(response, id, (email) => {
      emails = emails.filter((item) => item !== email);
      return { message: "Karantina e-postası silindi.", email_id: id };
    }),

  analyze: ({ response, body, query }) => {
    const name = /X-Stub-Result: (\w+)/.exec(body)?.[1] ?? "clean";
    // As in SQLite, the number of a deleted newest record is given out again.
    const database_id = Math.max(0, ...emails.map(({ id }) => id)) + 1;
    const result = { ...structuredClone(ANALYSES[name]), database_id };
    if (query.get("check_virustotal") !== "true") {
      result.virustotal = [];
      result.decision.reasons = result.decision.reasons.filter(
        (reason) => !reason.startsWith("VirusTotal"),
      );
    }
    emails = [toStoredEmail(result), ...emails];
    json(response, 200, result);
  },
};

function change(response, id, apply) {
  const email = emails.find((item) => item.id === id);
  if (!email) return unknownEmail(response);
  if (email.decision !== "QUARANTINE") {
    return json(response, 400, { detail: "Bu e-posta karantinada değil." });
  }
  json(response, 200, apply(email));
}

const ROUTES = [
  ["GET", /^\/health$/, "health"],
  ["GET", /^\/dashboard\/stats$/, "stats"],
  ["GET", /^\/dashboard\/recent$/, "recent"],
  ["GET", /^\/quarantine$/, "quarantine"],
  ["GET", /^\/reports\/threats$/, "threats"],
  ["GET", /^\/emails\/(\d+)$/, "email"],
  ["POST", /^\/quarantine\/(\d+)\/release$/, "release"],
  ["DELETE", /^\/quarantine\/(\d+)$/, "delete"],
  ["POST", /^\/analyze$/, "analyze"],
];

async function readBody(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

function switchScenario(response, name, query) {
  if (!Object.hasOwn(SCENARIOS, name)) return json(response, 400, { error: "unknown scenario" });
  scenario = SCENARIOS[name];
  delay = Number(query.get("delay") ?? 0);
  emails = storedEmails(startedAt);
  emails.length = Math.min(emails.length, Number(query.get("emails") ?? emails.length));
  calls = {};
  json(response, 200, { scenario: name });
}

const server = createServer(async (request, response) => {
  const { pathname, searchParams: query } = new URL(request.url, "http://stub");
  if (pathname.startsWith("/__scenario/")) {
    return switchScenario(response, pathname.split("/").at(-1), query);
  }
  if (pathname === "/__calls") return json(response, 200, calls);

  const body = await readBody(request);
  for (const [method, pattern, name] of ROUTES) {
    const match = pattern.exec(pathname);
    if (!match || method !== request.method) continue;
    calls[name] = (calls[name] ?? 0) + 1;
    if (scenario.broken?.includes(name)) return scenario.answer(response);
    if (name === "analyze" || name === "release" || name === "delete") await wait(delay);
    return HANDLERS[name]({ response, query, body, id: Number(match[1]) });
  }
  notFound(response);
});

server.listen(port, "127.0.0.1", () => console.log(`stub backend on http://127.0.0.1:${port}`));
