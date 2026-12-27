import type { ComponentProps, ReactNode } from "react";
import { cx } from "@/lib/cx";

interface TableProps {
  caption: string;
  className?: string;
  children: ReactNode;
}

/**
 * A framed table; on a phone it reaches from edge to edge. Its cells ask how wide the
 * frame is, not the window: the `@max-table-*:hidden` ones go, and the first cell shows
 * what they said.
 */
export function Table({ caption, className, children }: TableProps) {
  return (
    <div
      className={cx(
        "phone-edge @container overflow-hidden rounded-panel border border-line max-md:rounded-none max-md:border-x-0",
        className,
      )}
    >
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

/**
 * Widths for the columns that hold short text. They follow the frame, not the rows
 * in it, so nothing moves sideways when a filter shows other rows. The column
 * without a width gets the rest.
 */
export const COLUMN = {
  date: "w-[max(10.5rem,19cqi)]",
  score: "w-[max(8.5rem,14cqi)]",
  decision: "w-[max(8.75rem,13cqi)]",
} as const;

/** Goes with the columns: the one that is left on a phone needs no name. */
export function TableHead({ children }: { children: ReactNode }) {
  return (
    <thead className="bg-canvas @max-table-sm:hidden">
      <tr className="border-b border-line">{children}</tr>
    </thead>
  );
}

/**
 * As tall as its text needs. Its cells stand in the middle; `align-top` on the row
 * suits a table whose cells differ much in height.
 */
export function Row({ className, ...props }: ComponentProps<"tr">) {
  return <tr className={cx("border-b border-line last:border-b-0", className)} {...props} />;
}

export function HeadCell({ className, ...props }: ComponentProps<"th">) {
  return (
    <th
      scope="col"
      className={cx("px-cell py-2 align-bottom text-label font-medium text-muted", className)}
      {...props}
    />
  );
}

export function RowHeadCell({ className, ...props }: ComponentProps<"th">) {
  return <th scope="row" className={cx("px-cell py-3 font-normal", className)} {...props} />;
}

export function Cell({ className, ...props }: ComponentProps<"td">) {
  return <td className={cx("px-cell py-3", className)} {...props} />;
}
