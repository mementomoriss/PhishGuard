import { NextResponse } from "next/server";
import type { BackendState } from "@/lib/api/client";
import { checkHealth } from "@/lib/server/backend";

export const dynamic = "force-dynamic";

/** Always answers 200: "the backend is down" is a result, not a failed request. */
export async function GET() {
  const result = await checkHealth();
  const state: BackendState = result.ok
    ? "online"
    : result.error.code === "not_configured"
      ? "not_configured"
      : "offline";

  return NextResponse.json({ state }, { headers: { "Cache-Control": "no-store" } });
}
