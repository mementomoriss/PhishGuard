import { useCallback, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ignoreSecondTap } from "./second-tap";

interface LimitMemory {
  recall: () => number | null;
  remember: (limit: number) => void;
}

/**
 * Keeps how far a list was opened while the tab is open, for a look at one of
 * its emails and back. Created next to the list, outside the component.
 */
export function createLimitMemory(): LimitMemory {
  let limit: number | null = null;
  return {
    recall: () => limit,
    // Only for event handlers: on the server this is shared by all visitors.
    remember(next) {
      limit = next;
    },
  };
}

/** Long lists start short and grow on request, so the page stays quick. */
export function useShowMore<Item>(items: readonly Item[], step: number, memory?: LimitMemory) {
  const [limit, setLimit] = useState(() => memory?.recall() ?? step);
  const remaining = Math.max(0, items.length - limit);

  /** Belongs on every element with one child for each item: a phone's list and the <tbody>. */
  const lists = useRef(new Set<HTMLElement>());
  const listRef = useCallback((list: HTMLElement | null) => {
    if (!list) return undefined;
    const known = lists.current;
    known.add(list);
    return () => {
      known.delete(list);
    };
  }, []);

  function showMore() {
    const next = limit + step;
    memory?.remember(next);
    flushSync(() => setLimit(next));
    // What is new stands where the button was.
    for (const list of lists.current) ignoreSecondTap(list);
    // After the last step the button is gone, so the focus moves to what is new. Of
    // two lists the hidden one cannot take it.
    if (remaining > step) return;
    for (const list of lists.current) {
      list.children[limit]?.querySelector<HTMLElement>("a, button")?.focus();
    }
  }

  return { visible: items.slice(0, limit), remaining, showMore, listRef };
}
