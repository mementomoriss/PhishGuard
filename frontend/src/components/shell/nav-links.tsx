"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/cx";
import { t } from "@/lib/texts";
import { ACTIVITY_COLOR, useAnalysisActivity } from "./analysis-activity";
import { currentState, NAV_ITEMS } from "./nav-items";

/**
 * Icons with a label below them in a tablet's rail, a full line for each in a desktop's
 * sidebar. How an analysis goes stands next to its name in the sidebar. In the rail it
 * takes the place of the name, so the items below stay where they are.
 */
export function NavLinks() {
  const pathname = usePathname();
  const activity = useAnalysisActivity();

  return (
    <nav aria-label={t.nav.label}>
      <ul className="flex flex-col gap-0.5">
        {NAV_ITEMS.map(({ id, href, icon: Icon }) => {
          const current = currentState(pathname, href);
          const news = id === "analysis" ? activity : null;

          return (
            <li key={id}>
              <Link
                href={news?.href ?? href}
                aria-current={current}
                className={cx(
                  "flex min-h-control items-center gap-2.5 rounded-control px-2.5 font-medium transition-colors",
                  "max-xl:min-h-14 max-xl:flex-col max-xl:justify-center max-xl:gap-1 max-xl:px-1 max-xl:py-2 max-xl:text-center max-xl:text-caption",
                  current
                    ? "bg-selected text-text"
                    : "text-muted hover:bg-hover hover:text-text active:bg-hover",
                )}
              >
                <Icon aria-hidden className="size-4.5 shrink-0" strokeWidth={current ? 2.25 : 2} />
                {id === "analysis" ? (
                  <>
                    <span className={cx("xl:hidden", news && "sr-only")}>
                      {t.nav.analysisShort}
                    </span>
                    <span className="max-xl:hidden">{t.nav.analysis}</span>
                  </>
                ) : (
                  t.nav[id]
                )}
                {news && (
                  <span
                    className={cx(
                      "text-caption whitespace-nowrap xl:ml-auto xl:font-normal",
                      ACTIVITY_COLOR[news.state],
                    )}
                  >
                    {t.nav.activity[news.state]}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
