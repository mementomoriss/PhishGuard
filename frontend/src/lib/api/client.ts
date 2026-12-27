import { fail, isApiError, type Result } from "@/lib/domain/errors";
import type { Analysis, StoredEmail } from "@/lib/domain/types";

/** Browser-side calls. They only ever go to this app's own /api routes. */

export type BackendState = "online" | "offline" | "not_configured";

/**
 * Longer than the server waits for the backend, so its answer comes first. It
 * asks twice: whether the record is still the one on the page, then for the change.
 */
const CHANGE_TIMEOUT_MS = 20_000;

/** The /api routes answer with a Result, which the server has already checked. */
function isResult(value: unknown): value is Result<never> {
  if (typeof value !== "object" || value === null || !("ok" in value)) return false;
  return value.ok === true ? "data" in value : "error" in value && isApiError(value.error);
}

/** A hosting platform can answer before our route does, and then not in JSON. */
function errorForPlatformStatus(status: number): Result<never> {
  if (status === 413) return fail("too_large", { status });
  if (status === 408 || status === 504) return fail("timeout", { status, maybeDone: true });
  return fail("server_error", { status, maybeDone: true });
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Only for requests that change something, hence `maybeDone`. */
async function send<T>(path: string, init: RequestInit): Promise<Result<T>> {
  let response: Response;
  let body: string;
  try {
    response = await fetch(path, init);
    // The connection can still break here, after the status has arrived.
    body = await response.text();
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      return fail("timeout", { maybeDone: true });
    }
    return init.signal?.aborted ? fail("cancelled") : fail("offline", { maybeDone: true });
  }
  const payload = parseJson(body);
  return isResult(payload) ? payload : errorForPlatformStatus(response.status);
}

export async function requestAnalysis(
  file: File,
  options: { checkVirusTotal: boolean; signal: AbortSignal },
): Promise<Result<Analysis>> {
  let copy: File;
  try {
    // A file that was changed or deleted after it was chosen fails here. While
    // sending it, the same would look like a lost connection.
    copy = new File([await file.arrayBuffer()], file.name);
  } catch {
    return fail("file_changed");
  }

  const form = new FormData();
  form.append("file", copy);
  form.append("check_virustotal", String(options.checkVirusTotal));
  return send("/api/analyze", { method: "POST", body: form, signal: options.signal });
}

/** What can be done with a quarantined email. */
export const RECORD_ACTIONS = ["release", "delete"] as const;
export type RecordAction = (typeof RECORD_ACTIONS)[number];

/** The time of the analysis goes along, because a record number can be given out again. */
export function requestRecordAction(
  action: RecordAction,
  { id, analyzedAt }: Pick<StoredEmail, "id" | "analyzedAt">,
): Promise<Result<null>> {
  const signal = AbortSignal.timeout(CHANGE_TIMEOUT_MS);
  const shown = analyzedAt ? `?${new URLSearchParams({ analyzedAt })}` : "";
  return action === "release"
    ? send(`/api/quarantine/${id}/release${shown}`, { method: "POST", signal })
    : send(`/api/quarantine/${id}${shown}`, { method: "DELETE", signal });
}

export async function requestBackendState(signal: AbortSignal): Promise<BackendState> {
  const response = await fetch("/api/health", { signal, cache: "no-store" });
  const payload: unknown = await response.json();
  if (typeof payload === "object" && payload !== null && "state" in payload) {
    const { state } = payload;
    if (state === "online" || state === "offline" || state === "not_configured") return state;
  }
  return "offline";
}
