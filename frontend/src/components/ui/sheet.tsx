"use client";

import { X } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { t } from "@/lib/texts";
import { IconButton, ROUND_ON_PHONE } from "./button";
import { ignoreSecondTap } from "./second-tap";

/**
 * The shape of every window: at the bottom edge of a phone, where the thumb is, and in
 * the middle of a larger screen. The space inside belongs to the content.
 */
export const SHEET_SHAPE = cx(
  "m-auto max-h-[calc(100dvh-2rem)] w-[min(30rem,calc(100vw-2rem))] animate-open overflow-y-auto overscroll-contain rounded-panel bg-raised text-text shadow-overlay",
  "max-md:mr-safe-right max-md:mb-0 max-md:ml-safe-left max-md:max-h-[85dvh] max-md:short:max-h-[calc(100dvh-0.5rem)] max-md:w-auto max-md:max-w-none max-md:animate-rise max-md:rounded-t-sheet max-md:rounded-b-none",
);

interface SheetProps extends Omit<ComponentProps<"dialog">, "title" | "className"> {
  title: ReactNode;
}

/**
 * A window that can be left at any time: with its button, with Escape, or by pressing
 * next to it. The native modal dialog keeps the focus inside.
 */
export function Sheet({ title, children, onClose, ...props }: SheetProps) {
  const titleId = useId();
  return (
    <dialog
      aria-labelledby={titleId}
      onClick={(event) => {
        // A click on the backdrop reaches the dialog element itself.
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      onClose={(event) => {
        ignoreSecondTap(document.body);
        onClose?.(event);
      }}
      className={SHEET_SHAPE}
      {...props}
    >
      <div className="flex flex-col gap-4 p-4 pb-[calc(var(--spacing-safe-bottom)+1rem)] max-md:gap-3">
        <div className="flex items-start gap-3">
          <h2
            id={titleId}
            className="min-w-0 flex-1 self-center text-section font-semibold max-md:font-bold"
          >
            {title}
          </h2>
          <IconButton
            label={t.common.close}
            onClick={(event) => event.currentTarget.closest("dialog")?.close()}
            className={cx("-my-1.5 -mr-2 max-md:m-0", ROUND_ON_PHONE)}
          >
            <X aria-hidden className="size-5" />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  );
}
