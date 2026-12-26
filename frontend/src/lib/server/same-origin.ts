import "server-only";

/**
 * Browsers say where a request comes from. Another site must not be able to
 * upload, release or delete anything through a visitor's browser.
 */
export function isSameOrigin(headers: Headers): boolean {
  const fetchSite = headers.get("sec-fetch-site");
  if (fetchSite) return fetchSite === "same-origin";

  // Browsers leave Sec-Fetch-Site out on plain http:// addresses.
  const origin = headers.get("origin");
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
