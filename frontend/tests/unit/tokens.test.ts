import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8");
type Oklch = [lightness: number, chroma: number, hue: number];

/** Every `--color-x: light-dark(oklch(…), oklch(…))` in the theme. */
const tokens = new Map(
  [...css.matchAll(/--color-([\w-]+): light-dark\(oklch\(([^)]+)\), oklch\(([^)]+)\)\)/g)].map(
    ([, name = "", light = "", dark = ""]) => [
      name,
      [light, dark].map(
        (value) =>
          value
            .split(/[\s/]+/)
            .slice(0, 3)
            .map(Number) as Oklch,
      ),
    ],
  ),
);

/** WCAG relative luminance of an OKLCH colour. */
function luminance([l, c, h]: Oklch): number {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const channels = [
    4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
    -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
    -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short,
  ].map((value) => Math.min(1, Math.max(0, value)));
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}

function contrast(first: string, second: string, theme: 0 | 1): number {
  const [a, b] = [first, second].map((name) => {
    const color = tokens.get(name)?.[theme];
    if (!color) throw new Error(`--color-${name} is not in globals.css`);
    return luminance(color);
  }) as [number, number];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const TEXT = 4.5;
const MARK = 3;
const decisions = ["deliver", "tag", "quarantine"];
const pairs: [foreground: string, background: string, minimum: number][] = [
  ...["surface", "canvas", "raised", "hover", "selected"].flatMap(
    (background): [string, string, number][] => [
      ["text", background, TEXT],
      ["muted", background, TEXT],
    ],
  ),
  ...["surface", "canvas", "raised", "hover", "selected"].map(
    (background): [string, string, number] => ["accent", background, TEXT],
  ),
  ["on-brand", "brand", TEXT],
  ["on-brand", "brand-hover", TEXT],
  ["brand", "surface", MARK],
  ["control", "surface", MARK],
  ["control", "canvas", MARK],
  ...decisions.flatMap((name): [string, string, number][] => [
    [`${name}-text`, `${name}-tint`, TEXT],
    [`${name}-text`, "surface", TEXT],
    [`${name}-text`, "hover", TEXT],
    [name, "surface", MARK],
    [name, "raised", MARK],
    // The totals and the verdict on a phone.
    ["text", `${name}-tint`, TEXT],
    [name, `${name}-tint`, MARK],
  ]),
  // The state of the API, in the menu. On a phone a problem has a line of its own.
  ["deliver", "canvas", MARK],
  ["tag", "canvas", MARK],
  ["muted", "tag-tint", TEXT],
  // After copying, on a button that the pointer shades.
  ["deliver-text", "selected", TEXT],
  ...["canvas", "hover", "selected"].map((background): [string, string, number] => [
    "tag-text",
    background,
    TEXT,
  ]),
  ["on-danger", "danger", TEXT],
  ["on-danger", "danger-hover", TEXT],
  ["danger", "raised", MARK],
  ["danger-text", "surface", TEXT],
  ["danger-text", "danger-tint", TEXT],
  // On a phone the chosen filter, and a button under the finger.
  ["surface", "text", TEXT],
  ["text", "track", TEXT],
];

describe.each([
  ["light", 0],
  ["dark", 1],
] as const)("%s theme", (_, theme) => {
  it.each(pairs)("%s on %s reaches %s:1", (foreground, background, minimum) => {
    expect(contrast(foreground, background, theme)).toBeGreaterThanOrEqual(minimum);
  });
});
