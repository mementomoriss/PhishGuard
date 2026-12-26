import { cx } from "@/lib/cx";

interface SkeletonProps {
  className: string;
  isRound?: boolean;
}

/**
 * Placeholder of about the size of what will replace it, so little moves when the
 * data arrives. The parent fades in after 320 ms, so a fast answer never shows it.
 */
export function Skeleton({ className, isRound = false }: SkeletonProps) {
  return (
    <span
      aria-hidden
      className={cx(
        "block animate-pulse bg-selected",
        isRound ? "rounded-full" : "rounded-chip",
        className,
      )}
    />
  );
}
