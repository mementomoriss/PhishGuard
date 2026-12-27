import type { NextRequest } from "next/server";
import { fail } from "@/lib/domain/errors";
import { analyzeEmail } from "@/lib/server/backend";
import { readServerConfig } from "@/lib/server/config";
import { respond } from "@/lib/server/respond";
import { isSameOrigin } from "@/lib/server/same-origin";
import { readAnalyzeUpload } from "@/lib/server/upload";

/** Seconds. VirusTotal lookups can take the backend up to 20 s for each link. */
export const maxDuration = 120;

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request.headers)) return respond(fail("forbidden"));

  const upload = await readAnalyzeUpload(request, readServerConfig().maxUploadBytes);
  if (!upload.ok) return respond(upload);

  const { file, checkVirusTotal } = upload.data;
  return respond(await analyzeEmail(file, { checkVirusTotal, signal: request.signal }));
}
