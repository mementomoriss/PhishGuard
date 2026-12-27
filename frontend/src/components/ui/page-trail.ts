import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** The pages opened since the app was loaded, up to the one in view. */
export function createTrail() {
  const pages: string[] = [];
  return {
    /** A link was followed. */
    open(page: string) {
      if (pages.at(-1) !== page) pages.push(page);
    },
    /** The browser went back or forward. It does not say which, but back is where one came from. */
    travel(page: string) {
      if (pages.at(-1) === page) return;
      if (pages.at(-2) === page) pages.pop();
      else pages.push(page);
    },
    hasPageBehind: () => pages.length > 1,
  };
}

const trail = createTrail();

/** Belongs in one component that is on every page. */
export function usePageTrail() {
  const pathname = usePathname();
  useEffect(() => trail.open(pathname), [pathname]);
  useEffect(() => {
    // The address is already the new one.
    const travel = () => trail.travel(window.location.pathname);
    window.addEventListener("popstate", travel);
    return () => window.removeEventListener("popstate", travel);
  }, []);
}

/** Whether going back leads to a page of this app. Safari can say so only since version 26.2. */
export function hasPageBehind(): boolean {
  return "navigation" in window ? window.navigation.canGoBack : trail.hasPageBehind();
}
