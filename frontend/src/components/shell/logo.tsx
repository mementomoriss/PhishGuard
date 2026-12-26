"use client";

import { cx } from "@/lib/cx";

/**
 * "PG", drawn on one grid: every stroke is 8 of the 40 units high, every curve is
 * part of a circle. The ring of the G is the risk scale of the app, in its colours
 * and proportions: 30 parts deliver, 40 review, 30 quarantine. src/app/icon.svg
 * is the same drawing for the browser tab.
 *
 * A client component: React sends server markup in pieces, and one that starts inside an
 * <svg> gets an inline style, which the Content-Security-Policy blocks.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    // Not clipped: between two pixels the browser would shave the edge of the G.
    <svg
      viewBox="0 0 69 40"
      aria-hidden
      className={cx("aspect-[69/40] shrink-0 overflow-visible", className)}
    >
      <path
        className="fill-logo-blue"
        fillRule="evenodd"
        d="M0 0H13A13 13 0 0 1 13 26H8V40H0ZM8 8V18H13A5 5 0 0 0 13 8Z"
      />
      {/* Runs on under its neighbours, so no background shines through the seams. */}
      <path
        className="fill-logo-amber"
        d="M34.98,5.74A20 20 0 0 0 47.43,39.94L48.06,31.96A12 12 0 0 1 40.59,11.44Z"
      />
      <path
        className="fill-logo-green"
        d="M64.32,7.14A20 20 0 0 0 34.61,6.11L40.37,11.66A12 12 0 0 1 58.19,12.29Z"
      />
      <path
        className="fill-logo-red"
        d="M46.91,39.89A20 20 0 0 0 68.71,23.4L60.51,23.4A12 12 0 0 1 47.75,31.93Z"
      />
      <path className="fill-logo-blue" d="M48.5 16H68.6A20 20 0 0 1 68.6 24H48.5Z" />
    </svg>
  );
}
