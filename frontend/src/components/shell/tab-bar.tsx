"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePageTrail } from "@/components/ui/page-trail";
import { cx } from "@/lib/cx";
import { t } from "@/lib/texts";
import { ACTIVITY_COLOR, useAnalysisActivity } from "./analysis-activity";
import { ConnectionLine } from "./backend-status";
import { currentState, NAV_ITEMS, scrollToStart } from "./nav-items";

/**
 * The pages at the bottom edge of a phone, where the thumb is. While the user is on
 * another page, the tab of the analysis says how it goes and leads to its result.
 */
export function TabBar() {
  const pathname = usePathname();
  const activity = useAnalysisActivity();
  // For the way back next to the name of a page.
  usePageTrail();

  return (
    <div className="fixed inset-x-0 bottom-0 z-sticky border-t border-line bg-surface pb-safe-bottom md:hidden low:static">
      <ConnectionLine />
      <nav aria-label={t.nav.label}>
        <ul className="grid grid-cols-4 tiny:grid-cols-2">
          {NAV_ITEMS.map(({ id, href, icon: Icon }) => {
            const current = currentState(pathname, href);
            const news = id === "analysis" ? activity : null;
            const label = id === "analysis" ? t.nav.analysisShort : t.nav[id];

            return (
              <li key={id}>
                <Link
                  href={news?.href ?? href}
                  aria-current={current}
                  onNavigate={current === "page" ? scrollToStart : undefined}
                  className={cx(
                    "group/tab relative flex min-h-tabbar flex-col items-center justify-center gap-0.5 text-center text-tab transition-colors",
                    "focus-visible:-outline-offset-2 short:flex-row short:gap-1.5 tiny:min-h-10",
                    // The line says where one is, not only the colour.
                    current
                      ? "font-semibold before:absolute before:inset-x-4 before:-top-px before:h-0.5 before:bg-text"
                      : "font-medium",
                    news ? ACTIVITY_COLOR[news.state] : current ? "text-text" : "text-muted",
                  )}
                >
                  <Icon
                    aria-hidden
                    className="size-6 shrink-0 transition-transform group-active/tab:scale-90 tiny:hidden"
                    strokeWidth={current ? 2.25 : 1.75}
                  />
                  <span>
                    {news ? (
                      <>
                        <span className="sr-only">{label}: </span>
                        {t.nav.activity[news.state]}
                      </>
                    ) : (
                      label
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
