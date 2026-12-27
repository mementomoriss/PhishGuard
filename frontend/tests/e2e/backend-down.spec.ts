import { t } from "@/lib/texts";
import {
  eml,
  expect,
  expectAccessible,
  fileInput,
  menuOf,
  PHONE,
  places,
  submit,
  test,
} from "./support";

/** The app in this project points at a port where nothing listens. */
test.use({ allowedConsole: [/status of 502/] });

for (const path of ["/", "/quarantine", "/threats", "/analysis/5"]) {
  test(`${path} says that the API cannot be reached`, async ({ page }) => {
    await page.goto(path);
    const main = page.getByRole("main");
    await expect(main.getByText(t.errors.unreachable.title)).toHaveCount(1);
    await expect(main.getByRole("button", { name: t.common.tryAgain })).toBeVisible();
    await expect(main.getByRole("definition")).toHaveCount(0);
    await expect(main.getByRole("table")).toHaveCount(0);
    await expect(main.getByText(t.common.updated)).toHaveCount(0);
    await expect(page.getByText(t.apiStatus.offline).filter({ visible: true })).toHaveCount(1);
    await expectAccessible(page);
  });
}

test("an analysis fails with a reason and keeps the file", async ({ page }) => {
  await page.goto("/analysis");
  await fileInput(page).setInputFiles(eml());
  await submit(page).click();
  const main = page.getByRole("main");
  await expect(main.getByText(t.errors.unreachable.title)).toBeVisible();
  await expect(main).toContainText(t.errors.unreachable.body);
  await expect(main).toContainText(t.errors.maybeStored);
  await expect(main.getByText("message.eml", { exact: true })).toBeVisible();
  await expect(submit(page)).toBeVisible();
});

test.describe("a phone", () => {
  test.use(PHONE);

  test("says so above its tabs", async ({ page }) => {
    await page.goto("/threats");
    const problem = page.getByText(t.apiStatus.offline).filter({ visible: true });
    await expect(problem).toHaveCount(1);
    const [line] = await places(problem);
    const [firstTab] = await places(menuOf(page).getByRole("link"));
    expect(line!.top + line!.height).toBeLessThanOrEqual(firstTab!.top);
    await expectAccessible(page);
  });
});
