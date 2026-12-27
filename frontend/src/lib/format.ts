import { t } from "./texts";

const LANGUAGE = "tr-TR";

const PLACEHOLDER = /\{(\w+)\}/g;

/** Fills in the marked places of a text. A number is written with its separators. */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(PLACEHOLDER, (token, name: string) => {
    const value = values[name];
    return typeof value === "number" ? formatNumber(value) : (value ?? token);
  });
}

export function formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(LANGUAGE, options).format(value);
}

/** A share of a whole. Rounded, but never to %0 or %100 when that is not exact. */
export function formatShare(part: number, whole: number): string {
  if (whole <= 0) return formatNumber(0, { style: "percent" });
  const exact = part / whole;
  const rounded = Math.round(exact * 100) / 100;
  const shown = exact > 0 && rounded === 0 ? 0.01 : exact < 1 && rounded === 1 ? 0.99 : rounded;
  return formatNumber(shown, { style: "percent", maximumFractionDigits: 0 });
}

export function formatDateTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat(LANGUAGE, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(new Date(iso));
}

export function formatTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat(LANGUAGE, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(new Date(iso));
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** A calendar day as a number of milliseconds, which only serves to compare days. */
function dayOf(iso: string, timeZone: string): number {
  // The Swedish way to write a date is the one of ISO 8601.
  return Date.parse(new Intl.DateTimeFormat("sv-SE", { timeZone }).format(new Date(iso)));
}

/**
 * As short as a list on a phone needs it, seen from `now`: 16:09, Dün 16:09,
 * 24 Ara 16:09, and for another year 24 Ara 2025.
 */
export function formatRecent(iso: string, timeZone: string, now: string): string {
  const day = dayOf(iso, timeZone);
  const age = dayOf(now, timeZone) - day;
  const time = formatTime(iso, timeZone);
  if (age === 0) return time;
  if (age === DAY_MS) return `${t.common.yesterday} ${time}`;
  const isThisYear =
    new Date(day).getUTCFullYear() === new Date(dayOf(now, timeZone)).getUTCFullYear();
  const date = new Intl.DateTimeFormat(LANGUAGE, {
    day: "2-digit",
    month: "short",
    year: isThisYear ? undefined : "numeric",
    timeZone,
  }).format(new Date(iso));
  return isThisYear ? `${date} ${time}` : date;
}

const BYTE_UNITS = ["byte", "kilobyte", "megabyte", "gigabyte"] as const;

export function formatBytes(bytes: number): string {
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < BYTE_UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return formatNumber(value, {
    style: "unit",
    unit: BYTE_UNITS[unit],
    unitDisplay: unit === 0 ? "long" : "short",
    maximumFractionDigits: value < 10 && unit > 0 ? 1 : 0,
  });
}

/** 0:07, 1:42. For a running clock. */
export function formatElapsed(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
