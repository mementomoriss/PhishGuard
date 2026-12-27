/**
 * Keeps the second tap of a double tap from pressing what has just come under the finger.
 * What appears as a whole does the same in CSS, with `animate-open`.
 */
export function ignoreSecondTap(element: HTMLElement) {
  element.animate({ pointerEvents: ["none", "none"] }, 400);
}
