import { NextResponse, type NextRequest } from "next/server";
import { findInPmg } from "@/lib/domain/pmg-match";
import { getPmgQuarantine } from "@/lib/server/backend";
import { isSameOrigin } from "@/lib/server/same-origin";

/** Saniye. PMG sorgusu yavaş olabilir. */
export const maxDuration = 60;

function answer(state: "found" | "not_found" | "not_configured" | "error", score?: number | null) {
  return NextResponse.json(
    { state, score: score ?? null },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Konu adres satırına ve kayıtlara düşmesin diye POST ile alınır. */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request.headers)) return new NextResponse(null, { status: 403 });

  const body: unknown = await request.json().catch(() => null);
  const { subject, analyzedAt } = (body ?? {}) as { subject?: unknown; analyzedAt?: unknown };
  if (typeof subject !== "string" || subject.length > 2000) {
    return new NextResponse(null, { status: 400 });
  }

  const list = await getPmgQuarantine();
  if (!list.ok) return answer(list.error.code === "not_configured" ? "not_configured" : "error");

  const email = findInPmg(list.data, subject, typeof analyzedAt === "string" ? analyzedAt : null);
  return email ? answer("found", email.risk_score) : answer("not_found");
}
