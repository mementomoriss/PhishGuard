import { describe, expect, it } from "vitest";
import { createTrail } from "@/components/ui/page-trail";

/** Follows links (">") and goes back or forward ("~") through the pages of the app. */
function walk(...steps: string[]) {
  const trail = createTrail();
  for (const step of steps) {
    const page = step.slice(1);
    if (step.startsWith(">")) trail.open(page);
    else trail.travel(page);
  }
  return trail.hasPageBehind();
}

describe("what a browser without the Navigation API has behind a page", () => {
  it.each([
    ["nothing after the address was opened directly", false, [">/analysis/7"]],
    ["nothing after a filter has changed", false, [">/quarantine", ">/quarantine", "~/quarantine"]],
    ["the list an email was opened from", true, [">/quarantine", ">/analysis/7"]],
    ["nothing after going back", false, [">/quarantine", ">/analysis/7", "~/quarantine"]],
    [
      "the list after going back and forward",
      true,
      [">/quarantine", ">/analysis/7", "~/quarantine", "~/analysis/7"],
    ],
    [
      "the list, although the same email was open before it",
      true,
      [">/analysis/7", ">/quarantine", ">/analysis/7"],
    ],
    [
      "nothing after going back to the email that was opened directly",
      false,
      [">/analysis/7", ">/quarantine", "~/analysis/7"],
    ],
  ])("%s", (_, expected, steps) => {
    expect(walk(...steps)).toBe(expected);
  });
});
