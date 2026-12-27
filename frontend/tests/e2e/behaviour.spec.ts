import type { Locator, Page } from "@playwright/test";
import { RECORD_ACTIONS } from "@/lib/api/client";
import { DECISIONS } from "@/lib/domain/decision";
import { format } from "@/lib/format";
import { t } from "@/lib/texts";
import {
  eml,
  expect,
  fileInput,
  follow,
  listCount,
  menuOf,
  messageFor,
  pageTitle,
  places,
  recordButton,
  submit,
  test,
} from "./support";

/* What looks right in a picture and shows only when somebody clicks. */

// Playwright hides the scrollbars of Chromium. On Windows they take up room.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

/** Presses one of the buttons above the recent emails. */
async function filterBy(page: Page, name: string) {
  const option = page.getByRole("radio", { name });
  await page.getByRole("main").locator("label").filter({ has: option }).click();
  await expect(option).toBeChecked();
}

test.describe("scrollbars", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "Only Chromium shows them here.");
  // Wide enough for free room on both sides of the content. In a narrower window the
  // content starts at the same place whether there is a scrollbar or not.
  test.use({ viewport: { width: 1920, height: 1000 } });

  test("nothing moves sideways between a short page and a long one", async ({ page, backend }) => {
    // The newest 12 contain enough of each decision, and leave short pages too.
    await backend.use("ok", { emails: 12 });
    await page.goto("/");
    const title = page.getByRole("heading", { level: 1 });
    const left = await title.evaluate((element) => element.getBoundingClientRect().left);

    /** Waits until the scrollbar has come or gone, which must not make a difference. */
    async function expectInPlace(step: string, { hasScrollbar }: { hasScrollbar: boolean }) {
      const look = async () => {
        const now = await title.evaluate((element) => ({
          left: element.getBoundingClientRect().left,
          hasScrollbar: document.documentElement.clientWidth < window.innerWidth,
        }));
        expect(now.left, step).toBe(left);
        return now.hasScrollbar;
      };
      await expect.poll(look, step).toBe(hasScrollbar);
    }

    for (const { name, hasScrollbar } of [
      { name: t.analysis.title, hasScrollbar: false },
      { name: t.quarantine.title, hasScrollbar: false },
      { name: t.threats.title, hasScrollbar: true },
      { name: t.dashboard.title, hasScrollbar: true },
    ]) {
      await follow(page, name);
      await expect(title).toHaveText(name);
      await expectInPlace(name, { hasScrollbar });
    }
    for (const decision of DECISIONS) {
      await filterBy(page, t.decision[decision]);
      await expectInPlace(`filter ${decision}`, { hasScrollbar: false });
    }
    await filterBy(page, t.dashboard.all);
    await expectInPlace("no filter", { hasScrollbar: true });

    // A window just high enough, until the instructions make the page longer.
    await follow(page, t.analysis.title);
    await expect(title).toHaveText(t.analysis.title);
    await page.setViewportSize({ width: 1920, height: 400 });
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.setViewportSize({ width: 1920, height });
    await expectInPlace("without instructions", { hasScrollbar: false });
    await page.getByText(t.analysis.export.title).filter({ visible: true }).click();
    await expectInPlace("with instructions", { hasScrollbar: true });
  });
});

test("the columns of a list stay in place when other rows come in", async ({ page }) => {
  const columns = () =>
    page
      .getByRole("columnheader")
      .evaluateAll((heads) => heads.map((head) => head.getBoundingClientRect().left));

  for (const width of [1920, 1280, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const onDashboard = await columns();
    for (const decision of DECISIONS) {
      await filterBy(page, t.decision[decision]);
      expect(await columns(), `${decision} at ${width}`).toEqual(onDashboard);
    }

    await page.goto("/quarantine");
    const inQuarantine = await columns();
    for (const text of ["sifre", "Contract"]) {
      await page.getByRole("searchbox").fill(text);
      await expect(listCount(page)).toHaveText(
        format(t.quarantine.countFiltered, { total: 100, count: 1 }),
      );
      expect(await columns(), `"${text}" at ${width}`).toEqual(inQuarantine);
    }
  }
});

test.describe("nothing jumps", () => {
  test.use({ allowedConsole: [/status of 504/] });

  test("while the page is read again", async ({ page, backend }) => {
    await page.goto("/quarantine");
    const inHeader = page.locator("main header").locator("h1, p, button");
    const atRest = await places(inHeader);
    await backend.use("hang");
    const refresh = page.getByRole("button", { name: t.common.refresh });
    await refresh.click();
    await expect(refresh).toHaveAttribute("aria-disabled", "true");
    expect(await places(inHeader)).toEqual(atRest);
  });

  for (const action of RECORD_ACTIONS) {
    test(`while the API works on a ${action}`, async ({ page, backend }) => {
      await backend.use("change-hang");
      await page.goto("/quarantine");
      await recordButton(page, action).click();
      const buttons = page.getByRole("alertdialog").getByRole("button");
      const atRest = await places(buttons);
      expect(atRest).toHaveLength(2);
      await buttons.last().click();
      await expect(buttons.last()).toHaveAccessibleName(t.record[action].pending);
      expect(await places(buttons)).toEqual(atRest);
    });
  }

  test("between the pages of the quarantine", async ({ page }) => {
    await page.goto("/quarantine");
    const pages = page.getByRole("navigation", { name: t.quarantine.pages });
    const sideways = async () => (await places(pages.getByRole("link"))).map(({ left }) => left);
    const onFirst = await sideways();
    expect(onFirst).toHaveLength(2);
    await pages.getByRole("link", { name: t.quarantine.older }).click();
    await expect(pages).toContainText(format(t.quarantine.pageOf, { page: 2, pages: 2 }));
    expect(await sideways()).toEqual(onFirst);
  });

  // In a rail the state takes the place of the name, as it does in a phone's tabs.
  for (const { screen, width } of [
    { screen: "sidebar", width: 1280 },
    { screen: "rail", width: 820 },
    { screen: "tabs", width: 390 },
  ]) {
    test(`in the ${screen} while an analysis runs and is ready`, async ({ page, backend }) => {
      await backend.use("ok", { delay: 2000 });
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/analysis");
      const items = menuOf(page).getByRole("link");
      await fileInput(page).setInputFiles(eml());
      const atRest = await places(items);
      await submit(page).click();
      await follow(page, t.nav.quarantine);
      await expect(pageTitle(page, t.quarantine.title)).toBeVisible();
      for (const state of [t.nav.activity.running, t.nav.activity.ready]) {
        await expect(items.nth(1)).toContainText(state);
        expect(await places(items), state).toEqual(atRest);
      }
    });
  }

  test("below the upload area while a file is dragged, chosen and analyzed", async ({
    page,
    backend,
  }) => {
    await backend.use("analyze-hang");
    for (const width of [1920, 1280, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/analysis");
      const below = page.getByText(t.analysis.privacy);
      const empty = await places(below);

      const dataTransfer = await page.evaluateHandle(() => new DataTransfer());
      const area = page.getByText(t.analysis.drop);
      await area.dispatchEvent("dragover", { dataTransfer });
      await expect(page.getByText(t.analysis.dropActive)).toBeVisible();
      expect(await places(below), `dragged over at ${width}`).toEqual(empty);
      await area.dispatchEvent("dragleave", { dataTransfer });
      await expect(page.getByText(t.analysis.dropActive)).toHaveCount(0);

      await fileInput(page).setInputFiles(eml());
      await expect(submit(page)).toBeVisible();
      expect(await places(below), `file chosen at ${width}`).toEqual(empty);

      await submit(page).click();
      await expect(page.getByRole("timer")).toBeVisible();
      expect(await places(below), `running at ${width}`).toEqual(empty);
      await page.getByRole("button", { name: t.analysis.running.cancel }).click();
      await expect(submit(page)).toBeVisible();

      // The message about it stays, whatever is chosen for the next try.
      const message = page.getByText(t.errors.cancelled.title);
      const controls = page.getByRole("main").getByRole("button").or(message);
      const cancelled = await places(controls);
      await page.getByRole("checkbox", { name: t.analysis.virusTotal }).click();
      await expect(message).toBeVisible();
      expect(await places(controls), `option ticked at ${width}`).toEqual(cancelled);
      await page.reload();
    }
  });
});

test.describe("focus", () => {
  /** What is drawn outside of the control it belongs to. */
  const rings = (page: Page) =>
    page.evaluate(() =>
      [...document.querySelectorAll("*")]
        .filter((element) => {
          const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(element);
          return (
            outlineStyle !== "none" && parseFloat(outlineWidth) + parseFloat(outlineOffset) > 0
          );
        })
        .map((element) => element.outerHTML.slice(0, 80)),
    );

  /** The line that a person sees around a field: its border, or the outline over it. */
  const frame = (field: Locator) =>
    field.evaluate((element) => {
      const { borderColor, boxShadow, outlineColor, outlineStyle } = getComputedStyle(element);
      return [outlineStyle === "none" ? borderColor : outlineColor, boxShadow].join(" ");
    });

  test("leaves the frame of a clicked field alone", async ({ page }) => {
    await page.goto("/quarantine");
    const main = page.getByRole("main");
    const search = main.getByRole("searchbox");
    const atRest = await frame(search);
    await search.click();
    await expect(search).toBeFocused();
    expect(await frame(search)).toBe(atRest);
    await page.keyboard.type("paypal");
    expect(await frame(search)).toBe(atRest);
    await main.getByRole("button", { name: t.quarantine.clearSearch }).click();
    await expect(search).toBeFocused();
    expect(await frame(search)).toBe(atRest);
    for (const list of await main.getByRole("combobox").all()) {
      await list.click();
      await expect(list).toBeFocused();
      expect(await frame(list)).toBe(atRest);
      await page.keyboard.press("Escape");
    }
    expect(await rings(page)).toEqual([]);
  });

  test("draws no ring around what the mouse clicks", async ({ page }) => {
    const main = page.getByRole("main");
    await page.goto("/");
    await filterBy(page, t.decision.TAG);
    expect(await rings(page)).toEqual([]);
    // Its ring would be drawn inside the button, where rings() does not look.
    const filter = main
      .locator("label")
      .filter({ has: page.getByRole("radio", { name: t.decision.TAG }) });
    await expect(filter).toHaveCSS("outline-style", "none");
    const refresh = main.getByRole("button", { name: t.common.refresh });
    await refresh.click();
    expect(await rings(page)).toEqual([]);
    // Next reports an error in Firefox when the page is left before it has the answer.
    await expect(refresh).toHaveAttribute("aria-disabled", "false");

    await page.goto("/analysis");
    const chooser = page.waitForEvent("filechooser");
    await main.getByText(t.analysis.browse, { exact: true }).click();
    expect(await rings(page)).toEqual([]);
    await (await chooser).setFiles(eml());
    await expect(submit(page)).toBeVisible();
    expect(await rings(page)).toEqual([]);

    await page.goto("/quarantine");
    await recordButton(page, "delete").click();
    await expect(page.getByRole("button", { name: t.record.cancel })).toBeFocused();
    expect(await rings(page)).toEqual([]);
  });

  test("is visible for the keyboard", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "Safari skips buttons on Tab by default.");
    await page.goto("/quarantine");
    const search = page.getByRole("searchbox");
    const [firstList] = await page.getByRole("combobox").all();
    const atRest = await frame(search);
    // Also for somebody who clicked before.
    await search.click();
    await page.keyboard.press("Tab");
    await expect(firstList!).toBeFocused();
    await expect.poll(() => frame(firstList!)).not.toBe(atRest);
    await page.keyboard.press("Shift+Tab");
    await expect(search).toBeFocused();
    expect(await frame(search)).not.toBe(atRest);

    await page.keyboard.press("Shift+Tab");
    await expect(page.getByRole("button", { name: t.common.refresh })).toBeFocused();
    expect(await rings(page)).toHaveLength(1);
  });
});

for (const theme of ["light", "dark"] as const) {
  test.describe(`colours in the ${theme} theme`, () => {
    test.use({ colorScheme: theme });

    /** Red, green and blue of a computed colour, whatever notation it has. */
    const rgb = (target: Locator, property: "color" | "backgroundColor") =>
      target.evaluate((element, name) => {
        const context = document.createElement("canvas").getContext("2d")!;
        context.fillStyle = getComputedStyle(element)[name];
        context.fillRect(0, 0, 1, 1);
        return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
      }, property);
    const isRed = ([red = 0, green = 0, blue = 0]: number[]) => red > 2 * Math.max(green, blue);
    const isGrey = (color: number[]) => Math.max(...color) - Math.min(...color) < 24;

    test("only what deletes is red", async ({ page }) => {
      await page.goto("/quarantine");
      const dialog = page.getByRole("alertdialog");
      for (const action of RECORD_ACTIONS) {
        const button = recordButton(page, action);
        expect(isRed(await rgb(button, "color")), action).toBe(action === "delete");
        await button.click();
        const confirm = dialog.getByRole("button", { name: t.record[action].button });
        await expect(confirm).toBeVisible();
        // The pointer may be over it, which only darkens it.
        expect(isRed(await rgb(confirm, "backgroundColor")), `${action} in the dialog`).toBe(
          action === "delete",
        );
        await dialog.getByRole("button", { name: t.record.cancel }).click();
        await expect(dialog).toBeHidden();
      }
    });

    test("a released email is not green like a safe one", async ({ page, backend }) => {
      // The newest is delivered, the one before was released with a score of 100.
      await backend.send("POST", "/quarantine/1284/release");
      await backend.send("POST", "/analyze", messageFor("clean"));
      await page.goto("/");
      const badges = page
        .getByRole("row")
        .getByText(t.decision.DELIVER, { exact: true })
        .filter({ visible: true });
      expect(isGrey(await rgb(badges.nth(0), "color"))).toBe(false);
      expect(isGrey(await rgb(badges.nth(1), "color"))).toBe(true);
    });
  });
}
