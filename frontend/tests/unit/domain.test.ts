import { describe, expect, it } from "vitest";
import { bandForScore, countDecisions, isReleased } from "@/lib/domain/decision";
import { checkEmailFile } from "@/lib/domain/email-file";
import { splitFileName } from "@/lib/domain/file-name";
import { parsePositiveInteger } from "@/lib/domain/positive-integer";
import { parseReason } from "@/lib/domain/reasons";
import { matchesSearch } from "@/lib/domain/search";
import { parseSender } from "@/lib/domain/sender";
import { parseBackendTimestamp } from "@/lib/domain/timestamps";

describe("decisions", () => {
  it.each([
    [0, "DELIVER"],
    [29, "DELIVER"],
    [30, "TAG"],
    [69, "TAG"],
    [70, "QUARANTINE"],
    [100, "QUARANTINE"],
  ] as const)("puts a score of %i in %s", (score, band) => {
    expect(bandForScore(score)).toBe(band);
  });

  it("counts only known decisions", () => {
    expect(countDecisions([{ decision: "TAG" }, { decision: null }, { decision: "TAG" }])).toEqual({
      DELIVER: 0,
      TAG: 2,
      QUARANTINE: 0,
    });
  });

  it("recognises a released email by a score that never leads to Deliver", () => {
    expect(isReleased({ decision: "DELIVER", riskScore: 70 })).toBe(true);
    expect(isReleased({ decision: "DELIVER", riskScore: 69 })).toBe(false);
    expect(isReleased({ decision: "DELIVER", riskScore: null })).toBe(false);
    expect(isReleased({ decision: "QUARANTINE", riskScore: 100 })).toBe(false);
  });
});

describe("parsePositiveInteger", () => {
  it.each([
    ["1", 1],
    ["2147483647", 2_147_483_647],
    ["2147483648", null],
    ["0", null],
    ["-3", null],
    ["01", null],
    ["1.5", null],
    ["1e3", null],
    [" 7", null],
    ["7/../8", null],
    ["", null],
    [undefined, null],
    [["1", "2"], null],
  ])("reads %j as %j", (value, expected) => {
    expect(parsePositiveInteger(value)).toBe(expected);
  });
});

describe("parseReason", () => {
  it("takes the values out of a sentence", () => {
    expect(parseReason("Şüpheli e-posta ifadeleri: ödül, hemen tıklayın")).toEqual({
      code: "suspicious_phrases",
      phrases: ["ödül", "hemen tıklayın"],
    });
    expect(parseReason("Gönderen ve bağlantı alan adı farklı: a.example / b.example")).toEqual({
      code: "domain_mismatch",
      senderDomain: "a.example",
      linkDomain: "b.example",
    });
  });

  it("names a phrase once that the backend lists in two spellings", () => {
    expect(parseReason("Şüpheli e-posta ifadeleri: ücretsiz, ucretsiz, ödül, odul")).toEqual({
      code: "suspicious_phrases",
      phrases: ["ücretsiz", "ödül"],
    });
  });

  it("keeps a sentence it does not know as it is", () => {
    expect(parseReason("Yeni bir kural.")).toEqual({ code: "other", text: "Yeni bir kural." });
    expect(parseReason("Gönderen ve bağlantı alan adı farklı: a.example")).toMatchObject({
      code: "other",
    });
    expect(parseReason("constructor")).toEqual({ code: "other", text: "constructor" });
  });
});

describe("checkEmailFile", () => {
  const limit = 100;
  it.each([
    ["mail.eml", 10, null],
    ["MAIL.EML", 100, null],
    ["mail.eml.exe", 10, "wrong_type"],
    ["mail.msg", 10, "wrong_type"],
    ["eml", 10, "wrong_type"],
    ["mail.eml", 0, "empty_file"],
    ["mail.eml", 101, "too_large"],
  ] as const)("%s with %i bytes gives %s", (name, size, expected) => {
    expect(checkEmailFile({ name, size }, limit)).toBe(expected);
  });
});

describe("splitFileName", () => {
  it.each([
    ["invoice.pdf.exe", "invoice.pdf", ".exe"],
    ["README", "README", ""],
    [".env", ".env", ""],
    ["name.", "name.", ""],
  ])("splits %s", (name, base, extension) => {
    expect(splitFileName(name)).toEqual({ base, extension });
  });
});

describe("parseSender", () => {
  it.each([
    ["Ada <ada@example.com>", "Ada", "ada@example.com", null],
    ["ada@example.com", null, "ada@example.com", null],
    ['"ada@example.com" <ada@example.com>', null, "ada@example.com", null],
    ['"it@example.com" <x@other.example>', "it@example.com", "x@other.example", "it@example.com"],
    ['"Smith, \\"Jo\\"" <jo@example.com>', 'Smith, "Jo"', "jo@example.com", null],
    ["No address here", "No address here", null, null],
    ["Name <>", "Name", null, null],
    ["a@example.com, b@example.com", null, "a@example.com, b@example.com", null],
  ])("reads %s", (header, name, address, addressInName) => {
    expect(parseSender(header)).toEqual({ name, address, addressInName });
  });

  it("is not slowed down by a very long name", () => {
    const name = "a".repeat(200_000);
    const start = performance.now();
    expect(parseSender(`${name} <x@example.com>`)).toMatchObject({ address: "x@example.com" });
    expect(parseSender(name)).toMatchObject({ name, address: null });
    expect(performance.now() - start).toBeLessThan(500);
  });
});

describe("matchesSearch", () => {
  it("finds Turkish text however it is typed", () => {
    expect(matchesSearch("sifre", "Şifrenizi doğrulayın")).toBe(true);
    expect(matchesSearch("BILGI", "bilgi")).toBe(true);
    expect(matchesSearch("İADE", "iade talebi")).toBe(true);
    expect(matchesSearch("ırmak", "Irmak")).toBe(true);
  });

  it("is not slowed down by thousands of accents in a row", () => {
    // Two kinds that Unicode wants in a fixed order.
    const subject = `Fatura ${"\u0301\u0323".repeat(50_000)}`;
    const start = performance.now();
    expect(matchesSearch("fatura", subject)).toBe(true);
    expect(performance.now() - start).toBeLessThan(500);
  });

  it("looks in every field and ignores missing ones", () => {
    expect(matchesSearch(" ada ", null, "ada@example.com")).toBe(true);
    expect(matchesSearch("ada", null)).toBe(false);
    expect(matchesSearch("  ", null)).toBe(true);
  });
});

describe("parseBackendTimestamp", () => {
  it.each([
    ["2026-12-25T10:00:00.123456", "2026-12-25T10:00:00.123Z"],
    ["2026-12-25 10:00:00", "2026-12-25T10:00:00.000Z"],
    ["2026-12-25T13:00:00+03:00", "2026-12-25T10:00:00.000Z"],
    ["2026-12-25T10:00:00Z", "2026-12-25T10:00:00.000Z"],
    [1798192800, "2026-12-25T10:00:00.000Z"],
    [1798192800000, "2026-12-25T10:00:00.000Z"],
  ])("reads %s as UTC", (value, expected) => {
    expect(parseBackendTimestamp(value)).toBe(expected);
  });

  it.each([["yesterday"], ["25/12/2026"], ["2026-13-45T99:00:00"], [null], [Number.NaN]])(
    "does not guess %s",
    (value) => {
      expect(parseBackendTimestamp(value)).toBeNull();
    },
  );
});
