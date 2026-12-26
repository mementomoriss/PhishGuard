import type { ComponentProps } from "react";
import { cx } from "@/lib/cx";

type Variant = "primary" | "secondary";

/**
 * Pressed looks like pointed at. So a mouse sees no flash and a finger gets an answer. On a
 * phone every button is filled, like in the apps people use there.
 */
const VARIANTS: Record<Variant, string> = {
  primary: "border-transparent bg-brand text-on-brand hover:bg-brand-hover active:bg-brand-hover",
  secondary: cx(
    "border-control bg-surface text-text hover:bg-hover active:bg-hover",
    "max-md:border-transparent max-md:bg-selected max-md:hover:bg-selected max-md:active:bg-track",
  ),
};

/** The same two for a button that deletes something. */
const DELETING: Record<Variant, string> = {
  primary:
    "border-transparent bg-danger text-on-danger hover:bg-danger-hover active:bg-danger-hover",
  secondary: cx(
    "border-danger-text bg-surface text-danger-text hover:bg-danger-tint active:bg-danger-tint",
    "max-md:border-transparent max-md:bg-danger-tint",
  ),
};

/** Whatever its colour, it gives way under the finger. */
export const PRESSED_ON_PHONE = "max-md:transition max-md:not-aria-disabled:active:scale-97";

/**
 * A button on a phone is 36px high, but a finger needs 44px. So it also takes what is pressed
 * up to 4px next to it, and one more because the border does not count.
 */
export const REACH_ON_PHONE = "max-md:relative max-md:after:absolute max-md:after:-inset-1.25";

/** For a button that stands alone in a corner of a phone's page or window. */
export const ROUND_ON_PHONE =
  "max-md:size-control max-md:rounded-full max-md:bg-selected max-md:text-text max-md:active:bg-track";

const SHAPE = cx(
  "inline-flex min-h-control items-center justify-center gap-2 rounded-control border px-3.5",
  "font-medium whitespace-nowrap transition-colors select-none max-md:font-semibold",
  "tiny:text-center tiny:whitespace-normal",
  PRESSED_ON_PHONE,
  REACH_ON_PHONE,
  "aria-disabled:cursor-default aria-disabled:opacity-60",
);

/** Also used on links that look like buttons. */
export function buttonClass(variant: Variant = "secondary", className?: string): string {
  return cx(SHAPE, VARIANTS[variant], className);
}

interface ButtonProps extends ComponentProps<"button"> {
  variant?: Variant;
  /** Red, for what cannot be brought back. */
  isDeleting?: boolean;
}

export function Button({
  variant = "secondary",
  isDeleting = false,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  const look = isDeleting ? DELETING[variant] : VARIANTS[variant];
  return <button type={type} className={cx(SHAPE, look, className)} {...props} />;
}

interface IconButtonProps extends Omit<ComponentProps<"button">, "aria-label" | "children"> {
  label: string;
  children: React.ReactNode;
}

/** A square button whose meaning is carried by its label, not only by an icon. */
export function IconButton({ label, className, children, ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex size-control shrink-0 items-center justify-center rounded-control text-muted",
        "transition-colors hover:bg-selected hover:text-text active:bg-selected",
        REACH_ON_PHONE,
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
