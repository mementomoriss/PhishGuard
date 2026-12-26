import "server-only";

import { NextResponse } from "next/server";
import type { ApiErrorCode, Result } from "@/lib/domain/errors";

const STATUS_BY_CODE: Partial<Record<ApiErrorCode, number>> = {
  no_file: 400,
  multiple_files: 400,
  empty_file: 400,
  forbidden: 403,
  record_not_found: 404,
  not_quarantined: 409,
  too_large: 413,
  header_too_long: 413,
  wrong_type: 415,
  rejected: 422,
  cancelled: 499,
  not_configured: 503,
  timeout: 504,
};

/** Answers a call from the browser with the result itself, never cached. */
export function respond(result: Result<unknown>) {
  return NextResponse.json(result, {
    status: result.ok ? 200 : (STATUS_BY_CODE[result.error.code] ?? 502),
    headers: { "Cache-Control": "no-store" },
  });
}
