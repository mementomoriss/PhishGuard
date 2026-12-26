import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Locator, type Page } from "@playwright/test";
import type { RecordAction } from "@/lib/api/client";
import type { Decision } from "@/lib/domain/decision";
import { t } from "@/lib/texts";

export { expect };

/** What the stub backend can do, see tests/stub-backend/server.mjs. */
export type Scenario =
  | "ok"
  | "old-backend"
  | "server-error"
  | "malformed"
  | "hang"
  | "no-health"
  | "no-recent"
  | "no-details"
  | "analyze-error"
  | "analyze-malformed"
  | "analyze-hang"
  | "change-error"
  | "change-hang";

export const PAGES = [
  { path: "/", title: t.dashboard.title },
  { path: "/analysis", title: t.analysis.title },
  { path: "/quarantine", title: t.quarantine.title },
  { path: "/threats", title: t.threats.title },
];

/** For `test.use`: a phone is small, and used with a finger. */
export const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true };

/** Subject of the newest email in the stub's database, and of its "quarantine" result. */
export const PRIZE = "Ödülünüz hazır: hemen tıklayın";

interface Backend {
  /** Refills the database, or only its newest `emails`, and switches the behaviour. */
  use: (scenario: Scenario, options?: { delay?: number; emails?: number }) => Promise<void>;
  /** How often the app has asked for something since `use`. */
  calls: (name: "analyze" | "release" | "delete") => Promise<number>;
  /** Asks the backend directly, as another client would. */
  send: <T = unknown>(method: "GET" | "POST" | "DELETE", path: string, body?: string) => Promise<T>;
}

export interface ListedEmail {
  id: number;
  subject: string;
  decision: string;
  created_at: string;
}

interface Fixtures {
  backend: Backend;
  /** Console messages a test expects, such as the browser's note about a 502. */
  allowedConsole: RegExp[];
  watch: void;
}

/** Notes of a browser that say nothing about the app. */
const KNOWN_NOTES: Partial<Record<string, RegExp[]>> = {
  firefox: [
    // When Playwright measures an element before the page has finished loading.
    /Layout was forced before the page was fully loaded/,
    // Ten seconds after a page load. Next asks for the font in a header and once more in
    // the page; Firefox takes it from its cache and calls the second request unused.
    /\.woff2” preloaded with link preload was not used/,
    // When a test opens the next page while Next still fetches the scripts of the pages that
    // the links lead to. A script that is missing fails the same test in Chromium.
    /Loading failed for the <script> with source/,
  ],
  // On every page that is not cross-origin isolated.
  webkit: [/Cross-Origin-Embedder-Policy header is missing/],
};

/** The server sends every control before React listens to it. */
async function untilInteractive(page: Page) {
  await page.waitForFunction(() =>
    [...document.querySelectorAll("a, button, input, select")].every((control) =>
      Object.keys(control).some((key) => key.startsWith("__reactProps")),
    ),
  );
}

export const test = base.extend<Fixtures>({
  allowedConsole: [[], { option: true }],

  /** Page loads end when the page can be used, not when it can be seen. */
  page: async ({ page }, provide) => {
    let isListening = false;
    const goto = page.goto.bind(page);
    const reload = page.reload.bind(page);
    page.goto = async (...args) => {
      const response = await goto(...args);
      // Playwright takes over the browser's file dialog as soon as something listens
      // for it, but not at once: starting just before a click is too late. Firefox
      // forgets a listener that was there before the first page.
      if (!isListening) page.on("filechooser", () => undefined);
      isListening = true;
      if (args[1]?.waitUntil !== "commit") await untilInteractive(page);
      return response;
    };
    page.reload = async (...args) => {
      const response = await reload(...args);
      await untilInteractive(page);
      return response;
    };
    await provide(page);
  },

  backend: [
    async ({}, use, info) => {
      const stub = String(info.config.metadata.stubUrl);
      const backend: Backend = {
        use: async (scenario, { delay = 0, emails } = {}) => {
          const keep = emails === undefined ? "" : `&emails=${emails}`;
          const answer = await fetch(`${stub}/__scenario/${scenario}?delay=${delay}${keep}`, {
            method: "PUT",
          });
          expect(answer.ok).toBe(true);
        },
        calls: async (name) => {
          const answer = await fetch(`${stub}/__calls`);
          return ((await answer.json()) as Record<string, number>)[name] ?? 0;
        },
        send: async <T>(method: string, path: string, body?: string) => {
          const answer = await fetch(stub + path, { method, body });
          expect(answer.ok).toBe(true);
          return (await answer.json()) as T;
        },
      };
      await backend.use("ok");
      await use(backend);
    },
    { auto: true },
  ],

  /** Every test fails on a script error, a CSP violation or a foreign request. */
  watch: [
    async ({ page, baseURL, browserName, allowedConsole }, use) => {
      const problems: string[] = [];
      const expected = [...(KNOWN_NOTES[browserName] ?? []), ...allowedConsole];
      page.on("pageerror", (error) => problems.push(`page error: ${error.message}`));
      page.on("console", (message) => {
        if (message.type() !== "error" && message.type() !== "warning") return;
        if (expected.some((pattern) => pattern.test(message.text()))) return;
        problems.push(`console: ${message.text()}`);
      });
      page.on("request", (request) => {
        const url = new URL(request.url());
        const isLocal = url.origin === baseURL || ["data:", "blob:"].includes(url.protocol);
        if (!isLocal) problems.push(`request to ${request.url()}`);
      });
      await use();
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

type StubResult = "clean" | "tag" | "quarantine" | "markup";

/** The stub backend picks its answer from the header. */
export const messageFor = (result: StubResult) =>
  `X-Stub-Result: ${result}\r\nSubject: test\r\n\r\nHello\r\n`;

export function eml(result: StubResult = "clean", name = "message.eml") {
  return { name, mimeType: "message/rfc822", buffer: Buffer.from(messageFor(result)) };
}

/** One header line fills the 64 KB the app accepts, which leaves the file itself small. */
export const emlWithLongHeader = () => ({
  ...eml(),
  buffer: Buffer.from(`Subject: ${"x".repeat(64 * 1024)}\r\n\r\nHello\r\n`),
});

export const fileInput = (page: Page) => page.locator('input[type="file"]');
/** Only there once a file is chosen. */
export const submit = (page: Page) =>
  page.getByRole("main").getByRole("button", { name: t.analysis.submit });

/** The answer to an analysis. A screen reader hears what kind of word it is. */
export const verdict = (page: Page, decision: Decision) =>
  page.getByRole("heading", {
    level: 2,
    name: `${t.decision.label}: ${t.result.verdict[decision].title}`,
  });

/** How many emails the quarantine lists: the only status that begins with a number. */
export const listCount = (page: Page) =>
  page.getByRole("main").getByRole("status").filter({ hasText: /^\d/ });

/** Release and Delete in the row of an email, which has them twice for tables of any width. */
export const recordButton = (page: Page, action: RecordAction, subject = PRIZE) =>
  page
    .getByRole("main")
    .getByRole("button", { name: `${t.record[action].button}: ${subject}` })
    .filter({ visible: true });

/** The same two next to a result. */
export const recordButtons = (page: Page) => {
  const names = [t.record.release.button, t.record.delete.button].join("|");
  return page.getByRole("main").getByRole("button", { name: new RegExp(`^(${names}): `) });
};

/** What says that a record was changed. */
export const outcome = (page: Page) => page.getByRole("main").locator("[data-sticky-message]");

/** The address of a result, which ends in the number of its record. */
export const RESULT_URL = /\/analysis\/(\d+)$/;

/** Analyzes a message and returns the number of the new record. */
export async function analyze(page: Page, result: StubResult = "clean"): Promise<number> {
  await page.goto("/analysis");
  await fileInput(page).setInputFiles(eml(result));
  await submit(page).click();
  await expect(page).toHaveURL(RESULT_URL);
  await expect(page.getByRole("heading", { name: t.result.reasons })).toBeVisible();
  return Number(RESULT_URL.exec(page.url())?.[1]);
}

export const pageTitle = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name });

/** The links to the pages: a sidebar, a rail, or the tabs of a phone. */
export const menuOf = (page: Page) => page.getByRole("navigation", { name: t.nav.label });

/** Moves within the app; a page load would clear results held in memory. */
export async function follow(page: Page, name: string) {
  await menuOf(page).getByRole("link", { name }).click();
}

/** Where each of these stands in the window, and how large it is. */
export const places = (targets: Locator) =>
  targets.evaluateAll((elements) =>
    elements.map((element) => {
      const { left, top, width, height } = element.getBoundingClientRect();
      return { left, top, width, height };
    }),
  );

/** Characters without a shape, or that turn the text around, must only be named. */
export async function expectNoHiddenCharacters(page: Page) {
  const html = await page.getByRole("main").innerHTML();
  expect(html).not.toMatch(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069]/);
}

export async function expectNoSidewaysScroll(page: Page) {
  const reached = await page.evaluate(() => {
    const { scrollX: left, scrollY: top } = window;
    window.scrollTo(10_000, top);
    const furthest = window.scrollX;
    window.scrollTo(left, top);
    return furthest;
  });
  expect(reached).toBe(0);
}

/** What stands in a list keeps its distance from the frame, or from the edges of a phone. */
export async function expectPaddedLists(page: Page) {
  const tooClose = await page.evaluate(() => {
    const problems: string[] = [];
    // A list inside a table belongs to one of its cells.
    for (const list of document.querySelectorAll(
      "main table, main ul:is([aria-label], .phone-edge):not(td ul)",
    )) {
      const frame = (list.closest("table")?.parentElement ?? list).getBoundingClientRect();
      const texts = document.createTreeWalker(list, NodeFilter.SHOW_TEXT);
      const nodes: Node[] = [...list.querySelectorAll("svg, button")];
      while (texts.nextNode()) nodes.push(texts.currentNode);
      for (const node of nodes) {
        const element = node instanceof Element ? node : node.parentElement!;
        // Only for screen readers.
        if (element.closest(".sr-only")) continue;
        const range = document.createRange();
        range.selectNode(node);
        for (const { left, right, width } of range.getClientRects()) {
          const isPadded = left >= frame.left + 12 && right <= frame.right - 6;
          if (width > 0 && !isPadded) problems.push(element.outerHTML.slice(0, 90));
        }
      }
    }
    return problems;
  });
  expect(tooClose).toEqual([]);
}

export async function expectAccessible(page: Page) {
  // A window that is still rising from a phone's edge would be measured half outside.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter(({ effect }) => effect?.getTiming().iterations !== Infinity)
        .map(({ finished }) => finished.catch(() => undefined)),
    ),
  );
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze();
  const summary = violations.map(
    ({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target.join(" ")).join(" | ")}`,
  );
  expect(summary).toEqual([]);
}
