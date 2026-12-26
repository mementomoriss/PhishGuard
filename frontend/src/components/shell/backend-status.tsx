"use client";

import { CircleCheck, CircleDashed, Unplug, type LucideIcon } from "lucide-react";
import { useBackendStatus, type Status } from "@/components/backend-status-provider";
import { cx } from "@/lib/cx";
import { t } from "@/lib/texts";

const MARKS: Record<Status, { icon: LucideIcon; color: string }> = {
  checking: { icon: CircleDashed, color: "text-muted" },
  online: { icon: CircleCheck, color: "text-deliver" },
  offline: { icon: Unplug, color: "text-tag" },
  not_configured: { icon: Unplug, color: "text-tag" },
};

/** Icon and words. The colour only repeats what they already say. */
export function BackendStatus({ compact = false }: { compact?: boolean }) {
  const status = useBackendStatus();
  const { icon: Icon, color } = MARKS[status];
  return (
    <p
      className={cx(
        "flex items-center text-muted",
        compact ? "flex-col gap-1 text-center text-caption" : "gap-2 text-label",
      )}
    >
      <Icon aria-hidden className={cx("size-4 shrink-0", color)} />
      <span role="status">
        {compact ? (
          <>
            <span className="sr-only">{t.apiStatus[status]}</span>
            <span aria-hidden>{t.apiStatus.short[status]}</span>
          </>
        ) : (
          t.apiStatus[status]
        )}
      </span>
    </p>
  );
}

/**
 * Above a phone's tabs, and only while there is a problem. It lies over the page, so
 * nothing moves when it comes or goes; globals.css makes room for it at the page's end.
 */
export function ConnectionLine() {
  const status = useBackendStatus();
  const isDown = status === "offline" || status === "not_configured";
  return (
    // Never taken away: a screen reader announces only what changes inside.
    <div
      data-connection-problem={isDown || undefined}
      className={
        isDown
          ? "flex min-h-8 items-center justify-center border-b border-line bg-tag-tint px-gutter"
          : "sr-only"
      }
    >
      <BackendStatus />
    </div>
  );
}
