import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RiskRing } from "@/components/ui/risk-ring";
import { t } from "@/lib/texts";

/** What the ring of a score is made of: its circles, each with its colour and its dashes. */
function ringOf(score: number | null) {
  const html = renderToStaticMarkup(createElement(RiskRing, { score }));
  const circles = [...html.matchAll(/<circle[^>]*>/g)].map(([circle]) => ({
    color: /class="([^"]+)"/.exec(circle)?.[1],
    dashes: (/stroke-dasharray="([^"]+)"/.exec(circle)?.[1] ?? "").split(" ").map(Number),
  }));
  return { text: html.replace(/<[^>]+>/g, ""), circles };
}

/** Every second number is a line, the others are gaps. */
const segments = (dashes: number[]) =>
  dashes.filter((length, index) => index % 2 === 0 && length > 0).length;

describe("the ring around a score", () => {
  it.each([
    [0, 0],
    [1, 1],
    [30, 3],
    [35, 4],
    [70, 7],
    [100, 10],
  ])("lights the right number of its ten segments for %d", (score, lit) => {
    const { circles, text } = ringOf(score);
    const isLit = ({ color = "" }) => color !== "stroke-track";
    const count = (kind: typeof circles) =>
      kind.reduce((sum, { dashes }) => sum + segments(dashes), 0);
    expect(count(circles.filter(isLit))).toBe(lit);
    expect(count(circles.filter((circle) => !isLit(circle)))).toBe(10 - lit);
    expect(text).toBe(`${t.score.label}: ${score}`);
  });

  it("has the colour of the decision the score leads to", () => {
    const colorOf = (score: number) => ringOf(score).circles.at(-1)?.color;
    const [safe, suspicious, dangerous] = [29, 30, 70].map(colorOf);
    expect(new Set([safe, suspicious, dangerous]).size).toBe(3);
    expect(colorOf(1)).toBe(safe);
    expect(colorOf(69)).toBe(suspicious);
    expect(colorOf(100)).toBe(dangerous);
  });

  it("goes once around, however much of it is lit", () => {
    for (let score = 0; score <= 100; score += 1) {
      for (const { dashes } of ringOf(score).circles) {
        const length = dashes.reduce((sum, dash) => sum + dash, 0);
        expect(Math.abs(length - 360), `${score}`).toBeLessThan(0.1);
      }
    }
  });

  it("says that a score is missing", () => {
    const { text, circles } = ringOf(null);
    expect(text).toBe(`${t.score.label}: –${t.common.notProvided}`);
    expect(circles.map(({ color }) => color)).toEqual(["stroke-track"]);
  });
});
