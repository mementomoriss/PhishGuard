/** The largest value of an Integer column, which the backend uses for ids. */
const LARGEST = 2_147_483_647;

/** Reads a record or page number from an address. Null for anything else. */
export function parsePositiveInteger(value: unknown): number | null {
  if (typeof value !== "string" || !/^[1-9]\d{0,9}$/.test(value)) return null;
  const number = Number(value);
  return number <= LARGEST ? number : null;
}
