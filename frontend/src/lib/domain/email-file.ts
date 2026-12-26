import type { ApiErrorCode } from "./errors";

export const EMAIL_FILE_ACCEPT = ".eml,message/rfc822";

type FileProblem = Extract<ApiErrorCode, "wrong_type" | "empty_file" | "too_large">;

/**
 * The same checks in the browser and on the server. They follow the backend,
 * which goes by the extension; the MIME type a browser reports for .eml differs
 * between systems, so it is not used.
 */
export function checkEmailFile(
  file: { name: string; size: number },
  maxBytes: number,
): FileProblem | null {
  if (!/\.eml$/i.test(file.name.trim())) return "wrong_type";
  if (file.size === 0) return "empty_file";
  if (file.size > maxBytes) return "too_large";
  return null;
}
