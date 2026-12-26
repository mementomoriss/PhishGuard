import { describe, expect, it } from "vitest";
import { API_ERROR_CODES } from "@/lib/domain/errors";
import {
  format,
  formatBytes,
  formatDateTime,
  formatElapsed,
  formatNumber,
  formatRecent,
  formatShare,
} from "@/lib/format";
import { isTheme, isTimeZone } from "@/lib/preferences";
import { buildContentSecurityPolicy } from "@/lib/security/csp";
import { t } from "@/lib/texts";

function flatten(value: unknown, path = ""): [path: string, text: string][] {
  if (typeof value === "string") return [[path, value]];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    flatten(child, path ? `${path}.${key}` : key),
  );
}

describe("texts", () => {
  const texts = flatten(t);

  it("are all there, and in Turkish", () => {
    for (const [path, text] of texts) {
      expect(text.trim(), path).not.toBe("");
      // Without the names of the places that are filled in, such as {score}.
      const words = text.replace(/\{\w+\}/g, "");
      expect(words, path).not.toMatch(
        /\b(the|this|and|with|for|from|you|your|email|file|not|are|was|has|have|please|error|try|again|loading|ready|failed|running|refresh|delete|release|remove|replace|search|cancel|close|open|save|show|more|less|all|new|newer|older|sort|period|back|page|updated?|analyze|analysis|threats?|dashboard|sender|subject|links?|attachments?|score|decision|system|light|dark|theme|settings|copied|choose)\b/i,
      );
    }
  });

  it("keep e-posta on one line", () => {
    const all = texts.map(([, text]) => text).join("\n");
    expect(all).toMatch(/E-\u2060posta/);
    expect(all).not.toMatch(/e-posta/i);
  });

  it("explain every error", () => {
    for (const code of API_ERROR_CODES) {
      expect(t.errors[code]).toMatchObject({ title: expect.any(String), body: expect.any(String) });
    }
  });
});

describe("formatting", () => {
  it("fills in values and leaves unknown places visible", () => {
    expect(format("{a} / {b}", { a: "bir" })).toBe("bir / {b}");
    expect(format("{count} e-posta", { count: 1284 })).toBe("1.284 e-posta");
  });

  it("never rounds a share to none or all", () => {
    expect(formatShare(1, 1000)).toBe("%1");
    expect(formatShare(999, 1000)).toBe("%99");
    expect(formatShare(0, 1000)).toBe("%0");
    expect(formatShare(5, 5)).toBe("%100");
    expect(formatShare(0, 0)).toBe("%0");
  });

  it("writes numbers and dates the Turkish way, in the viewer's time zone", () => {
    expect(formatNumber(41.26, { maximumFractionDigits: 1 })).toBe("41,3");
    const iso = "2026-12-25T22:30:00.000Z";
    expect(formatDateTime(iso, "UTC")).toBe("25 Ara 2026 22:30");
    expect(formatDateTime(iso, "Europe/Istanbul")).toBe("26 Ara 2026 01:30");
  });

  it("writes a recent moment as short as it can", () => {
    const now = "2026-12-26T09:00:00.000Z";
    const recent = (iso: string, timeZone = "Europe/Istanbul") => formatRecent(iso, timeZone, now);
    expect(recent("2026-12-26T06:05:00.000Z")).toBe("09:05");
    // The day is the viewer's: 23:30 in one place is half past two the next day in another.
    expect(recent("2026-12-25T23:30:00.000Z")).toBe("02:30");
    expect(recent("2026-12-25T23:30:00.000Z", "UTC")).toBe("Dün 23:30");
    expect(recent("2026-12-24T12:09:00.000Z")).toBe("24 Ara 15:09");
    expect(recent("2025-12-26T12:09:00.000Z")).toBe("26 Ara 2025");
    // A clock that is a little ahead must not turn today into another day.
    expect(recent("2026-12-26T09:01:00.000Z")).toBe("12:01");
    expect(formatRecent("2026-12-31T22:00:00.000Z", "UTC", "2027-01-01T08:00:00.000Z")).toBe(
      "Dün 22:00",
    );
  });

  it("writes sizes and running time", () => {
    expect(formatBytes(21)).toBe("21 bayt");
    expect(formatBytes(1536)).toBe("1,5 kB");
    expect(formatBytes(10 * 1024 * 1024)).toBe("10 MB");
    expect(formatElapsed(67)).toBe("1:07");
  });
});

describe("preferences", () => {
  it("accept only known values", () => {
    expect([isTheme("dark"), isTheme("<script>"), isTheme(undefined)]).toEqual([
      true,
      false,
      false,
    ]);
    expect(["Europe/Istanbul", "Nowhere/City", 3].map(isTimeZone)).toEqual([true, false, false]);
  });
});

describe("content security policy", () => {
  it("allows no inline code in production", () => {
    const policy = buildContentSecurityPolicy({ nonce: "abc", isDevelopment: false });
    expect(policy).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(policy).toContain("img-src 'self' data:");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).not.toContain("unsafe");
    expect(policy).not.toMatch(/https?:|\*/);
  });
});
