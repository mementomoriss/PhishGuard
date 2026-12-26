import { t } from "@/lib/texts";
import {
  analyze,
  eml,
  emlWithLongHeader,
  expect,
  follow,
  PAGES,
  pageTitle,
  test,
  type ListedEmail,
} from "./support";

for (const path of [...PAGES.map((page) => page.path), "/analysis/1284"]) {
  test(`${path} carries the security headers`, async ({ request }) => {
    const [first, second] = [await request.get(path), await request.get(path)];
    const policy = first.headers()["content-security-policy"] ?? "";
    const nonce = /'nonce-([^']+)'/.exec(policy)?.[1];
    expect(nonce).toBeTruthy();
    expect(second.headers()["content-security-policy"]).not.toContain(nonce ?? "");
    expect(policy).toContain("default-src 'self'");
    // The semicolon makes sure that nothing else is allowed.
    expect(policy).toContain("img-src 'self' data:;");
    expect(policy).toContain("connect-src 'self';");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).not.toContain("unsafe");

    expect(first.headers()).toMatchObject({
      "cache-control": expect.stringContaining("no-store"),
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
      "referrer-policy": "no-referrer",
      "cross-origin-opener-policy": "same-origin",
    });
    expect(first.headers()["x-powered-by"]).toBeUndefined();
  });
}

test("a page that does not exist has a policy as well", async ({ request }) => {
  for (const path of [
    "/nope",
    "/api/nope",
    "/api/quarantine/1/nope",
    "/favicon.ico",
    "/icon.svgx",
  ]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(404);
    expect(response.headers()["content-security-policy"], path).toContain("script-src");
  }
});

test("a page that Chrome prerenders has a policy as well", async ({ request }) => {
  const response = await request.get("/", {
    headers: { Purpose: "prefetch", "Sec-Purpose": "prefetch;prerender" },
  });
  expect(response.headers()["content-security-policy"]).toContain("script-src");
});

test("a phone turns nothing from an email into something to tap", async ({ request }) => {
  // An iPhone would make links of phone numbers and addresses.
  const html = await (await request.get("/analysis/1284")).text();
  const kinds = ["telephone", "date", "address", "email", "url"];
  const content = kinds.map((kind) => `${kind}=no`).join(", ");
  expect(html).toContain(`<meta name="format-detection" content="${content}"/>`);
});

test("inline scripts do not run", async ({ page }) => {
  await page.goto("/");
  const ran = await page.evaluate(async () => {
    const script = document.createElement("div");
    script.innerHTML = '<img src="data:," onerror="window.injected = true">';
    document.body.append(script);
    await new Promise((resolve) => setTimeout(resolve, 300));
    return "injected" in window;
  });
  expect(ran).toBe(false);
});

test("the server sends no inline styles, however much data there is", async ({
  request,
  backend,
}) => {
  // React cuts long answers into pieces. Where it cuts depends on the data, and a
  // cut inside an <svg> adds a style attribute that the policy blocks.
  for (let emails = 1; emails <= 18; emails += 1) {
    await backend.use("ok", { emails });
    for (const path of ["/", "/", "/", "/quarantine", "/threats", "/analysis/1284"]) {
      expect(await (await request.get(path)).text(), `${path}, ${emails} emails`).not.toContain(
        'style="',
      );
    }
  }
});

test.use({ allowedConsole: [/Content.Security.Policy|status of 40[35]/i] });

test.describe("the upload route", () => {
  const multipart = { file: eml() };

  test("accepts requests from its own pages only", async ({ request, baseURL, backend }) => {
    const crossSite = await request.post("/api/analyze", {
      multipart,
      headers: { "Sec-Fetch-Site": "cross-site", Origin: "https://evil.example" },
    });
    expect(crossSite.status()).toBe(403);

    const unknown = await request.post("/api/analyze", { multipart });
    expect(unknown.status()).toBe(403);
    expect(await backend.calls("analyze")).toBe(0);

    const own = await request.post("/api/analyze", {
      multipart,
      headers: { Origin: baseURL ?? "" },
    });
    expect(own.status()).toBe(200);
  });

  test("checks the file again on the server", async ({ request, baseURL, backend }) => {
    const headers = { Origin: baseURL ?? "" };
    const send = async (file: ReturnType<typeof eml>) =>
      (await request.post("/api/analyze", { multipart: { file }, headers })).status();
    expect(await send({ ...eml(), name: "run.exe" })).toBe(415);
    expect(await send({ ...eml(), buffer: Buffer.alloc(0) })).toBe(400);
    expect(await send({ ...eml(), buffer: Buffer.alloc(2 * 1024 * 1024) })).toBe(413);
    expect(await send(emlWithLongHeader())).toBe(413);
    expect((await request.get("/api/analyze")).status()).toBe(405);
    expect(await backend.calls("analyze")).toBe(0);
  });

  test("does not pass on what the backend says about a failure", async ({
    request,
    baseURL,
    backend,
  }) => {
    await backend.use("analyze-error");
    const response = await request.post("/api/analyze", {
      multipart,
      headers: { Origin: baseURL ?? "" },
    });
    expect(response.status()).toBe(502);
    expect(await response.json()).toEqual({
      ok: false,
      error: { code: "analysis_failed", status: 500 },
    });
  });
});

test.describe("the routes that change a record", () => {
  const routes = [
    { method: "POST", path: "/api/quarantine/1284/release", call: "release" },
    { method: "DELETE", path: "/api/quarantine/1284", call: "delete" },
  ] as const;

  for (const { method, path, call } of routes) {
    test(`${method} ${path} accepts requests from its own pages only`, async ({
      request,
      baseURL,
      backend,
    }) => {
      const send = async (headers: Record<string, string>, to: string = path) =>
        (await request.fetch(to, { method, headers })).status();
      expect(await send({ "Sec-Fetch-Site": "cross-site", Origin: "https://evil.example" })).toBe(
        403,
      );
      expect(await send({ "Sec-Fetch-Site": "same-site" })).toBe(403);
      expect(await send({ Origin: "https://evil.example" })).toBe(403);
      expect(await send({})).toBe(403);
      expect((await request.get(path)).status()).toBe(405);

      // Nothing but a number can become part of the backend's address.
      const own = { Origin: baseURL ?? "" };
      for (const id of ["0", "-1", "1e3", "..%2F..%2Fanalyze", "1284%2F..%2F1283", "99999999999"]) {
        expect(await send(own, path.replace("1284", id)), id).toBe(404);
      }

      // The time says which email was meant, because numbers are given out again.
      const { created_at } = await backend.send<ListedEmail>("GET", "/emails/1284");
      const shown = `${path}?analyzedAt=${created_at.slice(0, 23)}Z`;
      expect(await send(own)).toBe(404);
      expect(await send(own, `${path}?analyzedAt=2026-01-01T00:00:00.000Z`)).toBe(404);
      // With the right time, only the check of the number itself can refuse this one.
      expect(await send(own, shown.replace("1284", "01284"))).toBe(404);
      expect(await backend.calls(call)).toBe(0);

      expect(await send(own, shown)).toBe(200);
      expect(await send(own, shown)).toBe(call === "release" ? 409 : 404);
      expect(await backend.calls(call)).toBe(call === "release" ? 2 : 1);
    });
  }
});

test("neither an email nor a search is written to browser storage", async ({ page }) => {
  await analyze(page, "quarantine");
  await follow(page, t.threats.title);
  await expect(pageTitle(page, t.threats.title)).toBeVisible();
  await follow(page, t.quarantine.title);
  await page.getByRole("searchbox").fill("sifre");
  await expect(page.getByRole("main").getByRole("row")).toHaveCount(2);
  const stored = await page.evaluate(async () => ({
    local: localStorage.length,
    session: Object.keys(sessionStorage),
    databases: (await indexedDB.databases()).length,
    caches: (await caches.keys()).length,
  }));
  expect(stored).toEqual({ local: 0, session: [], databases: 0, caches: 0 });
  const names = (await page.context().cookies()).map(({ name }) => name).sort();
  expect(names).toEqual(["phishguard_tz"]);
});
