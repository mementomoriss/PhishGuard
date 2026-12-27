import { describe, expect, it } from "vitest";
import { defangDomain, defangUrl } from "@/lib/security/defang";
import { capText, revealAsText, revealHiddenCharacters } from "@/lib/security/hidden-characters";

describe("revealHiddenCharacters", () => {
  it("labels characters that change how a text reads", () => {
    expect(revealAsText("fatura_\u202Efdp.exe")).toBe("fatura_[U+202E]fdp.exe");
    expect(revealAsText("pay\u200Bpal")).toBe("pay[U+200B]pal");
    expect(revealAsText("a\u0000b\u{E0041}")).toBe("a[U+0000]b[U+E0041]");
  });

  it("reads a folded header as one line", () => {
    expect(revealAsText("first\r\n second")).toBe("first  second");
  });

  it("leaves emoji and scripts that need joiners alone", () => {
    for (const text of ["👩‍💻 ✔️", "می‌خواهم", "क्‍ष", "Şifrenizi doğrulayın"]) {
      expect(revealHiddenCharacters(text)).toEqual([{ type: "text", value: text }]);
    }
  });

  it("labels a joiner between Latin letters", () => {
    expect(revealAsText("pay\u200Dpal")).toBe("pay[U+200D]pal");
  });

  it("labels a variation selector behind a digit, except in a keycap", () => {
    expect(revealAsText("bank1\uFE0F.example")).toBe("bank1[U+FE0F].example");
    expect(revealAsText("1\uFE0F\u20E3 ©\uFE0F")).toBe("1\uFE0F\u20E3 ©\uFE0F");
  });

  it("labels a character that shows as nothing", () => {
    expect(revealAsText("\u2800\u3164")).toBe("[U+2800][U+3164]");
  });
});

describe("capText", () => {
  it("counts what it leaves out, by character", () => {
    expect(capText("😀".repeat(100), 20)).toEqual({ shown: "😀".repeat(20), omitted: 80 });
    expect(capText("short", 20)).toEqual({ shown: "short", omitted: 0 });
  });

  it("keeps the end of an address, which says who it belongs to", () => {
    const address = `${"paypal.com.".repeat(30)}evil.example`;
    const { shown, omitted } = capText(address, 200, "end");
    expect(shown).toHaveLength(200);
    expect(shown).toMatch(/\.evil\.example$/);
    expect(omitted).toBe(address.length - 200);
  });
});

describe("defangUrl", () => {
  it.each([
    ["https://bad.example/a?b=1#c", "hxxps://bad[.]example/a?b=1#c"],
    ["http://192.0.2.44:8080/x.html", "hxxp://192[.]0[.]2[.]44:8080/x.html"],
    ["https://bank.com@evil.example/", "hxxps://bank[.]com[@]evil[.]example/"],
    ["https://a.example/r?u=https://b.example/x", "hxxps://a[.]example/r?u=hxxps://b[.]example/x"],
    ["http://[2001:db8::1]/", "hxxp://[2001[:]db8[:][:]1]/"],
    ["http://[U+200B]bad.example/", "hxxp://[U+200B]bad[.]example/"],
    ["no-scheme.example/path", "no-scheme[.]example/path"],
  ])("rewrites %s", (url, expected) => {
    expect(defangUrl(url).full).toBe(expected);
  });

  it("shows a lookalike host the way DNS sees it", () => {
    const url = defangUrl("https://\u0435xample.com/hesap");
    expect(url).toMatchObject({ host: "xn--xample-2of[.]com", isHostConverted: true });
    expect(defangUrl("https://example.com")).toMatchObject({ isHostConverted: false });
  });

  it("does not spend seconds on a host that is too long to exist", () => {
    // Different letters are what makes the conversion slow.
    const letters = Array.from({ length: 100_000 }, (_, n) =>
      String.fromCodePoint(0x4e00 + (n % 20_000)),
    );
    const start = performance.now();
    const url = defangUrl(`http://${letters.join("")}.com/`);
    expect(performance.now() - start).toBeLessThan(500);
    expect(url.isHostConverted).toBe(false);
    expect(url.host).toMatch(/^[\u4e00-\u9fff]+\[\.\]com$/u);
  });

  it("never returns something a browser would open", () => {
    for (const url of ["HTTPS://BAD.example", "https://a.example/https://b.example"]) {
      expect(defangUrl(url).full).not.toMatch(/https?:\/\//i);
    }
  });

  it("does the same for a bare domain", () => {
    expect(defangDomain("a.b.example")).toBe("a[.]b[.]example");
    expect(defangDomain("\u0435xample.com")).toBe("xn--xample-2of[.]com");
  });
});
