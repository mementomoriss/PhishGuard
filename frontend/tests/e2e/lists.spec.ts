import type { Page } from "@playwright/test";
import { RECORD_ACTIONS } from "@/lib/api/client";
import type { ApiErrorCode } from "@/lib/domain/errors";
import { format, formatNumber } from "@/lib/format";
import { t } from "@/lib/texts";
import {
  analyze,
  expect,
  expectAccessible,
  expectNoHiddenCharacters,
  follow,
  listCount,
  messageFor,
  outcome,
  PRIZE,
  recordButton,
  test,
  type ListedEmail,
  type Scenario,
} from "./support";

/** Scenarios in which no list can be read, and what the page calls them. */
const FAILURES = [
  { scenario: "old-backend", code: "not_found" },
  { scenario: "server-error", code: "server_error" },
  { scenario: "malformed", code: "invalid_response" },
  { scenario: "hang", code: "timeout" },
] satisfies { scenario: Scenario; code: ApiErrorCode }[];

const showMore = (count: number) => format(t.common.showMore, { count });
const emailCount = (count: number) => format(t.quarantine.count, { count });
const matchCount = (count: number, total: number) =>
  format(t.quarantine.countFiltered, { count, total });

for (const path of ["/", "/quarantine", "/threats"]) {
  for (const { scenario, code } of FAILURES) {
    test(`${path} explains ${scenario} once and recovers`, async ({ page, backend }) => {
      await backend.use(scenario);
      await page.goto(path);
      const main = page.getByRole("main");
      const { title } = t.errors[code];
      await expect(main.getByText(title)).toHaveCount(1);
      await expect(main).not.toContainText("secret");
      await expect(main.getByRole("table")).toHaveCount(0);
      await expect(main.getByRole("definition")).toHaveCount(0);
      await expect(main.getByRole("button")).toHaveText([t.common.tryAgain]);
      await expectAccessible(page);

      await backend.use("ok");
      await main.getByRole("button", { name: t.common.tryAgain }).click();
      await expect(main.getByRole("table").first()).toBeVisible();
      await expect(main.getByText(title)).toHaveCount(0);
      await expect(main).toBeFocused();
    });
  }
}

test("a refresh says when it is done, and not that a failed one was", async ({ page, backend }) => {
  await page.goto("/threats");
  const main = page.getByRole("main");
  const refresh = main.getByRole("button", { name: t.common.refresh });
  await expect(main.getByRole("status")).toBeEmpty();
  await refresh.click();
  await expect(main.getByRole("status")).toHaveText(
    new RegExp(`^${t.common.updated} \\d\\d:\\d\\d$`),
  );

  await backend.use("server-error");
  await refresh.click();
  await expect(main.getByText(t.errors.server_error.title)).toBeVisible();
  await expect(main.getByText(t.common.updated)).toHaveCount(0);
});

test.describe("dashboard", () => {
  test("shows the API's totals, split and recent emails", async ({ page, backend }) => {
    await page.goto("/");
    const totals = page.getByRole("region", { name: t.dashboard.figures });
    await expect(totals).toContainText(`${t.dashboard.total}1.284`);
    await expect(totals).toContainText(`${t.dashboard.safe}1.011`);
    await expect(totals).toContainText(`${t.dashboard.suspicious}172`);
    await expect(totals).toContainText(`${t.dashboard.quarantined}101`);

    const split = page.getByRole("region", { name: t.dashboard.distribution });
    await expect(split.getByRole("listitem")).toHaveText([
      `${t.decision.DELIVER}1.011%79`,
      `${t.decision.TAG}172%13`,
      `${t.decision.QUARANTINE}101%8`,
    ]);
    const { average_risk_score } = await backend.send<{ average_risk_score: number }>(
      "GET",
      "/dashboard/stats",
    );
    await expect(page.getByRole("region", { name: t.dashboard.scores })).toContainText(
      format(t.dashboard.average, {
        score: formatNumber(average_risk_score, { maximumFractionDigits: 1 }),
      }),
    );

    const recent = page.getByRole("region", { name: t.dashboard.recent });
    await expect(recent).toContainText(format(t.dashboard.recentScope, { count: 50 }));
    await expect(recent.getByRole("row")).toHaveCount(13);
    await recent.getByRole("button", { name: showMore(12) }).click();
    await expect(recent.getByRole("row")).toHaveCount(25);

    // The last step takes the button away, so the focus goes to the first new email.
    await recent.getByRole("button", { name: showMore(12) }).click();
    await recent.getByRole("button", { name: showMore(12) }).click();
    await recent.getByRole("button", { name: showMore(2) }).click();
    await expect(recent.getByRole("row")).toHaveCount(51);
    await expect(recent.getByRole("row").nth(49).getByRole("link")).toBeFocused();
  });

  test("filters by decision and keeps the choice in the address", async ({ page, backend }) => {
    const { emails } = await backend.send<{ emails: ListedEmail[] }>(
      "GET",
      "/dashboard/recent?limit=50",
    );
    const quarantined = emails.filter(({ decision }) => decision === "QUARANTINE").length;
    await page.goto("/");
    const recent = page.getByRole("region", { name: t.dashboard.recent });
    await recent.locator("label").filter({ hasText: t.decision.QUARANTINE }).click();
    await expect(page).toHaveURL("/?decision=QUARANTINE");
    await expect(recent.getByRole("row")).toHaveCount(quarantined + 1);
    await page.reload();
    await expect(recent.getByRole("radio", { name: t.decision.QUARANTINE })).toBeChecked();
    await expect(recent.getByRole("row")).toHaveCount(quarantined + 1);
  });

  test("is still as far open after a look at one email", async ({ page }) => {
    await page.goto("/");
    const rows = page.getByRole("region", { name: t.dashboard.recent }).getByRole("row");
    await page.getByRole("button", { name: showMore(12) }).click();
    await rows.nth(20).getByRole("link").click();
    await expect(page.getByRole("heading", { name: t.result.reasons })).toBeVisible();
    await page.goBack();
    await expect(rows).toHaveCount(25);
    await page.reload();
    await expect(rows).toHaveCount(13);
  });

  test("keeps the focus in the list when all emails are shown again", async ({ page, backend }) => {
    await backend.use("ok", { emails: 1 });
    await page.goto("/?decision=DELIVER");
    const recent = page.getByRole("region", { name: t.dashboard.recent });
    await expect(recent).toContainText(t.dashboard.noMatch);
    await recent.getByRole("button", { name: t.dashboard.showAll }).click();
    await expect(recent.getByRole("row")).toHaveCount(2);
    await expect(recent).toBeFocused();
  });

  test("ignores an unknown filter in the address", async ({ page }) => {
    await page.goto("/?decision=%3Cscript%3E");
    await expect(page.getByRole("radio", { name: t.dashboard.all })).toBeChecked();
  });

  test("counts a new analysis without a reload", async ({ page }) => {
    await analyze(page, "quarantine");
    await follow(page, t.dashboard.title);
    const totals = page.getByRole("region", { name: t.dashboard.figures });
    await expect(totals).toContainText(`${t.dashboard.total}1.285`);
    await expect(totals).toContainText(`${t.dashboard.quarantined}102`);
    await expect(page.getByRole("row").nth(1)).toContainText(PRIZE);
  });

  test("shows an empty backend as empty", async ({ page, backend }) => {
    await backend.use("ok", { emails: 0 });
    await page.goto("/");
    await expect(page.getByRole("region", { name: t.dashboard.figures })).toContainText(
      `${t.dashboard.total}0`,
    );
    await expect(page.getByRole("heading", { name: t.dashboard.empty.title })).toBeVisible();
    await expectAccessible(page);
  });

  test("shows the totals when only the list fails", async ({ page, backend }) => {
    await backend.use("no-recent");
    await page.goto("/");
    const main = page.getByRole("main");
    await expect(main.getByRole("region", { name: t.dashboard.figures })).toContainText("1.284");
    await expect(main.getByRole("region", { name: t.dashboard.distribution })).toBeVisible();
    await expect(main.getByText(t.errors.server_error.title)).toHaveCount(1);
    await expect(main.getByRole("radio")).toHaveCount(0);
    await expect(main.getByRole("region", { name: t.dashboard.scores })).toHaveCount(0);
  });
});

test.describe("quarantine", () => {
  test("lists one page of the quarantined emails, 25 at a time", async ({ page }) => {
    await page.goto("/quarantine");
    const main = page.getByRole("main");
    await expect(listCount(page)).toHaveText(emailCount(101));
    await expect(main).toContainText(
      `${format(t.quarantine.pageOf, { page: 1, pages: 2 })}. ${t.quarantine.pageScope}`,
    );
    // A phone has the same sentence in another place.
    const recordsOnly = main.getByText(t.quarantine.recordsOnly);
    await expect(recordsOnly.filter({ visible: true })).toHaveCount(1);
    await expect(main.getByRole("row")).toHaveCount(26);
    await main.getByRole("button", { name: showMore(25) }).click();
    await expect(main.getByRole("row")).toHaveCount(51);
    // What the API can do, and nothing else.
    const buttons = main.getByRole("row").nth(1).getByRole("button").filter({ visible: true });
    await expect(buttons).toHaveText([t.record.release.button, t.record.delete.button]);
  });

  test("searches, sorts and limits the period", async ({ page }) => {
    await page.goto("/quarantine");
    const main = page.getByRole("main");
    const rows = main.getByRole("row");
    const count = listCount(page);
    const search = main.getByRole("searchbox");
    const sort = main.getByRole("combobox", { name: t.quarantine.sort });
    const period = main.getByRole("combobox", { name: t.quarantine.period });
    await search.fill("sifre");
    // Only the keyboard on a phone's screen has to go away.
    await search.press("Enter");
    await expect(search).toBeFocused();
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(1)).toContainText("Şifrenizi doğrulayın");
    await expect(count).toHaveText(matchCount(1, 100));

    await main.getByRole("button", { name: t.quarantine.clearSearch }).click();
    await sort.selectOption({ label: t.quarantine.sorts.lowest });
    await expect(page).toHaveURL(/sort=lowest/);
    await expect(rows.nth(1)).toContainText("Contract");

    await period.selectOption({ label: t.quarantine.periods.day });
    await expect(count).toHaveText(matchCount(3, 100));
    await expect(rows).toHaveCount(4);

    await search.fill("no such email");
    await expect(main.getByText(t.quarantine.noMatchOnPage.title)).toBeVisible();
    await expect(main).toContainText(t.quarantine.noMatchOnPage.body);
    await main.getByRole("button", { name: t.quarantine.noMatch.action }).click();
    await expect(rows).toHaveCount(26);
    await expect(page.locator("p:focus")).toContainText(emailCount(101));
  });

  test("names the hidden characters of senders and subjects", async ({ page }) => {
    await page.goto("/quarantine");
    const row = page.getByRole("main").getByRole("row").filter({ hasText: "Contract" });
    await expect(row).toContainText("U+202E");
    await expectNoHiddenCharacters(page);

    await row
      .getByRole("button", { name: t.record.release.button })
      .filter({ visible: true })
      .click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText("U+202E");
    await expect(dialog).toContainText("U+200B");
    await expectNoHiddenCharacters(page);

    await dialog.getByRole("button", { name: t.record.release.button }).click();
    await expect(outcome(page)).toContainText("U+202E");
    await expectNoHiddenCharacters(page);
  });

  test("still has the search after a look at one email", async ({ page }) => {
    await page.goto("/quarantine");
    const main = page.getByRole("main");
    await main.getByRole("searchbox").fill("sifre");
    await main.getByRole("link", { name: "Şifrenizi doğrulayın" }).click();
    await expect(main.getByRole("heading", { name: t.result.reasons })).toBeVisible();
    await page.goBack();
    await expect(main.getByRole("searchbox")).toHaveValue("sifre");
    await expect(main.getByRole("row")).toHaveCount(2);
    expect(page.url()).not.toContain("sifre");

    await page.reload();
    await expect(main.getByRole("searchbox")).toHaveValue("");
  });

  test("searches a single page without pointing to others", async ({ page, backend }) => {
    await backend.use("ok", { emails: 20 });
    await page.goto("/quarantine");
    const main = page.getByRole("main");
    await main.getByRole("searchbox").fill("no such email");
    await expect(main.getByText(t.quarantine.noMatch.title)).toBeVisible();
    await expect(main.getByText(t.quarantine.noMatchOnPage.title)).toHaveCount(0);
  });

  test("keeps what is typed while the page is still loading", async ({ page }) => {
    await page.route("**/*.js*", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1_000));
      await route.continue();
    });
    await page.goto("/quarantine", { waitUntil: "commit" });
    const search = page.getByRole("searchbox");
    await search.fill("sifre");
    await expect(page.getByRole("main").getByRole("row")).toHaveCount(2);
    await expect(search).toHaveValue("sifre");
  });

  test("has pages, and leaves one when its last email is gone", async ({ page }) => {
    await page.goto("/quarantine?sort=lowest");
    const main = page.getByRole("main");
    const pages = main.getByRole("navigation", { name: t.quarantine.pages });
    const newer = pages.getByRole("link", { name: t.quarantine.newer });
    const older = pages.getByRole("link", { name: t.quarantine.older });
    await expect(newer).toBeDisabled();
    await older.click();
    await expect(page).toHaveURL("/quarantine?sort=lowest&page=2");
    await expect(main.getByRole("row")).toHaveCount(2);
    await expect(older).toBeDisabled();
    await expect(newer).toBeEnabled();
    await expect(main).toBeFocused();

    await recordButton(page, "delete", "").click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: t.record.delete.button })
      .click();
    await expect(page).toHaveURL("/quarantine?sort=lowest");
    await expect(outcome(page)).toBeVisible();
    await expect(listCount(page)).toHaveText(emailCount(100));
    await expect(pages).toHaveCount(0);
  });

  test("says that another page is loading", async ({ page, backend }) => {
    await page.goto("/quarantine");
    const main = page.getByRole("main");
    await backend.use("hang");
    const pages = main.getByRole("navigation", { name: t.quarantine.pages });
    await pages.getByRole("link", { name: t.quarantine.older }).click();
    await expect(pages.getByRole("status")).toHaveText(t.common.loading);
    await expect(main.getByRole("combobox", { name: t.quarantine.sort })).toBeDisabled();
    await expect(main.getByText(t.errors.timeout.title)).toBeVisible();
  });

  test("goes back to the first page from one that does not exist", async ({ page }) => {
    await page.goto("/quarantine?page=9&sort=highest&period=month");
    await expect(page).toHaveURL("/quarantine?sort=highest&period=month");
    await expect(page.getByRole("main").getByRole("row")).toHaveCount(26);
  });

  test("shows an empty quarantine as empty", async ({ page, backend }) => {
    await backend.use("ok", { emails: 0 });
    await page.goto("/quarantine");
    await expect(page.getByRole("heading", { name: t.quarantine.empty.title })).toBeVisible();
    await expect(page.getByRole("searchbox")).toHaveCount(0);
    await expectAccessible(page);
  });
});

for (const action of RECORD_ACTIONS) {
  const text = t.record[action];
  const done = format(text.done, { subject: PRIZE });

  test.describe(`${action} from the quarantine`, () => {
    test.use({ allowedConsole: [/status of (404|409|50[24])|ERR_FAILED/] });

    test("asks first and can be refused", async ({ page, backend }) => {
      await page.goto("/quarantine");
      const button = recordButton(page, action);
      await button.click();
      const dialog = page.getByRole("alertdialog", { name: text.title });
      const cancel = dialog.getByRole("button", { name: t.record.cancel });
      await expect(dialog).toContainText("Destek <destek@guvenlik78213.example>");
      await expect(cancel).toBeFocused();
      await expectAccessible(page);

      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(button).toBeFocused();
      await button.click();
      await cancel.click();
      await expect(button).toBeFocused();
      expect(await backend.calls(action)).toBe(0);
    });

    test("is sent once, stays open meanwhile and says what happened", async ({ page, backend }) => {
      await backend.use("ok", { delay: 600 });
      await page.goto("/quarantine");
      const main = page.getByRole("main");
      await recordButton(page, action).click();
      const dialog = page.getByRole("alertdialog");
      await dialog
        .getByRole("button", { name: text.button })
        .evaluate((button: HTMLButtonElement) => {
          button.click();
          button.click();
        });
      // Browsers let a page prevent the first Escape, but not the ones after it.
      for (let i = 0; i < 4; i += 1) await page.keyboard.press("Escape");
      await expect(dialog).toBeVisible();
      await expect(dialog).toBeHidden();

      await expect(outcome(page)).toContainText(done);
      await expect(listCount(page)).toHaveText(emailCount(100));
      await expect(main.getByRole("link", { name: PRIZE })).toHaveCount(0);
      await expectAccessible(page);
      expect(await backend.calls(action)).toBe(1);

      await main.getByRole("button", { name: t.record.dismiss }).click();
      await expect(outcome(page)).toHaveCount(0);
      await expect(main).toBeFocused();
      await follow(page, t.dashboard.title);
      await expect(page.getByRole("region", { name: t.dashboard.figures })).toContainText(
        `${t.dashboard.quarantined}100`,
      );
    });

    test("says what happened even if the list cannot be read again", async ({ page, backend }) => {
      await backend.use("ok", { delay: 600 });
      await page.goto("/quarantine");
      await recordButton(page, action).click();
      await page.getByRole("alertdialog").getByRole("button", { name: text.button }).click();
      await expect.poll(() => backend.calls(action)).toBe(1);
      await backend.use("server-error");
      await expect(page.getByText(t.errors.server_error.title)).toBeVisible();
      await expect(page.getByRole("main").getByRole("table")).toHaveCount(0);
      await expect(outcome(page)).toContainText(done);
      await expectAccessible(page);
    });

    test("does not fail silently when someone else was faster", async ({ page, backend }) => {
      await page.goto("/quarantine");
      await recordButton(page, action).click();
      await backend.send("POST", "/quarantine/1284/release");
      const dialog = page.getByRole("alertdialog");
      await dialog.getByRole("button", { name: text.button }).click();
      await expect(dialog).toContainText(t.errors.not_quarantined.title);
      await expect(dialog.getByRole("button")).toHaveText([t.common.close]);
      await dialog.getByRole("button", { name: t.common.close }).click();
      await expect(listCount(page)).toHaveText(emailCount(100));
      await expect(page.getByRole("main")).toBeFocused();
    });

    test("spares an email that has got the number of the one on the page", async ({
      page,
      backend,
    }) => {
      await page.goto("/quarantine");
      await backend.send("DELETE", "/quarantine/1284");
      const { database_id } = await backend.send<{ database_id: number }>(
        "POST",
        "/analyze",
        messageFor("quarantine"),
      );
      expect(database_id).toBe(1284);
      const before = await backend.calls(action);

      await recordButton(page, action).click();
      const dialog = page.getByRole("alertdialog");
      await dialog.getByRole("button", { name: text.button }).click();
      await expect(dialog).toContainText(t.errors.record_not_found.title);
      expect(await backend.calls(action)).toBe(before);
      expect(await backend.send("GET", "/emails/1284")).toMatchObject({ decision: "QUARANTINE" });
    });

    test("is not sent again when the connection breaks", async ({ page }) => {
      let sent = 0;
      await page.route("**/api/quarantine/**", (route) => {
        sent += 1;
        return route.abort();
      });
      await page.goto("/quarantine");
      await recordButton(page, action).click();
      const dialog = page.getByRole("alertdialog");
      await dialog.getByRole("button", { name: text.button }).click();
      await expect(dialog).toContainText(t.errors.offline.title);
      await expect(dialog).toContainText(t.record.uncertain);
      await page.waitForTimeout(500);
      expect(sent).toBe(1);
    });

    test("reports a failure and leaves the next step to the user", async ({ page, backend }) => {
      await backend.use("change-error");
      await page.goto("/quarantine");
      await recordButton(page, action).click();
      const dialog = page.getByRole("alertdialog");
      await dialog.getByRole("button", { name: text.button }).click();
      await expect(dialog).toContainText(t.errors.server_error.title);
      await expect(dialog).not.toContainText(t.record.uncertain);
      await expect(dialog).not.toContainText("secret");
      await page.waitForTimeout(500);
      expect(await backend.calls(action)).toBe(1);
      await expectAccessible(page);

      await backend.use("ok");
      await dialog.getByRole("button", { name: t.common.tryAgain }).click();
      await expect(outcome(page)).toContainText(done);
    });

    test("admits that it may have worked, and then looks again", async ({ page, backend }) => {
      await backend.use("change-hang");
      await page.goto("/quarantine");
      await recordButton(page, action).click();
      const dialog = page.getByRole("alertdialog");
      await dialog.getByRole("button", { name: text.button }).click();
      await expect(dialog).toContainText(t.errors.timeout.title);
      await expect(dialog).toContainText(t.record.uncertain);
      expect(await backend.calls(action)).toBe(1);

      // It did work: the record has changed, only the answer was lost.
      await backend.use("ok");
      await backend.send("POST", "/quarantine/1284/release");
      await dialog.getByRole("button", { name: t.common.close }).click();
      await expect(listCount(page)).toHaveText(emailCount(100));
      await expect(page.getByRole("main").getByRole("link", { name: PRIZE })).toHaveCount(0);
    });
  });
}

test.describe("threats", () => {
  /** A phone has the same sentence in another place. */
  const reasonsNotStored = (page: Page) =>
    page.getByRole("main").getByText(t.threats.reasonsNotStored).filter({ visible: true });
  const gatewaySignal = [
    t.reasons.types.gateway,
    t.reasons.gateway_spam_very_high,
    format(t.threats.gatewayScore, { score: "11,4" }),
  ].join("");
  const linkSignal = [
    t.reasons.types.link,
    t.reasons.link_risk_medium,
    "hxxp://192[.]0[.]2[.]44/giris/dogrula",
  ].join("");

  test("ranks the stored emails and shows the signals the record proves", async ({ page }) => {
    await page.goto("/threats");
    const totals = page.getByRole("region", { name: t.threats.figures });
    await expect(totals).toContainText(`${t.threats.total}273`);
    await expect(totals).toContainText(`${t.dashboard.quarantined}101`);
    await expect(totals).toContainText(`${t.dashboard.suspicious}172`);

    const emails = page.getByRole("table", { name: t.threats.top }).locator("tbody");
    await expect(emails).toHaveCount(10);
    const first = emails.first();
    await expect(first).toContainText(PRIZE);
    await expect(first).toContainText(`${t.threats.sentTo} user@northwind.example`);
    await expect(first.getByRole("list", { name: t.threats.signals }).locator("> li")).toHaveText([
      gatewaySignal,
      linkSignal,
    ]);
    // The addresses are text: the only links lead to the app's own results.
    const others = page.getByRole("main").locator('a:not([href^="/analysis/"])');
    await expect(others.filter({ visible: true })).toHaveCount(0);
    await expect(reasonsNotStored(page)).toHaveCount(1);
  });

  test("shows every signal of an email analyzed in this tab", async ({ page, backend }) => {
    await backend.use("ok", { emails: 0 });
    await analyze(page, "quarantine");
    await follow(page, t.threats.title);
    const main = page.getByRole("main");
    const signals = main.getByRole("list", { name: t.threats.signals }).locator("> li");
    await expect(signals).toHaveText([
      gatewaySignal,
      `${t.reasons.types.wording}${t.threats.phrases}ödülödülünüzhemen tıklayın`,
      linkSignal,
      `${t.reasons.types.sender}${t.reasons.sender_pattern}destek@guvenlik78213.example`,
      new RegExp(`^${t.reasons.types.link}`),
    ]);
    await expect(reasonsNotStored(page)).toHaveCount(0);

    await page.reload();
    await expect(signals).toHaveText([gatewaySignal, linkSignal]);
    await expect(reasonsNotStored(page)).toHaveCount(1);
  });

  test("lists an email even if its details cannot be read", async ({ page, backend }) => {
    await backend.use("no-details");
    await page.goto("/threats");
    const emails = page.getByRole("main").locator("tbody");
    await expect(emails).toHaveCount(10);
    await expect(emails.first()).toContainText(t.threats.noDetails);
    await expectAccessible(page);
  });

  test("shows an empty backend as empty", async ({ page, backend }) => {
    await backend.use("ok", { emails: 0 });
    await page.goto("/threats");
    await expect(page.getByRole("heading", { name: t.threats.empty.title })).toBeVisible();
    await expect(page.getByRole("main").getByRole("table")).toHaveCount(0);
  });
});
