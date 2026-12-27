"use client";

import { usePathname } from "next/navigation";
import { analysisHref } from "@/features/analysis/analysis-link";
import { useAnalysisState } from "@/features/analysis/analysis-store";
import { t } from "@/lib/texts";

const WORKSPACE = "/analysis";

/** Amber for what needs attention. */
export const ACTIVITY_COLOR = {
  running: "text-accent",
  ready: "text-accent",
  failed: "text-tag-text",
} as const;

/**
 * What the shell says about an analysis while the user is somewhere else, and
 * where that leads. Null when there is nothing to say, or when the page itself
 * already says it.
 */
export function useAnalysisActivity() {
  const { job } = useAnalysisState();
  const pathname = usePathname();
  switch (job.status) {
    case "running":
      return pathname === WORKSPACE ? null : ({ state: "running", href: WORKSPACE } as const);
    case "finished": {
      const href = analysisHref(job.id);
      return pathname === WORKSPACE || pathname === href
        ? null
        : ({ state: "ready", href } as const);
    }
    case "failed":
      return pathname === WORKSPACE || job.isSeen
        ? null
        : ({ state: "failed", href: WORKSPACE } as const);
    default:
      return null;
  }
}

/** Always on the page, because a screen reader only announces what changes inside. */
export function AnalysisAnnouncement() {
  const state = useAnalysisActivity()?.state;
  return (
    <p role="status" className="sr-only">
      {(state === "ready" || state === "failed") && t.nav.activityStatus[state]}
    </p>
  );
}
