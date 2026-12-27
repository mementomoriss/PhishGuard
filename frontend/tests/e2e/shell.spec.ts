import type { Locator, Page } from "@playwright/test";
import { format } from "@/lib/format";
import { t } from "@/lib/texts";
import {
  eml,
  expect,
  expectAccessible,
  fileInput,
  menuOf,
  PAGES,
  pageTitle,
  submit,
  test,
  verdict,
} from "./support";

const { themes } = t.preferences;

/** Display settings exist in the sidebar, the tablet popover and a phone's settings. */
const visible = (locator: Locator) => locator.filter({ visible: true });

test.describe("navigation", () => {
  test("marks the current page", async ({ page }) => {
    await page.goto("/");
    const nav = menuOf(page);
    for (const { title } of [...PAGES].reverse()) {
      await nav.getByRole("link", { name: title }).click();
      await expect(pageTitle(page, title)).toBeVisible();
      const current = nav.locator('[aria-current="page"]');
      await expect(current).toHaveCount(1);
      await expect(current).toHaveAccessibleName(title);
    }
  });

  test("offers display settings on a tablet", async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto("/");
    await page.getByRole("button", { name: t.preferences.title }).click();
    const settings = page.getByRole("group", { name: t.preferences.title });
    await expect(settings).toBeVisible();
    await expectAccessible(page);
    await settings.getByText(themes.dark).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.keyboard.press("Escape");
    await expect(settings).toBeHidden();
  });
});

test("the API status keeps up with what the page has just found out", async ({ page, backend }) => {
  await page.goto("/threats");
  const main = page.getByRole("main");
  await expect(visible(page.getByText(t.apiStatus.online))).toHaveCount(1);

  await backend.use("hang");
  await menuOf(page).getByRole("link", { name: t.nav.quarantine }).click();
  await expect(main.getByText(t.errors.timeout.title)).toBeVisible();
  await expect(visible(page.getByText(t.apiStatus.offline))).toHaveCount(1);

  await backend.use("ok");
  await main.getByRole("button", { name: t.common.tryAgain }).click();
  await expect(main.getByRole("table")).toBeVisible();
  await expect(visible(page.getByText(t.apiStatus.online))).toHaveCount(1);
});

test("a page that failed shows its data once the backend is back, without a click", async ({
  page,
  backend,
}) => {
  await backend.use("hang");
  await page.goto("/quarantine");
  const main = page.getByRole("main");
  await expect(main.getByText(t.errors.timeout.title)).toBeVisible();
  await expect(visible(page.getByText(t.apiStatus.offline))).toHaveCount(1);

  await backend.use("ok");
  // The app asks every ten seconds, and at once when its tab comes into view.
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(main.getByRole("table")).toBeVisible();
  await expect(visible(page.getByText(t.apiStatus.online))).toHaveCount(1);
});

test.describe("theme", () => {
  const scheme = (page: Page) =>
    page.locator("html").evaluate((element) => getComputedStyle(element).colorScheme);

  test("follows the system until one is chosen, then stays", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    await expect(page.getByRole("radio", { name: themes.system })).toBeChecked();
    expect(await scheme(page)).toBe("light dark");

    await visible(page.getByText(themes.light, { exact: true })).click();
    expect(await scheme(page)).toBe("light");
    await page.goto("/quarantine");
    await expect(page.getByRole("radio", { name: themes.light })).toBeChecked();
    expect(await scheme(page)).toBe("light");
  });

  test("is already right in the HTML the server sends", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "phishguard_theme", value: "dark", url: baseURL ?? "" }]);
    const response = await page.request.get("/");
    expect(await response.text()).toMatch(/<html[^>]*data-theme="dark"/);
  });

  for (const { when, act } of [
    {
      when: "when the user comes back",
      act: (page: Page) => page.evaluate(() => window.dispatchEvent(new Event("focus"))),
    },
    {
      when: "with the next answer of the server",
      act: (page: Page) => page.getByRole("button", { name: t.common.refresh }).click(),
    },
  ]) {
    test(`follows a change made in another tab ${when}`, async ({ page, context }) => {
      await page.goto("/");
      const other = await context.newPage();
      await other.goto("/");
      await visible(other.getByText(themes.dark, { exact: true })).click();
      await act(page);
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      await expect(page.getByRole("radio", { name: themes.dark })).toBeChecked();
    });
  }

  test("marks what is selected in forced colours too", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "Safari has no forced colours.");
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/");
    const background = (locator: Locator) =>
      locator.evaluate((element) => getComputedStyle(element).backgroundColor);
    const canvas = await background(page.locator("html"));
    const filter = page.getByRole("group", { name: t.dashboard.filter }).locator("label");
    expect(await background(filter.first())).not.toBe(canvas);
    expect(await background(menuOf(page).getByRole("link").first())).not.toBe(canvas);
  });

  test("ignores a cookie with an unknown value", async ({ page, context, baseURL }) => {
    await context.addCookies([
      { name: "phishguard_theme", value: "%22%3E%3Cscript%3E", url: baseURL ?? "" },
      { name: "phishguard_tz", value: "Mars/Base", url: baseURL ?? "" },
    ]);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "system");
    // An unknown time zone must not break the times in it either.
    await expect(page.getByRole("table", { name: t.dashboard.recent })).toBeVisible();
  });
});

test("the text is set in Open Sans, which the app serves itself", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("body")).toHaveCSS("font-family", /^"?openSans"?,/);
  const status = await page.evaluate(async () => {
    await document.fonts.ready;
    const name = ({ family }: FontFace) => family.replaceAll('"', "");
    return [...document.fonts].find((font) => name(font) === "openSans")?.status;
  });
  expect(status).toBe("loaded");
});

test("the app speaks Turkish, whatever the browser or an old cookie asks for", async ({
  page,
  context,
  baseURL,
}) => {
  // Earlier versions let the user choose English and kept that in a cookie.
  await context.addCookies([{ name: "phishguard_locale", value: "en", url: baseURL ?? "" }]);
  await page.goto("/");
  expect(await page.evaluate(() => navigator.language)).toBe("en-GB");
  await expect(page.locator("html")).toHaveAttribute("lang", "tr");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Genel bakış");
  await expect(page.getByRole("region", { name: "Toplamlar" })).toContainText("1.284");
  await expect(page.getByRole("banner").getByRole("radio")).toHaveCount(3);
});

test("times are shown in the viewer's time zone", async ({ page }) => {
  await page.goto("/quarantine");
  await expect
    .poll(
      async () =>
        (await page.context().cookies()).find(({ name }) => name === "phishguard_tz")?.value,
    )
    .toBe("Europe%2FIstanbul");

  const time = page.getByRole("main").locator("td time").first();
  const moment = new Date((await time.getAttribute("datetime")) ?? "");
  const clock = new Intl.DateTimeFormat("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Istanbul",
  }).format(moment);
  await expect(time).toContainText(clock);
  // From the second page on, the server already knows the zone.
  const html = await (await page.request.get("/quarantine")).text();
  expect(html).toContain(`${clock}</time>`);
});

test.describe("keyboard", () => {
  test.skip(({ browserName }) => browserName === "webkit", "Safari skips links on Tab by default.");

  test("the skip link leads past the navigation", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: t.nav.skip })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: t.common.refresh })).toBeFocused();
  });

  test("an email can be analyzed without a mouse", async ({ page }) => {
    await page.goto("/analysis");
    const press = async (key: string, times = 1) => {
      for (let i = 0; i < times; i += 1) await page.keyboard.press(key);
    };
    await page.locator("main").focus();
    await press("Tab");
    await expect(fileInput(page)).toBeFocused();
    // The input cannot be seen. The button that stands for it shows the focus.
    await expect(page.getByText(t.analysis.browse, { exact: true })).toHaveCSS(
      "outline-style",
      "solid",
    );

    const chooser = page.waitForEvent("filechooser");
    await press("Enter");
    await (await chooser).setFiles(eml("quarantine"));
    await expect(page.getByText("message.eml", { exact: true })).toBeVisible();

    await press("Tab");
    const remove = format(t.analysis.removeFile, { name: "message.eml" });
    await expect(page.getByRole("button", { name: remove })).toBeFocused();
    await press("Tab");
    await expect(page.getByRole("checkbox")).toBeFocused();
    await press("Space");
    await press("Tab");
    await expect(submit(page)).toBeFocused();
    await press("Enter");
    await expect(verdict(page, "QUARANTINE")).toBeFocused();
  });

  test("filters move with the arrow keys", async ({ page }) => {
    await page.goto("/");
    const recent = page.getByRole("region", { name: t.dashboard.recent });
    await recent.getByRole("radio", { name: t.dashboard.all }).focus();
    await page.keyboard.press("ArrowRight");
    const deliver = page.getByRole("radio", { name: t.decision.DELIVER });
    await expect(deliver).toBeFocused();
    await expect(recent.locator("label").filter({ has: deliver })).toHaveCSS(
      "outline-style",
      "solid",
    );
    await expect(page).toHaveURL("/?decision=DELIVER");
  });
});
