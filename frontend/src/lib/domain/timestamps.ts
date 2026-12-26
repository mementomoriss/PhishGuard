const ISO_WITHOUT_ZONE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;
const ISO_LIKE = /^\d{4}-\d{2}-\d{2}/;

/**
 * Reads a timestamp from the backend and returns it as ISO 8601 in UTC.
 *
 * The database writes UTC, but SQLite and some drivers drop the offset on the
 * way out. A timestamp without an offset is therefore read as UTC; leaving it to
 * `new Date` would silently shift it by the viewer's time zone.
 */
export function parseBackendTimestamp(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    // Unix time, in seconds or milliseconds.
    return toIso(new Date(value < 1e11 ? value * 1000 : value));
  }
  if (typeof value !== "string") return null;

  const text = value.trim();
  if (!ISO_LIKE.test(text)) return null;
  // Python's isoformat() writes microseconds; keep the three digits JS reads.
  const trimmed = text.replace(/(\.\d{3})\d+/, "$1").replace(" ", "T");
  return toIso(new Date(ISO_WITHOUT_ZONE.test(trimmed) ? `${trimmed}Z` : trimmed));
}

function toIso(date: Date): string | null {
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
