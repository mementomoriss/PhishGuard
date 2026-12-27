"use client";

import { useEffect } from "react";

/**
 * Tells globals.css whether the focus last moved by pointer or by keyboard. Browsers
 * treat a clicked field or list like one reached by keyboard, so without this its
 * frame would turn dark all at once when it is clicked.
 */
export function FocusMode() {
  useEffect(() => {
    const root = document.documentElement;
    const listeners = new AbortController();
    const options = { capture: true, passive: true, signal: listeners.signal };
    document.addEventListener(
      "pointerdown",
      () => {
        root.dataset.focusBy = "pointer";
      },
      options,
    );
    document.addEventListener(
      "keydown",
      (event) => {
        // Only this key moves the focus. Typing in a clicked field changes nothing.
        if (event.key === "Tab") delete root.dataset.focusBy;
      },
      options,
    );
    return () => listeners.abort();
  }, []);
  return null;
}
