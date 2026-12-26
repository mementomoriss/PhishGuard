import type { ReactNode } from "react";
import { t } from "@/lib/texts";
import { BackLink } from "./back-link";
import { LocalTime } from "./local-time";
import { RefreshButton } from "./refresh-button";

interface PageHeaderProps {
  title: string;
  /** Left out on a phone: whoever opens a page again and again does not read it. */
  description?: ReactNode;
  /**
   * When the data on the page was read. Without data there is neither a time nor a
   * button to read it again: the message about it has a button of its own.
   */
  loadedAt?: string | null;
  /** The data is on its way. The word stands where a phone will show the time. */
  isLoading?: boolean;
  /** What only makes sense on a larger screen hides itself on a phone. */
  actions?: ReactNode;
  /** For a page below another one. Larger screens show in the sidebar where it belongs. */
  hasWayBack?: boolean;
}

/** The name of the page and what can be done with all of it. */
export function PageHeader({
  title,
  description,
  loadedAt,
  isLoading = false,
  actions,
  hasWayBack = false,
}: PageHeaderProps) {
  const updated = loadedAt && (
    <>
      {t.common.updated} <LocalTime iso={loadedAt} show="time" className="tabular-nums" />
    </>
  );
  return (
    <header className="flex items-start justify-between gap-x-6 pb-6 max-md:min-h-17 max-md:items-center max-md:gap-x-3 max-md:py-3">
      {hasWayBack && <BackLink />}
      <div className="min-w-0 max-md:flex-1">
        <h1 className="text-title font-semibold max-md:font-bold">{title}</h1>
        {description && (
          <p className="mt-0.5 max-w-measure text-muted max-md:hidden">{description}</p>
        )}
        {(updated || isLoading) && (
          <p className="text-label text-muted md:hidden">
            {updated || (
              // Screen readers hear it from the page.
              <span aria-hidden className="animate-appear">
                {t.common.loading}
              </span>
            )}
          </p>
        )}
      </div>
      {(loadedAt || actions) && (
        <div className="flex shrink-0 items-center gap-2 md:flex-wrap">
          {loadedAt && (
            <>
              <p className="text-label text-muted max-md:hidden">{updated}</p>
              <RefreshButton loadedAt={loadedAt} />
            </>
          )}
          {actions}
        </div>
      )}
    </header>
  );
}
