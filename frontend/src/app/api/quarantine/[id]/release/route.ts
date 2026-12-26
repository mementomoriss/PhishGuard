import type { NextRequest } from "next/server";
import { fail } from "@/lib/domain/errors";
import { parsePositiveInteger } from "@/lib/domain/positive-integer";
import { releaseEmail } from "@/lib/server/backend";
import { respond } from "@/lib/server/respond";
import { isSameOrigin } from "@/lib/server/same-origin";

export async function POST(
  request: NextRequest,
  context: RouteContext<"/api/quarantine/[id]/release">,
) {
  if (!isSameOrigin(request.headers)) return respond(fail("forbidden"));

  const id = parsePositiveInteger((await context.params).id);
  const analyzedAt = request.nextUrl.searchParams.get("analyzedAt");
  return respond(id === null ? fail("record_not_found") : await releaseEmail({ id, analyzedAt }));
}
