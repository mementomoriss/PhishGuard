import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  /** A heading where it stands for the whole content of the page. */
  as?: "h2" | "p";
}

export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
  as: Title = "p",
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-1 py-16 text-center max-md:py-10">
      <span className="mb-2 max-md:mb-3 max-md:grid max-md:size-16 max-md:place-items-center max-md:rounded-full max-md:bg-selected">
        <Icon
          aria-hidden
          className="size-6 text-faint max-md:size-7 max-md:text-muted"
          strokeWidth={1.75}
        />
      </span>
      <Title className="font-semibold max-md:text-section max-md:font-bold">{title}</Title>
      {children && <div className="max-w-prose text-muted">{children}</div>}
      {action && (
        <div className="mt-4 max-md:mt-5 max-md:w-full max-md:*:min-h-11 max-md:*:w-full">
          {action}
        </div>
      )}
    </div>
  );
}
