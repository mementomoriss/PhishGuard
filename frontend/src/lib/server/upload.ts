import "server-only";

import { fail, ok, type Result } from "@/lib/domain/errors";
import { checkEmailFile } from "@/lib/domain/email-file";
import { readLimited } from "./read-limited";

/** Room for the multipart boundary, headers and the option field. */
const MULTIPART_OVERHEAD_BYTES = 16 * 1024;

/**
 * Sender, recipient and subject come from the header and are part of every list
 * the backend returns. One subject of several megabytes would make those lists
 * too large to read for everybody. Real headers stay far below this limit.
 */
const MAX_HEADER_BYTES = 64 * 1024;
/** Python's parser accepts all three kinds of line ending, so all three count here. */
const EMPTY_LINE = /(?:\r\n|\n|\r(?!\n))(?:\r\n|\n|\r(?!\n))/;

async function hasLongHeader(file: File): Promise<boolean> {
  if (file.size <= MAX_HEADER_BYTES) return false;
  const start = Buffer.from(await file.slice(0, MAX_HEADER_BYTES).arrayBuffer());
  return !EMPTY_LINE.test(start.toString("latin1"));
}

export interface AnalyzeUpload {
  file: File;
  checkVirusTotal: boolean;
}

export async function readAnalyzeUpload(
  request: Request,
  maxUploadBytes: number,
): Promise<Result<AnalyzeUpload>> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data") || !request.body) {
    return fail("no_file");
  }

  const bodyLimit = maxUploadBytes + MULTIPART_OVERHEAD_BYTES;
  if (Number(request.headers.get("content-length") ?? 0) > bodyLimit) return fail("too_large");

  const body = await readLimited(request.body, bodyLimit);
  if (!body) return fail("too_large");

  let form: FormData;
  try {
    form = await new Response(body, { headers: { "Content-Type": contentType } }).formData();
  } catch {
    return fail("no_file");
  }

  const files = form.getAll("file").filter((entry) => entry instanceof File);
  if (files.length > 1) return fail("multiple_files");
  const [file] = files;
  if (!file) return fail("no_file");

  const problem = checkEmailFile(file, maxUploadBytes);
  if (problem) return fail(problem);
  if (await hasLongHeader(file)) return fail("header_too_long");

  return ok({ file, checkVirusTotal: form.get("check_virustotal") === "true" });
}
