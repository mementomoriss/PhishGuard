export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];
export const DEFAULT_THEME: Theme = "system";

/** Display preferences only. Nothing from an analyzed email goes into a cookie. */
export const PREFERENCE_COOKIES = {
  theme: "phishguard_theme",
  timeZone: "phishguard_tz",
} as const;

export function isTheme(value: unknown): value is Theme {
  return (THEMES as readonly unknown[]).includes(value);
}

export function isTimeZone(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 64) return false;
  try {
    new Intl.DateTimeFormat("tr-TR", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}
