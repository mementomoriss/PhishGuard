import type { Locator, Page } from "@playwright/test";
import { RECORD_ACTIONS, type RecordAction } from "@/lib/api/client";
import { format } from "@/lib/format";
import { t } from "@/lib/texts";
import {
  analyze,
  eml,
  expect,
  expectAccessible,
  expectNoSidewaysScroll,
  fileInput,
  follow,
  menuOf,
  outcome,
  PAGES,
  pageTitle,
  PHONE,
  places,
  PRIZE,
  recordButton,
  recordButtons,
  submit,
  test,
  verdict,
} from "./support";

/* What only a phone has: tabs at the bottom, a bar at the top, posts and windows for a thumb. */

test.use(PHONE);

const tabs = (page: Page) => menuOf(page).getByRole("link");
const analysisTab = (page: Page) => tabs(page).nth(1);
const topBar = (page: Page) => page.getByRole("banner");
const settingsButton = (page: Page) => page.getByRole("button", { name: t.preferences.settings });
const settings = (page: Page) => page.getByRole("dialog", { name: t.preferences.settings });
const question = (page: Page) => page.getByRole("alertdialog");
const showMore = (page: Page, count: number) =>
  page.getByRole("button", { name: format(t.common.showMore, { count }) });
const recent = (page: Page) => page.getByRole("region", { name: t.dashboard.recent });
const scrolled = (page: Page) => page.evaluate(() => window.scrollY);

/** One of the totals. */
const total = (page: Page, name: string) =>
  page.getByRole("region").getByRole("link", { name, exact: true });

/** Presses a button of the newest email. The window that asks is open then. */
async function ask(page: Page, action: RecordAction) {
  await recordButton(page, action).tap();
  await expect(question(page)).toBeVisible();
}

const confirming = (page: Page, action: RecordAction) =>
  question(page).getByRole("button", { name: t.record[action].button });
const cancel = (page: Page) => question(page).getByRole("button", { name: t.record.cancel });

const listed = (page: Page) =>
  page.getByRole("list", { name: t.quarantine.title }).getByRole("listitem");

/** Lets the app find out at once whether the API is there. */
async function checkConnection(page: Page, { isThere }: { isThere: boolean }) {
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  const line = page.getByText(t.apiStatus.offline).filter({ visible: true });
  await expect(line).toHaveCount(isThere ? 0 : 1);
}

test.describe("the tabs", () => {
  test("lead to every page", async ({ page }) => {
    await page.goto("/");
    await expect(tabs(page)).toHaveCount(PAGES.length);
    for (const { path, title } of [...PAGES].reverse()) {
      const name = path === "/analysis" ? t.nav.analysisShort : title;
      await tabs(page).filter({ hasText: name }).tap();
      await expect(pageTitle(page, title)).toBeVisible();
      await expect(menuOf(page).locator('[aria-current="page"]')).toHaveText(name);
    }
  });

  test("lead back to the start of the open page and keep its filters", async ({ page }) => {
    await page.goto("/quarantine?sort=highest");
    await showMore(page, 25).scrollIntoViewIfNeeded();
    expect(await scrolled(page)).toBeGreaterThan(200);
    await follow(page, t.nav.quarantine);
    await expect.poll(() => scrolled(page)).toBe(0);
    await expect(page).toHaveURL(/\?sort=highest$/);
  });

  test("say how an analysis goes, and lead to its result", async ({ page, backend }) => {
    await backend.use("ok", { delay: 2000 });
    await page.goto("/analysis");
    await fileInput(page).setInputFiles(eml("tag"));
    await submit(page).tap();
    // The page itself says that it runs.
    await expect(analysisTab(page)).toHaveAccessibleName(t.nav.analysisShort);
    await follow(page, t.nav.dashboard);
    for (const state of ["running", "ready"] as const) {
      const name = `${t.nav.analysisShort}: ${t.nav.activity[state]}`;
      await expect(analysisTab(page)).toHaveAccessibleName(name);
    }
    await analysisTab(page).tap();
    await expect(verdict(page, "TAG")).toBeVisible();
    await expect(analysisTab(page)).toHaveAccessibleName(t.nav.analysisShort);
  });
});

test.describe("the bar at the top", () => {
  test("opens the settings, which close in every usual way", async ({ page }) => {
    await page.goto("/");
    const open = settingsButton(page);
    await open.tap();
    await expect(settings(page)).toBeVisible();
    await expect(settings(page).getByText(t.apiStatus.online)).toBeVisible();
    await expectAccessible(page);
    await page.keyboard.press("Escape");
    await expect(settings(page)).toBeHidden();
    await expect(open).toBeFocused();

    // Next to the window, which takes no notice of a finger in its first moment.
    await open.tap();
    await expect(async () => {
      await page.touchscreen.tap(200, 200);
      await expect(settings(page)).toBeHidden({ timeout: 200 });
    }).toPass();

    await open.tap();
    await settings(page).getByText(t.preferences.themes.dark).tap();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await settings(page).getByRole("button", { name: t.common.close }).tap();
    await expect(settings(page)).toBeHidden();

    // The phone's own Back opens another page underneath.
    await follow(page, t.nav.quarantine);
    await expect(pageTitle(page, t.quarantine.title)).toBeVisible();
    await open.tap();
    await expect(settings(page)).toBeVisible();
    await page.goBack();
    await expect(pageTitle(page, t.dashboard.title)).toBeVisible();
    await expect(settings(page)).toBeHidden();
  });

  // Safari before 26.2 cannot say what lies behind a page.
  for (const { browser, canLookBack } of [
    { browser: "", canLookBack: true },
    { browser: " in an older browser", canLookBack: false },
  ]) {
    test(`leads from a result back to its place in the list${browser}`, async ({ page }) => {
      if (!canLookBack) {
        await page.addInitScript(() => Reflect.deleteProperty(window, "navigation"));
      }
      await page.goto("/quarantine?sort=highest");
      expect(await page.evaluate(() => "navigation" in window)).toBe(canLookBack);
      const email = listed(page).nth(20).getByRole("link");
      // Goes there without opening it.
      await email.tap({ trial: true });
      const place = await scrolled(page);
      expect(place).toBeGreaterThan(200);
      await email.tap();
      await expect(pageTitle(page, t.result.title)).toBeVisible();
      // One email belongs to the analysis, wherever it was opened.
      await expect(analysisTab(page)).toHaveAttribute("aria-current", "true");
      await page.getByRole("link", { name: t.nav.back }).tap();
      await expect(page).toHaveURL(/\/quarantine\?sort=highest$/);
      await expect.poll(() => scrolled(page)).toBe(place);
    });

    test(`leads from a result without a list behind it to the page above${browser}`, async ({
      page,
    }) => {
      if (!canLookBack) {
        await page.addInitScript(() => Reflect.deleteProperty(window, "navigation"));
      }
      await page.goto("/analysis/1284");
      await page.getByRole("link", { name: t.nav.back }).tap();
      await expect(page).toHaveURL(/\/analysis$/);
      await expect(pageTitle(page, t.analysis.title)).toBeVisible();
    });
  }

  test("is the same on every page, whose name stands below it", async ({ page }) => {
    await page.goto("/");
    const inBar = topBar(page).getByRole("link").or(settingsButton(page));
    await expect(inBar).toHaveCount(2);
    const atFirst = { places: await places(inBar), text: await topBar(page).innerText() };
    async function expectSameBar(title: string) {
      await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveText(title);
      expect({ places: await places(inBar), text: await topBar(page).innerText() }).toEqual(
        atFirst,
      );
    }
    for (const { path, title } of PAGES) {
      await follow(page, path === "/analysis" ? t.nav.analysisShort : title);
      await expectSameBar(title);
    }
    await analyze(page);
    await expectSameBar(t.result.title);
    await topBar(page).getByRole("link", { name: "PhishGuard" }).tap();
    await expect(page).toHaveURL("/");
  });

  test("stays in view, and the name of the page does not", async ({ page }) => {
    await page.goto("/quarantine");
    const title = pageTitle(page, t.quarantine.title);
    const updated = page
      .getByText(new RegExp(`^${t.common.updated} \\d\\d:\\d\\d$`))
      .filter({ visible: true });
    for (const part of [title, updated]) await expect(part).toBeInViewport({ ratio: 1 });
    await showMore(page, 25).scrollIntoViewIfNeeded();
    expect(await scrolled(page)).toBeGreaterThan(200);
    await expect(topBar(page)).toBeInViewport({ ratio: 1 });
    for (const part of [title, updated]) await expect(part).not.toBeInViewport();

    // On its side a phone has little height.
    await page.setViewportSize({ width: 740, height: 360 });
    await showMore(page, 25).scrollIntoViewIfNeeded();
    await expect(topBar(page)).not.toBeInViewport();
    await expect(analysisTab(page)).toBeInViewport({ ratio: 1 });
  });
});

test.describe("the totals", () => {
  test("are those of a larger screen", async ({ page }) => {
    const { DELIVER, TAG, QUARANTINE, average, safeNote } = t.tiles;
    await page.goto("/");
    const totals = page.getByRole("region", { name: t.dashboard.figures });
    await expect(totals.getByRole("term")).toHaveText([
      t.dashboard.total,
      DELIVER,
      TAG,
      QUARANTINE,
    ]);
    await expect(totals.getByRole("definition")).toHaveText(["1.284", "1.011", "172", "101"]);
    await expect(totals).toContainText(safeNote);

    await follow(page, t.nav.threats);
    const threats = page.getByRole("region", { name: t.threats.figures });
    await expect(threats.getByRole("term")).toHaveText([t.threats.total, average, QUARANTINE, TAG]);
    await expect(threats.getByRole("definition")).toHaveText(["273", /^\d\d(,\d)?$/, "101", "172"]);
  });

  test("lead to the emails they count", async ({ page }) => {
    /** The list starts right below the bar at the top, with the filter that was asked for. */
    async function expectListOf(decision: "DELIVER" | "TAG" | null) {
      await expect(page).toHaveURL(decision ? `/?decision=${decision}` : "/");
      const name = decision ? t.decision[decision] : t.dashboard.all;
      await expect(page.getByRole("radio", { name })).toBeChecked();
      const text = `${t.table.decision}: ${decision ? name : t.decision.QUARANTINE}`;
      await expect(recent(page).getByRole("listitem").first()).toContainText(text);
      await expect.poll(async () => (await places(recent(page)))[0]!.top).toBeLessThan(100);
      await expect(recent(page).getByRole("heading")).toBeInViewport({ ratio: 1 });
    }

    await page.goto("/");
    for (const decision of ["DELIVER", "TAG", null] as const) {
      await total(page, decision ? t.tiles[decision] : t.dashboard.total).tap();
      await expectListOf(decision);
      await expect(recent(page)).toBeFocused();
    }
    await total(page, t.tiles.QUARANTINE).tap();
    await expect(page).toHaveURL("/quarantine");

    // From another page as well. Whoever comes back later finds the list where it was.
    await follow(page, t.nav.threats);
    await total(page, t.tiles.TAG).tap();
    await expectListOf("TAG");
    const email = recent(page).getByRole("listitem").nth(5).getByRole("link");
    await email.tap({ trial: true });
    const place = await scrolled(page);
    await email.tap();
    await expect(pageTitle(page, t.result.title)).toBeVisible();
    await page.getByRole("link", { name: t.nav.back }).tap();
    await expect(page).toHaveURL("/?decision=TAG");
    await expect.poll(() => scrolled(page)).toBe(place);
  });

  test("and the emails are named when they cannot be read", async ({ page, backend }) => {
    await backend.use("no-recent");
    await page.goto("/");
    await expect(page.getByRole("heading", { name: t.dashboard.recent })).toBeVisible();
    await expect(recent(page)).toContainText(t.errors.server_error.title);
  });
});

test.describe("a list", () => {
  test("says about an email what the table would", async ({ page }) => {
    await page.goto("/quarantine");
    await expect(page.getByRole("main").getByRole("table")).toHaveCount(0);
    const first = listed(page).first();
    await expect(first).toContainText(`${t.score.label}: 100`);
    await expect(first).toContainText(PRIZE);
    await expect(first).toContainText("destek@guvenlik78213.example");
    await expect(first).toContainText(new RegExp(`${t.table.analyzed}: .*\\d\\d:\\d\\d`));

    await follow(page, t.nav.dashboard);
    await expect(recent(page).getByRole("listitem").first()).toContainText(
      `${t.table.decision}: ${t.decision.QUARANTINE}`,
    );

    // The two heaviest signals with what shows them, and how many others there are.
    const threat = page.getByRole("list", { name: t.threats.top }).locator("> li").first();
    await follow(page, t.nav.threats);
    await expect(threat).toContainText(`${t.threats.sentTo} user@northwind.example`);
    await expect(threat).toContainText(t.reasons.gateway_spam_very_high);
    await expect(threat).toContainText(format(t.threats.gatewayScore, { score: "11,4" }));
    await expect(threat).toContainText(t.reasons.link_risk_medium);
    await expect(threat).toContainText("hxxp://192[.]0[.]2[.]44/giris/dogrula");

    await analyze(page, "quarantine");
    await follow(page, t.nav.threats);
    await expect(threat).toContainText(t.threats.phrases);
    await expect(threat).toContainText(format(t.threats.moreIndicators, { count: 1 }));
    await expect(threat).toContainText(format(t.threats.moreSignals, { count: 3 }));
    await threat.getByRole("link").tap();
    await expect(verdict(page, "QUARANTINE")).toBeVisible();
    const score = page.getByText(`${t.score.label}: 100`, { exact: true });
    await expect(score.filter({ visible: true })).toHaveCount(1);
  });

  test("never cuts the address an email came from", async ({ page }) => {
    await page.goto("/quarantine");
    // All of it is there, up to the end that says who it belongs to.
    const sender = listed(page).locator("p", {
      hasText: "4481920@mail.accounts.billing-support.verification.example",
    });
    await expect(sender).toHaveCount(1);
    const hidden = await sender.evaluate((line) => ({
      below: line.scrollHeight - line.clientHeight,
      aside: line.scrollWidth - line.clientWidth,
    }));
    expect(Math.max(hidden.below, hidden.aside)).toBeLessThanOrEqual(1);
  });

  test("opens an email wherever its card is pressed", async ({ page }) => {
    await page.goto("/quarantine");
    const card = listed(page).first();
    // In the corner furthest from its subject, below the buttons.
    const position = await card.evaluate((element) => ({
      x: element.clientWidth - 8,
      y: element.clientHeight - 8,
    }));
    await card.tap({ position });
    await expect(page).toHaveURL("/analysis/1284");
  });

  test("grows on request and goes on at the first new email", async ({ page }) => {
    await page.goto("/quarantine");
    await expect(page.getByText(t.quarantine.pageScope)).toBeInViewport();
    // Next to each other, "more" and "older" would seem to lead to the same emails.
    const pages = page.getByRole("navigation", { name: t.quarantine.pages });
    for (const count of [50, 75, 100]) {
      await expect(pages).toBeHidden();
      await showMore(page, 25).tap();
      await expect(listed(page)).toHaveCount(count);
    }
    // The last step has taken the button away.
    await expect(listed(page).nth(75).getByRole("link")).toBeFocused();
    await pages.getByRole("link", { name: t.quarantine.older }).tap();
    await expect(pages).toContainText(format(t.quarantine.pageOf, { page: 2, pages: 2 }));
    await expect(listed(page)).toHaveCount(1);
  });

  test("is searched without zooming in, and Enter puts the keyboard away", async ({ page }) => {
    await page.goto("/quarantine");
    const search = page.getByRole("searchbox");
    // An iPhone zooms into a field with smaller text.
    await expect(search).toHaveCSS("font-size", "16px");
    await search.tap();
    await page.keyboard.type("destek");
    await page.keyboard.press("Enter");
    await expect(search).not.toBeFocused();
    await expect(search).toHaveValue("destek");
    await expect(listed(page).first()).toContainText(PRIZE);
  });
});

test("a choice opens at the lower edge and fits on the screen", async ({ page }) => {
  // The narrowest phone, and the room that this browser keeps free for a scrollbar.
  await page.setViewportSize({ width: 320 + 15, height: 568 });
  await page.goto("/quarantine");
  const { sort, sorts } = t.quarantine;
  const field = (chosen: string) => page.getByRole("button", { name: `${sort}: ${chosen}` });
  const choice = page.getByRole("dialog", { name: sort });
  // The browser's own list can be wider than the phone.
  await expect(page.getByRole("combobox")).toHaveCount(0);
  // Even here there is room for what is chosen.
  for (const text of [t.quarantine.periods.all, sorts.newest]) {
    const isCut = await page
      .getByText(text, { exact: true })
      .filter({ visible: true })
      .evaluate((element) => element.scrollWidth > element.clientWidth);
    expect(isCut, text).toBe(false);
  }

  await field(sorts.newest).tap();
  await expect(choice.getByRole("button", { name: sorts.newest })).toBeFocused();
  await expectAccessible(page);
  const options = await places(choice.getByRole("listitem"));
  expect(options).toHaveLength(Object.keys(sorts).length);
  for (const { left, width, height } of options) {
    expect(left).toBeGreaterThanOrEqual(0);
    expect(left + width).toBeLessThanOrEqual(320);
    expect(height).toBeGreaterThanOrEqual(44);
  }
  await expect(choice.getByRole("listitem").last()).toBeInViewport({ ratio: 1 });

  await choice.getByRole("button", { name: sorts.highest }).tap();
  await expect(choice).toBeHidden();
  await expect(page).toHaveURL("/quarantine?sort=highest");
  await expect(field(sorts.highest)).toBeFocused();

  // Leaving it changes nothing.
  await field(sorts.highest).tap();
  await choice.getByRole("button", { name: t.common.close }).tap();
  await expect(choice).toBeHidden();
  await expect(page).toHaveURL("/quarantine?sort=highest");
});

test.describe("the buttons of an email", () => {
  for (const action of RECORD_ACTIONS) {
    const text = t.record[action];

    test(`ask before a ${action}, and say what happened`, async ({ page, backend }) => {
      await page.goto("/quarantine");
      await ask(page, action);
      await expect(question(page)).toHaveAccessibleName(text.title);
      await expect(cancel(page)).toBeFocused();
      await expectAccessible(page);
      await cancel(page).tap();
      await expect(question(page)).toBeHidden();
      await expect(recordButton(page, action)).toBeFocused();
      expect(await backend.calls(action)).toBe(0);

      await ask(page, action);
      await confirming(page, action).tap();
      await expect(outcome(page)).toContainText(format(text.done, { subject: PRIZE }));
      await expect(recordButton(page, action)).toHaveCount(0);
      await expectAccessible(page);
      expect(await backend.calls(action)).toBe(1);
    });

    test(`ask the whole question about a ${action} on a phone on its side`, async ({ page }) => {
      await page.setViewportSize({ width: 740, height: 300 });
      await page.goto("/quarantine");
      await ask(page, action);
      const parts = [text.title, PRIZE, text.body, text.button, t.record.cancel];
      for (const part of parts) {
        const shown = question(page).getByText(part, { exact: true }).first();
        await expect(shown, part).toBeInViewport({ ratio: 1 });
      }
      await expectAboveButtons(page, text.body);
      await expect(cancel(page)).toBeFocused();
    });
  }

  /** The buttons stay in view, so a text could be behind them. */
  async function expectAboveButtons(page: Page, text: string) {
    const [part] = await places(question(page).getByText(text));
    const [button] = await places(question(page).getByRole("button"));
    expect(part!.top + part!.height).toBeLessThanOrEqual(button!.top);
  }

  test.describe("when the API refuses", () => {
    test.use({ allowedConsole: [/status of 502/] });

    for (const height of [844, 300]) {
      test(`show the reason above them in ${height} px`, async ({ page, backend }) => {
        await backend.use("change-error");
        await page.setViewportSize({ width: height === 300 ? 740 : 390, height });
        await page.goto("/quarantine");
        await ask(page, "delete");
        await confirming(page, "delete").tap();
        const reason = t.errors.server_error.body;
        await expect(question(page).getByText(reason)).toBeInViewport({ ratio: 1 });
        await expectAboveButtons(page, reason);
      });
    }
  });
});

test.describe("a double tap", () => {
  test.use({ allowedConsole: [/status of 502/] });

  /** As fast as two taps can follow each other. Returns where they were. */
  async function tapTwice(page: Page, target: Locator, fromLeft?: number) {
    // Also waits until it takes notice of a finger.
    await target.tap({ trial: true });
    const [box] = await places(target);
    const x = box!.left + (fromLeft ?? box!.width / 2);
    const y = box!.top + box!.height / 2;
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
    return { x, y };
  }

  /** Whatever the second tap has started would show by then. */
  const settle = (page: Page) => page.waitForTimeout(600);

  test("asks before a deletion and deletes nothing", async ({ page, backend }) => {
    await page.goto("/quarantine");
    await ask(page, "delete");
    const [confirm] = await places(confirming(page, "delete"));
    await cancel(page).tap();
    await expect(question(page)).toBeHidden();

    // An email further down, whose button stands where the one that confirms will be.
    const button = listed(page)
      .nth(5)
      .getByRole("button", { name: new RegExp(`^${t.record.delete.button}: `) });
    const [place] = await places(button);
    await page.evaluate((way) => window.scrollBy(0, way), place!.top - confirm!.top);
    await button.tap({ trial: true });
    const [box] = await places(button);
    const x = box!.left + box!.width / 2;
    const y = box!.top + box!.height / 2;
    await page.touchscreen.tap(x, y);
    // By now the window has risen under the finger.
    await page.waitForTimeout(250);
    await page.touchscreen.tap(x, y);
    await settle(page);
    await expect(question(page)).toBeVisible();
    expect(await backend.calls("delete")).toBe(0);
  });

  test("sends a change once, however fast it fails", async ({ page, backend }) => {
    await backend.use("change-error");
    await page.goto("/quarantine");
    await ask(page, "delete");
    await tapTwice(page, confirming(page, "delete"));
    await settle(page);
    await expect(question(page).getByText(t.errors.server_error.title)).toBeVisible();
    expect(await backend.calls("delete")).toBe(1);
  });

  test("closes a window and presses nothing below it", async ({ page }) => {
    await page.goto("/quarantine");
    await ask(page, "delete");
    // In front of the first tab.
    await tapTwice(page, cancel(page), 40);
    await expect(question(page)).toBeHidden();
    await settle(page);
    await expect(page).toHaveURL("/quarantine");
  });

  test("starts an analysis once, and cancels it once", async ({ page, backend }) => {
    await backend.use("analyze-hang");
    await page.goto("/analysis");
    let fileDialogs = 0;
    page.on("filechooser", () => (fileDialogs += 1));
    await fileInput(page).setInputFiles(eml());
    await tapTwice(page, submit(page));
    await settle(page);
    await expect(page.getByRole("timer")).toBeVisible();

    await tapTwice(page, page.getByRole("button", { name: t.analysis.running.cancel }));
    await settle(page);
    await expect(page.getByText(t.errors.cancelled.title)).toBeVisible();
    await expect(page.getByRole("checkbox")).not.toBeChecked();
    expect(await backend.calls("analyze")).toBe(1);
    expect(fileDialogs).toBe(0);
  });

  test("shows more emails and opens none of them", async ({ page }) => {
    await page.goto("/quarantine");
    await tapTwice(page, showMore(page, 25));
    await settle(page);
    await expect(page).toHaveURL("/quarantine");
    await expect(listed(page)).toHaveCount(50);
  });

  test("goes from a total to its emails and opens none of them", async ({ page }) => {
    await page.goto("/");
    await tapTwice(page, total(page, t.tiles.DELIVER));
    await settle(page);
    await expect(page).toHaveURL("/?decision=DELIVER");
  });
});

test.describe("what stays in view", () => {
  test("moves nothing when it comes or goes", async ({ page, backend }) => {
    // Few enough for one page of the quarantine, before and after.
    const emails = 600;
    await backend.use("ok", { emails });
    await page.goto("/quarantine");
    const main = page.getByRole("main");
    const around = main
      .locator("header, input, button[aria-haspopup]:not(li button), ul[aria-label]")
      .or(topBar(page))
      .or(tabs(page));
    const tops = async () => (await places(around)).map(({ top }) => top);
    const atRest = await tops();

    await ask(page, "release");
    await confirming(page, "release").tap();
    await expect(outcome(page)).toBeVisible();
    await expect(recordButton(page, "release")).toHaveCount(0);
    expect(await tops()).toEqual(atRest);
    const [message] = await places(outcome(page));
    const [firstTab] = await places(tabs(page));
    expect(message!.top + message!.height).toBeLessThan(firstTab!.top);
    await outcome(page).getByRole("button", { name: t.record.dismiss }).tap();
    await expect(outcome(page)).toHaveCount(0);
    expect(await tops()).toEqual(atRest);

    await backend.use("no-health");
    await checkConnection(page, { isThere: false });
    expect(await tops()).toEqual(atRest);
    await backend.use("ok", { emails });
    await checkConnection(page, { isThere: true });
    expect(await tops()).toEqual(atRest);
  });

  test("moves nothing while another page of the quarantine loads", async ({ page, backend }) => {
    await page.goto("/quarantine");
    while (await showMore(page, 25).isVisible()) await showMore(page, 25).tap();
    const pages = page.getByRole("navigation", { name: t.quarantine.pages });
    const note = page.getByText(t.quarantine.recordsOnly).filter({ visible: true });
    const distance = async () => (await places(note))[0]!.top - (await places(pages))[0]!.top;
    const atRest = await distance();
    await backend.use("hang");
    await pages.getByRole("link", { name: t.quarantine.older }).tap();
    await expect(pages.getByRole("status")).toHaveText(t.common.loading);
    expect(await distance()).toBe(atRest);
  });

  test("covers nothing at the end of a page", async ({ page, backend }) => {
    /** How far the last thing on the page is above what stands at the bottom. */
    const clearance = () =>
      page.evaluate(() => {
        window.scrollTo(0, document.documentElement.scrollHeight);
        const bar = document.querySelector("body nav:not(main nav, header nav)")!.parentElement!;
        const ends = [...document.querySelectorAll("main *")]
          .filter((element) => element.matches("a, button, summary, :not(:has(*))"))
          .filter((element) => element.checkVisibility() && !element.closest(".sr-only"))
          .map((element) => element.getBoundingClientRect().bottom);
        return bar.getBoundingClientRect().top - Math.max(...ends);
      });

    for (const path of [...PAGES.map((entry) => entry.path), "/analysis/1284"]) {
      await backend.use("ok");
      await page.goto(path);
      expect(await clearance(), path).toBeGreaterThanOrEqual(8);
      await backend.use("no-health");
      await checkConnection(page, { isThere: false });
      expect(await clearance(), `${path} without the API`).toBeGreaterThanOrEqual(8);
    }
  });

  test("hides no control that has the focus", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "Safari skips links on Tab by default.");
    await page.setViewportSize({ width: 390, height: 700 });
    await page.goto("/quarantine");

    /** Goes through ten emails. Each has a link and two buttons. */
    async function walk(key: "Tab" | "Shift+Tab") {
      for (let step = 0; step < 30; step += 1) {
        await page.keyboard.press(key);
        const isCovered = await page.evaluate(() => {
          const control = document.activeElement;
          if (!control) return true;
          const { left, top, width, height } = control.getBoundingClientRect();
          const front = document.elementFromPoint(left + width / 2, top + height / 2);
          return !front || !(control.contains(front) || front.contains(control));
        });
        expect(isCovered, `${key}, step ${step}`).toBe(false);
      }
    }

    // First only both bars are there, then also the message about a release.
    await showMore(page, 25).focus();
    await walk("Shift+Tab");
    await walk("Tab");
    await ask(page, "release");
    await confirming(page, "release").tap();
    await expect(outcome(page)).toBeVisible();
    await showMore(page, 25).focus();
    await walk("Shift+Tab");
    await walk("Tab");
  });
});

test("everything that can be pressed is large enough for a finger", async ({ page }) => {
  /**
   * What takes a finger on less than 44 pixels in one direction. A button looks smaller than
   * that, so what counts is not its size but where it can be pressed.
   */
  const tooSmall = () =>
    page.evaluate(() => {
      // Nothing behind an open window can be pressed.
      const place = document.querySelector("dialog[open]") ?? document.body;
      const controls = place.querySelectorAll(
        "a, button, select, summary, input[type=search], label",
      );
      const found: string[] = [];
      for (const control of controls) {
        // The name of a field is not what is pressed.
        if (control.matches("label") && !control.matches(":has(input), [for$='-file']")) continue;
        // The link past the menu is only there for a keyboard.
        if (!control.checkVisibility() || control.matches("[href='#main']")) continue;
        control.scrollIntoView({ block: "center", behavior: "instant" });
        const { left, top, width, height } = control.getBoundingClientRect();
        /** How many pixels in this direction still belong to it. */
        const reach = (across: number, down: number) => {
          let pixels = 0;
          const isHit = () => {
            const x = left + width / 2 + across * pixels;
            const y = top + height / 2 + down * pixels;
            return control.contains(document.elementFromPoint(x, y));
          };
          while (pixels < 44 && isHit()) pixels += 1;
          return pixels;
        };
        const size = [reach(-1, 0) + reach(1, 0) - 1, reach(0, -1) + reach(0, 1) - 1];
        // The search is as wide as the screen and as high as elsewhere on a phone. One pixel
        // less is a matter of rounding.
        const least = control.matches("input[type=search]") ? 40 : 43;
        if (Math.min(...size) < least) found.push(`${size}: ${control.outerHTML.slice(0, 120)}`);
      }
      window.scrollTo(0, 0);
      return found;
    });

  for (const { path } of PAGES) {
    await page.goto(path);
    expect(await tooSmall(), path).toEqual([]);
  }
  await page.goto("/quarantine");
  await ask(page, "delete");
  // A window takes no notice of a finger in its first moment.
  await cancel(page).tap({ trial: true });
  expect(await tooSmall(), "the question").toEqual([]);

  await page.goto("/analysis");
  await fileInput(page).setInputFiles(eml());
  await expect(submit(page)).toBeVisible();
  expect(await tooSmall(), "a chosen file").toEqual([]);

  await analyze(page, "quarantine");
  await expect(recordButtons(page)).toHaveCount(2);
  expect(await tooSmall(), "a result").toEqual([]);

  await settingsButton(page).tap();
  await settings(page).getByRole("button", { name: t.common.close }).tap({ trial: true });
  expect(await tooSmall(), "the settings").toEqual([]);
});

test("a page enlarged to twice its size still shows everything", async ({ page }) => {
  // Half of 390, and the room that this browser keeps free for a scrollbar.
  await page.setViewportSize({ width: 195 + 15, height: 422 });

  /** Texts that do not fit into their control, and controls that lie on each other. */
  const crowded = () =>
    page.evaluate(() => {
      // What takes a finger next to a button does not belong to its look.
      const look = new CSSStyleSheet();
      look.replaceSync("*::after { content: none !important }");
      document.adoptedStyleSheets = [look];
      const controls = [
        ...document.querySelectorAll<HTMLElement>("main :is(a, button, summary, h1, h2)"),
      ].filter(
        (control) => control.checkVisibility() && !control.closest(".sr-only, .max-md\\:sr-only"),
      );
      // A long subject ends with the second line of its paragraph.
      const boxes = controls.map((control) =>
        (control.closest("p") ?? control).getBoundingClientRect(),
      );
      const name = (index: number) => controls[index]!.outerHTML.slice(0, 90);
      const problems: string[] = [];
      controls.forEach((control, index) => {
        if (control.scrollWidth > control.clientWidth + 1 && control.clientWidth > 0) {
          problems.push(`cut: ${name(index)}`);
        }
        const box = boxes[index]!;
        for (let other = index + 1; other < controls.length; other += 1) {
          if (control.contains(controls[other]!)) continue;
          const { left, right, top, bottom } = boxes[other]!;
          const across = Math.min(box.right, right) - Math.max(box.left, left);
          const down = Math.min(box.bottom, bottom) - Math.max(box.top, top);
          if (across > 1 && down > 1) problems.push(`on each other: ${name(index)} ${name(other)}`);
        }
      });
      document.adoptedStyleSheets = [];
      return problems;
    });

  for (const { path } of PAGES) {
    await page.goto(path);
    await expectNoSidewaysScroll(page);
    expect(await crowded(), path).toEqual([]);
  }
  // With everything opened that explains something.
  await page.goto("/analysis");
  for (const topic of await page.getByRole("main").locator("summary").all()) {
    if (await topic.isVisible()) await topic.tap();
  }
  await expectNoSidewaysScroll(page);
  await fileInput(page).setInputFiles(eml("quarantine"));
  await expect(submit(page)).toBeVisible();
  await expectNoSidewaysScroll(page);
  expect(await crowded(), "a chosen file").toEqual([]);

  await analyze(page, "quarantine");
  await expectNoSidewaysScroll(page);
  expect(await crowded(), "a result").toEqual([]);
});
