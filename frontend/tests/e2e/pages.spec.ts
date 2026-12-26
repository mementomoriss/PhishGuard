import { t } from "@/lib/texts";
import {
  analyze,
  expect,
  expectAccessible,
  expectNoSidewaysScroll,
  expectPaddedLists,
  follow,
  PAGES,
  test,
} from "./support";

const SCREENS = [
  // 320 and 640 are also what a 1280 px window shows at 400% and 200% zoom.
  { width: 320, height: 640 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 640, height: 480 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1300 },
];

for (const theme of ["light", "dark"] as const) {
  test.describe(`${theme} theme`, () => {
    test.use({ colorScheme: theme });

    for (const { path, title } of PAGES) {
      test(`${title} is accessible and fits every width`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
        await expect(page).toHaveTitle(path === "/" ? /PhishGuard/ : `${title} | PhishGuard`);
        for (const { width, height } of SCREENS) {
          await page.setViewportSize({ width, height });
          await expectNoSidewaysScroll(page);
          await expectPaddedLists(page);
          if (width === 390 || width === 1440) await expectAccessible(page);
        }
      });
    }

    test("a full result is accessible and fits every width", async ({ page }) => {
      await analyze(page, "quarantine");
      for (const { width, height } of SCREENS) {
        await page.setViewportSize({ width, height });
        await expectNoSidewaysScroll(page);
        await expectPaddedLists(page);
        if (width === 390 || width === 1440) await expectAccessible(page);
      }
      await follow(page, t.threats.title);
      await expect(page.getByRole("list", { name: t.threats.signals }).first()).toBeVisible();
      await expectAccessible(page);
      for (const { width, height } of SCREENS) {
        await page.setViewportSize({ width, height });
        await expectNoSidewaysScroll(page);
        await expectPaddedLists(page);
      }
    });
  });
}

test.describe("an unknown address", () => {
  test.use({ allowedConsole: [/status of 404/] });

  for (const path of ["/no-such-page", "/analysis/abc", "/analysis/0"]) {
    test(`${path} says so and leads back`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { name: t.notFound.title })).toBeVisible();
      await page.getByRole("link", { name: t.notFound.action }).click();
      await expect(page).toHaveURL("/");
    });
  }
});
