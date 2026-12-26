import { rm, writeFile } from "node:fs/promises";
import { format } from "@/lib/format";
import { t } from "@/lib/texts";
import {
  analyze,
  eml,
  emlWithLongHeader,
  expect,
  expectAccessible,
  expectNoHiddenCharacters,
  fileInput,
  follow,
  menuOf,
  messageFor,
  outcome,
  PAGES,
  PRIZE,
  recordButton,
  recordButtons,
  RESULT_URL,
  submit,
  test,
  verdict,
} from "./support";

const SCORE_100 = new RegExp(`${t.score.label}\\s*100\\s*/ 100`);

test.describe("choosing a file", () => {
  test.beforeEach(({ page }) => page.goto("/analysis").then(() => undefined));

  test("comes first: only then is there something to send", async ({ page }) => {
    await expect(submit(page)).toHaveCount(0);
    await expect(page.getByRole("checkbox")).toHaveCount(0);
    await fileInput(page).setInputFiles(eml());
    await expect(submit(page)).toBeVisible();
    // Links leave this computer only if somebody asks for it.
    await expect(page.getByRole("checkbox", { name: t.analysis.virusTotal })).not.toBeChecked();
    await expectAccessible(page);
  });

  test("shows name and size, and can be replaced and removed", async ({ page }) => {
    const main = page.getByRole("main");
    await fileInput(page).setInputFiles(eml("clean", "first.eml"));
    await expect(main.getByText("first.eml", { exact: true })).toBeVisible();
    await expect(main.getByText(/^\d+ bayt$/)).toBeVisible();
    await expect(fileInput(page)).toHaveAccessibleDescription(/^first\.eml \d+ bayt$/);
    await expect(main.getByRole("status")).toHaveText(
      format(t.analysis.selected, { name: "first.eml" }),
    );

    const chooser = page.waitForEvent("filechooser");
    await main.getByText(t.analysis.replace).filter({ visible: true }).click();
    await (await chooser).setFiles(eml("clean", "second.eml"));
    await expect(main.getByText("second.eml", { exact: true })).toBeVisible();
    await expect(main.getByText("first.eml")).toHaveCount(0);

    await main
      .getByRole("button", { name: format(t.analysis.removeFile, { name: "second.eml" }) })
      .click();
    await expect(main.getByText(t.analysis.drop)).toBeVisible();
    await expect(fileInput(page)).toBeFocused();
    await expect(submit(page)).toHaveCount(0);
  });

  test("can be done by dropping", async ({ page }) => {
    const drag = (names: string[]) =>
      page.evaluateHandle((list) => {
        const transfer = new DataTransfer();
        for (const name of list) transfer.items.add(new File(["Subject: x"], name));
        return transfer;
      }, names);
    const target = page.getByText(t.analysis.drop);
    const invitation = page.getByText(t.analysis.dropActive);
    const refusal = page.getByText(t.errors.multiple_files.title);

    const two = await drag(["a.eml", "b.eml"]);
    await target.dispatchEvent("dragover", { dataTransfer: two });
    await expect(invitation).toBeVisible();
    await target.dispatchEvent("dragleave", { dataTransfer: two });
    await expect(invitation).toHaveCount(0);

    await target.dispatchEvent("dragover", { dataTransfer: two });
    await target.dispatchEvent("drop", { dataTransfer: two });
    await expect(invitation).toHaveCount(0);
    await expect(refusal).toBeVisible();

    await target.dispatchEvent("drop", { dataTransfer: await drag(["dropped.eml"]) });
    const chosen = page.getByText("dropped.eml", { exact: true });
    await expect(chosen).toBeVisible();
    await expect(refusal).toHaveCount(0);

    // Selected text, dragged by accident: no file, so nothing changes.
    await chosen.dispatchEvent("drop", { dataTransfer: await drag([]) });
    await expect(chosen).toBeVisible();
  });

  test("opens nothing in this tab that is dropped anywhere else", async ({ page }) => {
    /** Whether the browser may do what it does by itself with a file, and with text. */
    const dropOn = (selector: string) =>
      page.locator(selector).evaluate((target) => {
        const isLeftToBrowser = (fill: (transfer: DataTransfer) => void) => {
          const dataTransfer = new DataTransfer();
          fill(dataTransfer);
          const event = new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer });
          return target.dispatchEvent(event);
        };
        return {
          file: isLeftToBrowser((transfer) => {
            transfer.items.add(new File(["Subject: x"], "mail.eml"));
          }),
          text: isLeftToBrowser((transfer) => transfer.setData("text/plain", "invoice")),
        };
      });

    for (const { path } of PAGES) {
      await page.goto(path);
      // The window is watched a moment after the controls work.
      await expect
        .poll(() => dropOn("body"), { message: path })
        .toEqual({ file: false, text: false });
    }
    // Text may still be dragged into the search.
    await page.goto("/quarantine");
    await expect.poll(() => dropOn("input[type='search']")).toEqual({ file: false, text: true });
  });

  for (const { code, file } of [
    { code: "wrong_type", file: { ...eml(), name: "scan.pdf" } },
    { code: "wrong_type", file: { ...eml(), name: "mail.eml.exe" } },
    { code: "empty_file", file: { ...eml(), buffer: Buffer.alloc(0) } },
    { code: "too_large", file: { ...eml(), buffer: Buffer.alloc(1024 * 1024 + 1) } },
  ] as const) {
    test(`refuses ${file.name} of ${file.buffer.length} bytes`, async ({ page }) => {
      await fileInput(page).setInputFiles(file);
      await expect(page.getByText(t.errors[code].title)).toBeVisible();
      await expect(fileInput(page)).toHaveAttribute("aria-invalid", "true");
      await expect(submit(page)).toHaveCount(0);
      await expectAccessible(page);
    });
  }
});

test.describe("running", () => {
  const working = format(t.analysis.running.title, { name: "message.eml" });

  test("sends one request, however often the button is pressed", async ({ page, backend }) => {
    await backend.use("ok", { delay: 600 });
    await page.goto("/analysis");
    await fileInput(page).setInputFiles(eml("tag"));
    await submit(page).evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
      button.form?.requestSubmit();
    });
    await expect(page.getByRole("heading", { name: working })).toBeFocused();
    await expect(page.getByRole("progressbar")).toHaveCount(0);
    await expect(page).toHaveURL(RESULT_URL);
    expect(await backend.calls("analyze")).toBe(1);
  });

  test("keeps the waiting panel until the result opens", async ({ page, backend }) => {
    await backend.use("ok", { delay: 400 });
    await page.goto("/analysis");
    await fileInput(page).setInputFiles(eml());
    await submit(page).click();
    await expect(page.getByRole("heading", { name: working })).toBeVisible();
    await page.evaluate(() => {
      new MutationObserver(() => {
        if (!document.querySelector('input[type="file"]')) return;
        document.documentElement.dataset.formCameBack = "yes";
      }).observe(document.body, { childList: true, subtree: true });
    });
    await expect(verdict(page, "DELIVER")).toBeVisible();
    await expect(page.locator("html")).not.toHaveAttribute("data-form-came-back");
  });

  test("shows the form to whoever goes back while the result is loading", async ({
    page,
    backend,
  }) => {
    await backend.use("ok", { delay: 800 });
    await page.goto("/analysis");
    await fileInput(page).setInputFiles(eml());
    await submit(page).click();
    await expect.poll(() => backend.calls("analyze")).toBe(1);
    await backend.use("hang");
    await expect(page).toHaveURL(RESULT_URL);
    await page.goBack();
    await expect(page.getByText(t.analysis.drop)).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page).toHaveURL("/analysis");
  });

  test("goes on while other pages are open, and says when it is done", async ({
    page,
    backend,
  }) => {
    await backend.use("ok", { delay: 1200 });
    await page.goto("/analysis");
    await fileInput(page).setInputFiles(eml("quarantine"));
    await submit(page).click();
    await follow(page, t.quarantine.title);
    const link = menuOf(page).getByRole("link", { name: t.analysis.title });
    const announcement = page.getByRole("status").filter({ hasText: t.nav.activityStatus.ready });
    await expect(link).toContainText(t.nav.activity.running);
    await expect(link).toContainText(t.nav.activity.ready);
    await expect(announcement).toHaveCount(1);
    await link.click();
    await expect(verdict(page, "QUARANTINE")).toBeVisible();
    await expect(link).not.toContainText(t.nav.activity.ready);
    await expect(announcement).toHaveCount(0);
  });

  test("can be cancelled and keeps the file", async ({ page, backend }) => {
    await backend.use("analyze-hang");
    await page.goto("/analysis");
    await fileInput(page).setInputFiles(eml("clean", "kept.eml"));
    await submit(page).click();
    await page.getByRole("button", { name: t.analysis.running.cancel }).click();
    await expect(page.getByText(t.errors.cancelled.title)).toBeVisible();
    await expect(page.getByText("kept.eml", { exact: true })).toBeVisible();
    await expectAccessible(page);

    await backend.use("ok");
    await submit(page).click();
    await expect(page).toHaveURL(RESULT_URL);
  });
});

test.describe("failing", () => {
  // WebKit says no more than the first words, also for a file that is gone.
  test.use({ allowedConsole: [/status of (413|50[024])|^Failed to load resource$/] });

  test("is reported on other pages until it has been read", async ({ page, backend }) => {
    await backend.use("analyze-hang");
    await page.goto("/analysis");
    await fileInput(page).setInputFiles(eml());
    await submit(page).click();
    await follow(page, t.quarantine.title);
    const link = menuOf(page).getByRole("link", { name: t.analysis.title });
    await expect(link).toContainText(t.nav.activity.running);
    await expect(link).toContainText(t.nav.activity.failed);
    await expect(
      page.getByRole("status").filter({ hasText: t.nav.activityStatus.failed }),
    ).toHaveCount(1);

    await link.click();
    await expect(page.getByText(t.errors.timeout.title)).toBeVisible();
    await expect(page.getByText("message.eml", { exact: true })).toBeVisible();
    await follow(page, t.threats.title);
    await expect(page.getByRole("heading", { level: 1, name: t.threats.title })).toBeVisible();
    await expect(link).not.toContainText(t.nav.activity.failed);
  });

  test("names the file as the problem when it has disappeared", async ({ page, backend }, info) => {
    const path = info.outputPath("gone.eml");
    await writeFile(path, eml().buffer);
    await page.goto("/analysis");
    await fileInput(page).setInputFiles(path);
    await expect(page.getByText("gone.eml", { exact: true })).toBeVisible();
    await rm(path);
    await submit(page).click();
    await expect(page.getByText(t.errors.file_changed.title)).toBeVisible();
    await expect(fileInput(page)).toHaveAttribute("aria-invalid", "true");
    expect(await backend.calls("analyze")).toBe(0);
  });

  test("names a header that is too long as the problem", async ({ page, backend }) => {
    await page.goto("/analysis");
    await fileInput(page).setInputFiles(emlWithLongHeader());
    await submit(page).click();
    await expect(page.getByText(t.errors.header_too_long.title)).toBeVisible();
    await expect(fileInput(page)).toHaveAttribute("aria-invalid", "true");
    expect(await backend.calls("analyze")).toBe(0);
  });

  for (const { scenario, title, advice } of [
    {
      scenario: "analyze-error",
      title: t.errors.analysis_failed.title,
      advice: t.errors.analysis_failed.body,
    },
    {
      scenario: "analyze-malformed",
      title: t.errors.invalid_response.title,
      advice: t.errors.maybeStored,
    },
    {
      scenario: "analyze-hang",
      title: t.errors.timeout.title,
      advice: t.errors.analysisTimeout,
    },
  ] as const) {
    test(`explains ${scenario} and leaves the next try to the user`, async ({ page, backend }) => {
      await backend.use(scenario);
      await page.goto("/analysis");
      await fileInput(page).setInputFiles(eml());
      await submit(page).click();
      await expect(page.getByRole("alert").filter({ hasText: title })).toContainText(advice);
      await expect(fileInput(page)).not.toHaveAttribute("aria-invalid");
      await expect(page.getByText("message.eml", { exact: true })).toBeVisible();
      await expect(submit(page)).toBeVisible();
      await expect(page.locator("body")).not.toContainText("secret");
      await page.waitForTimeout(500);
      expect(await backend.calls("analyze")).toBe(1);
      await expectAccessible(page);
    });
  }
});

test.describe("a connection that breaks", () => {
  test.use({ allowedConsole: [/Failed to load resource/] });

  test("is reported, and the email is not sent again", async ({ page }) => {
    let sent = 0;
    await page.route("**/api/analyze", (route) => {
      sent += 1;
      return route.abort();
    });
    await page.goto("/analysis");
    await fileInput(page).setInputFiles(eml());
    await submit(page).click();
    const main = page.getByRole("main");
    await expect(main.getByText(t.errors.offline.title)).toBeVisible();
    await expect(main).toContainText(t.errors.maybeStored);
    await expect(submit(page)).toBeVisible();
    await page.waitForTimeout(500);
    expect(sent).toBe(1);
  });
});

test.describe("a result", () => {
  test("shows score, decision, reasons, links, attachments and details", async ({ page }) => {
    await analyze(page, "quarantine");
    const main = page.getByRole("main");
    await expect(verdict(page, "QUARANTINE")).toBeVisible();
    await expect(main).toContainText(SCORE_100);
    await expect(main).toContainText(
      format(t.reasons.suspicious_phrases, { phrases: "ödül, ödülünüz, hemen tıklayın" }),
    );
    await expect(main).toContainText(t.reasons.gateway_spam_very_high);
    await expect(main).toContainText(
      "e0f500ecaea0cd5efa6df0e4694f8a2453f7ce086feea2c17177d0e8d4cfff5a",
    );
    await expect(main).toContainText(
      format(t.result.nameHasAddress, { address: "destek@northwind.example" }),
    );
    await expect(main).toContainText(t.result.virusTotalNotRequested);
  });

  test("names the email above the decision", async ({ page }) => {
    await analyze(page, "quarantine");
    const main = page.getByRole("main");
    const topOf = async (text: string | RegExp) => {
      const box = await main.getByText(text).filter({ visible: true }).first().boundingBox();
      return box?.y ?? Infinity;
    };
    for (const width of [390, 1920]) {
      await page.setViewportSize({ width, height: 1000 });
      const decision = await topOf(t.result.verdict.QUARANTINE.summary);
      expect(await topOf(PRIZE)).toBeLessThan(decision);
      expect(await topOf(/guvenlik78213/)).toBeLessThan(decision);
      const warning = format(t.result.nameHasAddress, { address: "destek@northwind.example" });
      expect(await topOf(warning)).toBeLessThan(decision);
    }
  });

  test("includes VirusTotal only when it was asked for", async ({ page }) => {
    await page.goto("/analysis");
    await fileInput(page).setInputFiles(eml("quarantine"));
    await page.getByRole("checkbox", { name: t.analysis.virusTotal }).check();
    await submit(page).click();
    const main = page.getByRole("main");
    await expect(main).toContainText(format(t.virusTotal.flagged, { total: 94, count: 14 }));
    await expect(main).toContainText(format(t.virusTotal.suspicious, { count: 2 }));
    await expect(main).toContainText(t.virusTotal.noReport);
    // Exactly, because the other failures begin with the same word and name a cause.
    await expect(
      main.getByText(t.virusTotal.failed.other, { exact: true }).filter({ visible: true }),
    ).toHaveCount(1);
    await expect(main).not.toContainText(t.result.virusTotalNotRequested);
    await expect(main).not.toContainText("10.0.0.5");
  });

  test("offers no link to anything in the email", async ({ page }) => {
    await analyze(page, "quarantine");
    const targets = await page
      .getByRole("main")
      .locator("a[href]")
      .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    // For another email, twice, and a phone's way back.
    expect(targets).toEqual(["/analysis", "/analysis", "/analysis"]);
    await expect(page.getByRole("main")).toContainText("hxxp://192[.]0[.]2[.]44/giris/dogrula");
    await expect(page.locator("main")).not.toContainText("http://192.0.2.44");
  });

  test("copies a link in its defanged form", async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium", "Reading the clipboard needs a Chromium permission.");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await analyze(page, "quarantine");
    const copy = async (link: string) => {
      const row = page.getByRole("main").getByRole("row").filter({ hasText: link });
      await row.getByRole("button", { name: t.result.copyLink }).click();
      await expect(row.getByRole("status")).toHaveText(t.common.copied);
      return page.evaluate(() => navigator.clipboard.readText());
    };
    expect(await copy("giris/dogrula")).toBe("hxxp://192[.]0[.]2[.]44/giris/dogrula");
    expect(await copy("no-host")).toBe("hxxps:///no-host[U+202E]");
  });

  test("shows markup and hidden characters as text", async ({ page }) => {
    await analyze(page, "markup");
    const main = page.getByRole("main");
    await expect(main).toContainText(
      '<img src=x onerror="document.title=1"><script>alert(1)</script>',
    );
    await expect(main).toContainText("<a href='javascript:alert(1)'>New backend sentence</a>");
    await expect(main.locator("img, script, iframe")).toHaveCount(0);
    await expect(page).toHaveTitle(new RegExp(`^${t.result.title} \\d+ \\| PhishGuard$`));

    await analyze(page, "quarantine");
    await expect(main.getByText("U+202E").first()).toBeVisible();
    await expectNoHiddenCharacters(page);
  });

  test("keeps its reasons while the app is used, and the record after a reload", async ({
    page,
  }) => {
    await analyze(page, "tag");
    await follow(page, t.dashboard.title);
    await page.getByRole("link", { name: "Ücretsiz kargo fırsatı" }).first().click();
    const main = page.getByRole("main");
    await expect(verdict(page, "TAG")).toBeVisible();
    const reasons = main.getByRole("region", { name: t.result.reasons });
    await expect(reasons).toContainText(
      format(t.reasons.suspicious_phrases, { phrases: "ücretsiz" }),
    );
    // The domain in the form DNS uses: northwınd looks like northwind.
    await expect(reasons).toContainText(
      format(t.reasons.domain_mismatch, {
        linkDomain: "xn--northwnd-ykb[.]example",
        senderDomain: "promo-mail[.]example",
      }),
    );

    await page.reload();
    await expect(verdict(page, "TAG")).toBeVisible();
    await expect(main).toContainText(new RegExp(`${t.score.label}\\s*35\\s*/ 100`));
    await expect(main).toContainText(t.result.reasonsNotStored);
    await expect(main).toContainText("hxxps://xn--northwnd-ykb[.]example/login");
  });
});

test.describe("a stored email", () => {
  test("opens from a list with what the database keeps", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: PRIZE }).click();
    const main = page.getByRole("main");
    await expect(page).toHaveURL("/analysis/1284");
    await expect(verdict(page, "QUARANTINE")).toBeFocused();
    await expect(main).toContainText("hxxp://192[.]0[.]2[.]44/giris/dogrula");
    const reasons = main.getByRole("region", { name: t.result.reasons });
    await expect(reasons).toContainText(t.result.reasonsFromScores);
    await expect(reasons.getByRole("listitem")).toHaveText([
      t.reasons.types.link + t.reasons.link_risk_medium,
      t.reasons.types.gateway + t.reasons.gateway_spam_very_high,
    ]);
    await expectAccessible(page);
  });

  test("that is not there says so", async ({ page }) => {
    await page.goto("/analysis/99999");
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { name: t.result.notFound.title })).toBeVisible();
    await expect(main.getByRole("link", { name: t.result.another })).toBeVisible();
    await expectAccessible(page);
  });

  test("deleted elsewhere stays readable in the tab that analyzed it", async ({
    page,
    backend,
  }) => {
    const id = await analyze(page, "quarantine");
    const main = page.getByRole("main");
    await expect(recordButtons(page)).toHaveCount(2);
    await backend.send("DELETE", `/quarantine/${id}`);

    await follow(page, t.analysis.title);
    await main.getByRole("link", { name: PRIZE }).click();
    await expect(main).toContainText(t.result.sessionCopy);
    await expect(main).toContainText(t.reasons.gateway_spam_very_high);
    await expect(recordButtons(page)).toHaveCount(0);

    await page.reload();
    await expect(main.getByRole("heading", { name: t.result.notFound.title })).toBeVisible();
  });

  test("keeps its reasons while the record cannot be read", async ({ page, backend }) => {
    await analyze(page, "quarantine");
    await backend.use("no-details");
    await follow(page, t.analysis.title);
    const main = page.getByRole("main");
    await main.getByRole("link", { name: PRIZE }).click();
    await expect(main).toContainText(t.errors.server_error.title);
    await expect(main).toContainText(t.result.actionsNeedRecord);
    await expect(main).toContainText(t.reasons.gateway_spam_very_high);
    await expect(recordButtons(page)).toHaveCount(0);
    await expectAccessible(page);

    await backend.use("ok");
    await backend.send("POST", "/analyze", messageFor("quarantine"));
    await main.getByRole("button", { name: t.common.tryAgain }).click();
    await expect(recordButtons(page)).toHaveCount(2);
  });

  test("released elsewhere is not listed as quarantined any more", async ({ page, backend }) => {
    const id = await analyze(page, "quarantine");
    await backend.send("POST", `/quarantine/${id}/release`);
    await follow(page, t.analysis.title);
    const main = page.getByRole("main");
    await main.getByRole("link", { name: PRIZE }).click();
    await expect(verdict(page, "DELIVER")).toBeVisible();
    await follow(page, t.analysis.title);
    await expect(main.getByRole("row").nth(1)).toContainText(t.decision.released);
  });

  test("can be released, which keeps the score", async ({ page, backend }) => {
    const id = await analyze(page, "quarantine");
    const main = page.getByRole("main");
    await recordButton(page, "release").click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: t.record.release.button })
      .click();
    await expect(verdict(page, "DELIVER")).toBeFocused();
    await expect(main).toContainText(t.result.verdict.DELIVER.released);
    await expect(main).toContainText(SCORE_100);
    await expect(main.getByRole("region", { name: t.result.reasonsBeforeRelease })).toContainText(
      t.reasons.gateway_spam_very_high,
    );
    await expect(recordButtons(page)).toHaveCount(0);
    await expectAccessible(page);
    expect(await backend.send("GET", `/emails/${id}`)).toMatchObject({ decision: "DELIVER" });

    await follow(page, t.dashboard.title);
    await expect(page.getByRole("row").nth(1)).toContainText(t.decision.released);
  });

  test("says at once that it was released, and still when it cannot be read", async ({
    page,
    backend,
  }) => {
    await backend.use("ok", { delay: 800 });
    await page.goto("/analysis/1284");
    const main = page.getByRole("main");
    await recordButton(page, "release").click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: t.record.release.button })
      .click();
    await expect.poll(() => backend.calls("release")).toBe(1);
    await backend.use("hang");
    await expect(verdict(page, "DELIVER")).toBeVisible();
    await expect(recordButtons(page)).toHaveCount(0);

    await expect(main.getByText(t.errors.timeout.title)).toBeVisible();
    await expect(outcome(page)).toContainText(format(t.record.release.done, { subject: PRIZE }));
    await expectAccessible(page);
  });

  test("can be deleted", async ({ page, backend }) => {
    await analyze(page, "quarantine");
    const main = page.getByRole("main");
    await recordButton(page, "delete").click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: t.record.delete.button })
      .click();
    await expect(main.getByRole("heading", { name: t.result.deleted.title })).toBeVisible();
    await expectAccessible(page);
    expect(await backend.calls("delete")).toBe(1);

    await main.getByRole("link", { name: t.result.deleted.action }).click();
    await expect(page.getByRole("heading", { level: 1, name: t.quarantine.title })).toBeVisible();
    await follow(page, t.analysis.title);
    await expect(main.getByText(t.analysis.drop)).toBeVisible();
    await expect(main.getByRole("table")).toHaveCount(0);
  });
});
