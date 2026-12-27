import path from "node:path";
import type { Page } from "@playwright/test";
import type { Decision } from "@/lib/domain/decision";
import { t } from "@/lib/texts";
import { expect, fileInput, RESULT_URL, submit, test } from "./support";

/**
 * Runs only with REAL_BACKEND_URL, against the backend in this repository. Each
 * run leaves five records there, so use a database made for testing.
 */
const SAMPLES: { file: string; decisions: Decision[] }[] = [
  { file: "1-deliver-meeting-notes.eml", decisions: ["DELIVER"] },
  { file: "2-tag-free-shipping.eml", decisions: ["TAG"] },
  { file: "3-quarantine-prize-claim.eml", decisions: ["QUARANTINE"] },
  // Close to a threshold: how the backend weighs phrases decides which one it is.
  { file: "4-hidden-characters.eml", decisions: ["TAG", "QUARANTINE"] },
];
const SCORE = new RegExp(`${t.score.label}\\s*(\\d+)\\s*/ 100`);

/** Analyzes a sample and returns the path of its result. */
async function analyzeSample(page: Page, file: string): Promise<string> {
  await page.goto("/analysis");
  await fileInput(page).setInputFiles(path.join("samples", file));
  await submit(page).click();
  await expect(page).toHaveURL(RESULT_URL);
  return new URL(page.url()).pathname;
}

for (const { file, decisions } of SAMPLES) {
  const titles = decisions.map((decision) => t.result.verdict[decision].title).join("|");
  const name = new RegExp(`^${t.decision.label}: (${titles})$`);

  test(`${file} is analyzed, stored and found again`, async ({ page }) => {
    const address = await analyzeSample(page, file);
    const main = page.getByRole("main");
    const verdict = main.getByRole("region", { name });
    await expect(verdict).toContainText(SCORE);
    await expect(main).toContainText(file);
    const scoreShown = async () => SCORE.exec(await verdict.innerText())?.[1];
    const answered = await scoreShown();
    expect(answered).toBeDefined();

    // The record says the same as the answer to the upload did. The file name is
    // known only to the tab, so without it the page shows the record.
    await page.reload();
    await expect(main).not.toContainText(file);
    await expect(verdict).toContainText(SCORE);
    expect(await scoreShown()).toBe(answered);

    await page.goto("/");
    const newest = main.getByRole("row").nth(1);
    await expect(newest.getByRole("link")).toHaveAttribute("href", address);
  });
}

for (const { action, afterwards } of [
  { action: "release", afterwards: t.result.verdict.DELIVER.released },
  { action: "delete", afterwards: t.result.notFound.title },
] as const) {
  const name = t.record[action].button;

  test(`a ${action} changes the record of a quarantined email`, async ({ page }) => {
    const address = await analyzeSample(page, "3-quarantine-prize-claim.eml");
    await page.goto("/quarantine");
    const main = page.getByRole("main");
    const row = main.getByRole("row").filter({ has: page.locator(`a[href="${address}"]`) });
    await row.getByRole("button", { name }).filter({ visible: true }).click();
    await page.getByRole("alertdialog").getByRole("button", { name }).click();
    await expect(row).toHaveCount(0);

    await page.goto(address);
    await expect(main.getByText(afterwards)).toBeVisible();
  });
}
