/** Puts the focus at the start of the page's content, without scrolling there. */
export function focusMain() {
  document.getElementById("main")?.focus({ preventScroll: true });
}

/**
 * A `ref` for a control that disappears once it has done its work, such as Try
 * again. If it still has the focus then, the focus moves to the page's content.
 * It would be lost otherwise, and a screen reader with it.
 */
export function focusMainOnRemoval(element: HTMLElement | null) {
  if (!element) return undefined;
  return () => {
    if (element.contains(document.activeElement)) focusMain();
  };
}
