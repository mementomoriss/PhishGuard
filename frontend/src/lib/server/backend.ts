import "server-only";

import { fail, ok, type ApiError, type ApiErrorCode, type Result } from "@/lib/domain/errors";
import type {
  Analysis,
  DashboardStats,
  QuarantinePage,
  StoredAnalysis,
  StoredEmail,
  ThreatReport,
} from "@/lib/domain/types";
import { format, formatBytes } from "@/lib/format";
import { t } from "@/lib/texts";
import { z } from "zod";
import { readServerConfig } from "./config";
import { parseAnalysis } from "./parse-analysis";
import {
  parseAnalyzedAt,
  parseDashboardStats,
  parseQuarantine,
  parseRecentEmails,
  parseStoredAnalysis,
  parseThreatReport,
} from "./parse-records";
import { readLimited } from "./read-limited";

/** The only module that talks to the PhishGuard backend. */

const PMG_TIMEOUT_MS = 30_000;

const pmgSchema = z.object({
  emails: z.array(
    z.object({
      id: z.string(),
      sender: z.string().nullish(),
      recipient: z.string().nullish(),
      subject: z.string().nullish(),
      risk_score: z.coerce.number().nullish(),
      created_at: z.number().nullish(),
    }),
  ),
});

export type PmgEmail = z.infer<typeof pmgSchema>["emails"][number];

const HEALTH_TIMEOUT_MS = 4_000;
const RETRY_DELAY_MS = 300;
/** The most the backend is expected to return; more than this is not read. */
const MAX_RESPONSE_BYTES = 8 * 1024 * 1024;

interface RequestOptions extends Pick<RequestInit, "method" | "body"> {
  timeoutMs: number;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

function transportError(error: unknown, callerSignal: AbortSignal | undefined): ApiError {
  if (callerSignal?.aborted) return { code: "cancelled" };
  if (error instanceof DOMException && error.name === "TimeoutError") return { code: "timeout" };
  return { code: "unreachable" };
}

async function request(path: string, options: RequestOptions): Promise<Result<unknown>> {
  const { backendUrl } = readServerConfig();
  if (!backendUrl) return fail("not_configured");

  const { timeoutMs, signal: callerSignal, headers, ...init } = options;
  const timeout = AbortSignal.timeout(timeoutMs);
  const signal = callerSignal ? AbortSignal.any([callerSignal, timeout]) : timeout;

  let response: Response;
  let body: string;
  try {
    response = await fetch(`${backendUrl}${path}`, {
      ...init,
      signal,
      cache: "no-store",
      // Following a redirect could send an email, or this server, somewhere else.
      redirect: "error",
      headers: { Accept: "application/json", ...headers },
    });
    const bytes = response.body
      ? await readLimited(response.body, MAX_RESPONSE_BYTES)
      : new Uint8Array();
    if (!bytes) {
      const limit = formatBytes(MAX_RESPONSE_BYTES);
      return fail("invalid_response", {
        status: response.status,
        fields: [format(t.errors.longAnswer, { limit })],
      });
    }
    body = new TextDecoder().decode(bytes);
  } catch (error) {
    return { ok: false, error: transportError(error, callerSignal) };
  }

  if (!response.ok) return { ok: false, error: errorForStatus(response.status) };

  try {
    return ok(JSON.parse(body) as unknown);
  } catch {
    return fail("invalid_response", { status: response.status, fields: [t.errors.notJson] });
  }
}

/**
 * Only the status is used. The backend's `detail` can carry exception text with
 * file paths or connection strings, so it is not passed on or logged.
 */
function errorForStatus(status: number): ApiError {
  if (status === 404) return { code: "not_found", status };
  if (status === 408 || status === 504) return { code: "timeout", status };
  if (status === 413) return { code: "too_large", status };
  if (status === 502 || status === 503) return { code: "unreachable", status };
  if (status >= 500) return { code: "server_error", status };
  return { code: "rejected", status };
}

function isWorthRetrying(error: ApiError): boolean {
  return error.code === "unreachable" || error.code === "server_error";
}

function logInvalidResponse(endpoint: string, error: ApiError) {
  if (error.code !== "invalid_response") return;
  console.warn(`[backend] ${endpoint}: unexpected response (${error.fields?.join(", ")})`);
}

/** The backend may have done its work and only the answer got lost. */
const IN_DOUBT: ReadonlySet<ApiErrorCode> = new Set(["timeout", "unreachable", "invalid_response"]);

function markInDoubt<T>(result: Result<T>): Result<T> {
  if (result.ok || !IN_DOUBT.has(result.error.code)) return result;
  return { ok: false, error: { ...result.error, maybeDone: true } };
}

interface ReadOptions {
  /** Shortens the configured limit for data the page can do without. */
  timeoutMs?: number;
}

/**
 * Reads are safe to repeat, so one is retried once after a transient failure.
 * `endpoint` is the name used in the log, which keeps record numbers out of it.
 */
async function read<T>(
  endpoint: string,
  path: string,
  parse: (payload: unknown) => Result<T>,
  options: ReadOptions = {},
): Promise<Result<T>> {
  const timeoutMs = Math.min(readServerConfig().readTimeoutMs, options.timeoutMs ?? Infinity);
  const send = () => request(path, { method: "GET", timeoutMs });

  let response = await send();
  if (!response.ok && isWorthRetrying(response.error)) {
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    response = await send();
  }
  if (!response.ok) return response;

  const result = parse(response.data);
  if (!result.ok) logInvalidResponse(endpoint, result.error);
  return result;
}

/** The backend answers at most 100 emails at a time. */
const RECENT_LIMIT = 50;
export const QUARANTINE_PAGE_SIZE = 100;

export function getDashboardStats(): Promise<Result<DashboardStats>> {
  return read("GET /dashboard/stats", "/dashboard/stats", parseDashboardStats);
}

export function getRecentEmails(): Promise<Result<StoredEmail[]>> {
  const path = `/dashboard/recent?limit=${RECENT_LIMIT}`;
  return read("GET /dashboard/recent", path, parseRecentEmails);
}

/** Pages are numbered from 1, the newest email first. */
export function getQuarantine(page: number): Promise<Result<QuarantinePage>> {
  const offset = (page - 1) * QUARANTINE_PAGE_SIZE;
  const path = `/quarantine?limit=${QUARANTINE_PAGE_SIZE}&offset=${offset}`;
  return read("GET /quarantine", path, parseQuarantine);
}

export function getThreatReport(): Promise<Result<ThreatReport>> {
  return read("GET /reports/threats", "/reports/threats", parseThreatReport);
}

/** For an address with a record number, 404 means that the record is not there. */
function aboutRecord<T>(result: Result<T>): Result<T> {
  if (result.ok || result.error.code !== "not_found") return result;
  return fail("record_not_found", { status: result.error.status });
}

export async function getStoredAnalysis(
  id: number,
  options?: ReadOptions,
): Promise<Result<StoredAnalysis>> {
  return aboutRecord(await read("GET /emails/{id}", `/emails/${id}`, parseStoredAnalysis, options));
}

/** What the user was looking at when they asked for a change. */
interface ShownRecord {
  id: number;
  analyzedAt: string | null;
}

/**
 * SQLite gives the number of a deleted record to the next one, so in a tab that
 * was left open an old line can name an email that nobody has seen there. The
 * time of the analysis tells the two apart. A record whose details cannot be
 * read proves nothing, and must not become impossible to delete.
 */
async function checkStillShown({ id, analyzedAt }: ShownRecord): Promise<Result<null>> {
  const { readTimeoutMs } = readServerConfig();
  const current = await request(`/emails/${id}`, { method: "GET", timeoutMs: readTimeoutMs });
  if (!current.ok)
    return current.error.code === "invalid_response" ? ok(null) : aboutRecord(current);
  return parseAnalyzedAt(current.data) === analyzedAt ? ok(null) : fail("record_not_found");
}

/**
 * Changes one stored record. Never repeated automatically: after a timeout the
 * change may already have been made.
 */
async function changeQuarantine(
  shown: ShownRecord,
  method: "POST" | "DELETE",
  path: string,
): Promise<Result<null>> {
  const check = await checkStillShown(shown);
  if (!check.ok) return check;

  const { readTimeoutMs } = readServerConfig();
  const response = await request(path, { method, timeoutMs: readTimeoutMs });
  if (response.ok) return ok(null);
  if (response.error.status === 400) return fail("not_quarantined", { status: 400 });
  return markInDoubt(aboutRecord(response));
}

/** Sets the stored decision to Deliver. The backend does not send any email. */
export function releaseEmail(shown: ShownRecord): Promise<Result<null>> {
  return changeQuarantine(shown, "POST", `/quarantine/${shown.id}/release`);
}

/** Removes the record with its links and attachment names. */
export function deleteEmail(shown: ShownRecord): Promise<Result<null>> {
  return changeQuarantine(shown, "DELETE", `/quarantine/${shown.id}`);
}

export async function checkHealth(): Promise<Result<true>> {
  const response = await request("/health", { method: "GET", timeoutMs: HEALTH_TIMEOUT_MS });
  return response.ok ? ok(true) : response;
}

/**
 * Sends one message to POST /analyze. Never repeated automatically: the backend
 * stores a record for every call.
 */
export async function analyzeEmail(
  file: Blob,
  options: { checkVirusTotal: boolean; signal?: AbortSignal },
): Promise<Result<Analysis>> {
  const { analyzeTimeoutMs } = readServerConfig();
  const form = new FormData();
  // The backend only looks at the extension. The original name can identify
  // people or cases, so it stays in the browser.
  form.append("file", file, "message.eml");

  const response = await request(`/analyze?check_virustotal=${options.checkVirusTotal}`, {
    method: "POST",
    body: form,
    timeoutMs: analyzeTimeoutMs,
    signal: options.signal,
  });
  if (!response.ok) {
    return response.error.code === "server_error"
      ? fail("analysis_failed", { status: response.error.status })
      : markInDoubt(response);
  }

  const result = parseAnalysis(response.data, { virusTotalRequested: options.checkVirusTotal });
  if (!result.ok) logInvalidResponse("POST /analyze", result.error);
  return markInDoubt(result);
}

/**
 * PMG'nin spam karantinası, salt okunur. Anahtar yalnızca sunucuda kalır.
 * PMG'ye giriş ve kullanıcı başına sorgu yapıldığı için süre uzundur.
 */
export async function getPmgQuarantine(): Promise<Result<PmgEmail[]>> {
  const apiKey = process.env.PHISHGUARD_INTERNAL_API_KEY?.trim();
  if (!apiKey) return fail("not_configured");

  const response = await request("/pmg/quarantine/list", {
    method: "GET",
    timeoutMs: PMG_TIMEOUT_MS,
    headers: { "x-api-key": apiKey },
  });
  if (!response.ok) return response;

  const parsed = pmgSchema.safeParse(response.data);
  return parsed.success ? ok(parsed.data.emails) : fail("invalid_response");
}
