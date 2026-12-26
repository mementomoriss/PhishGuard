import { useEffect, useRef } from "react";

/**
 * For something that takes the place of what the user was just working with: it
 * takes the focus as well, so keyboard and screen reader users are there too.
 * The element needs `tabIndex={-1}`.
 */
export function useFocusOnMount<Element extends HTMLElement>() {
  const element = useRef<Element>(null);
  useEffect(() => element.current?.focus({ preventScroll: true }), []);
  return element;
}
