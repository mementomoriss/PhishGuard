import { CircleAlert, Info } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

/**
 * `note` states the scope of what follows and stays quiet. `info` explains why
 * something expected is absent. `error` reports a failure and interrupts a
 * screen reader.
 */
type Tone = "note" | "info" | "error";

const FRAMES: Record<Tone, string> = {
  note: "",
  info: "rounded-panel border border-line bg-canvas px-4 py-3",
  error: "rounded-panel border border-control bg-surface px-4 py-3",
};

interface NoticeProps {
  title?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  tone?: Tone;
}

/**
 * A message in the flow of the page. A problem gets an amber sign and not a red
 * one: red says that an email is dangerous or that something will be deleted.
 */
export function Notice({ title, children, action, tone = "info" }: NoticeProps) {
  const isError = tone === "error";
  const Icon = isError ? CircleAlert : Info;
  return (
    <div
      role={isError ? "alert" : undefined}
      className={cx("flex flex-wrap items-start gap-3", FRAMES[tone])}
    >
      <Icon
        aria-hidden
        className={cx(
          "mt-0.5 size-4.5 shrink-0 max-md:mt-0 max-md:size-5",
          isError ? "text-tag" : "text-muted",
        )}
      />
      <div className="max-w-measure min-w-0 flex-1 basis-60">
        {title && <p className="font-semibold">{title}</p>}
        <div className="text-pretty text-muted">{children}</div>
      </div>
      {action && <div className="ml-auto max-sm:ml-8">{action}</div>}
    </div>
  );
}
