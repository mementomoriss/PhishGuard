/** Every way a request can fail, as a closed list the interface can explain. */
export const API_ERROR_CODES = [
  // before the backend is involved
  "no_file",
  "multiple_files",
  "wrong_type",
  "empty_file",
  "too_large",
  "header_too_long",
  "file_changed",
  "forbidden",
  "not_configured",
  // talking to the backend
  "unreachable",
  "timeout",
  "not_found",
  "rejected",
  "analysis_failed",
  "record_not_found",
  "not_quarantined",
  "server_error",
  "invalid_response",
  // in the browser
  "offline",
  "cancelled",
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export interface ApiError {
  code: ApiErrorCode;
  /** HTTP status received from the backend, when there was one. */
  status?: number;
  /** For invalid_response: field names that were missing or unexpected. */
  fields?: string[];
  /**
   * For a request that changes something: it was sent, but no usable answer came
   * back. What it asked for may have been done all the same.
   */
  maybeDone?: true;
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: ApiError };

export function ok<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function fail(
  code: ApiErrorCode,
  extra: Omit<ApiError, "code"> = {},
): { ok: false; error: ApiError } {
  return { ok: false, error: { code, ...extra } };
}

export function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === "object" &&
    value !== null &&
    "code" in value &&
    (API_ERROR_CODES as readonly unknown[]).includes(value.code)
  );
}
