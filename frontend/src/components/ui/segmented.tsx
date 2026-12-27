"use client";

import { useId, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { PRESSED_ON_PHONE } from "./button";

export interface SegmentedOption<Value extends string> {
  value: Value;
  label: ReactNode;
}

interface SegmentedProps<Value extends string> {
  legend: string;
  options: readonly SegmentedOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  /** Show the legend above the options instead of to screen readers only. */
  showLegend?: boolean;
  /** Share the width equally. */
  stretch?: boolean;
}

/**
 * A choice between a few options: native radio buttons, so arrow keys work. On a phone each
 * option is a pill of its own, and together they are as wide as the screen.
 */
export function Segmented<Value extends string>({
  legend,
  options,
  value,
  onChange,
  showLegend = false,
  stretch = false,
}: SegmentedProps<Value>) {
  const name = useId();
  return (
    <fieldset className="min-w-0 max-md:w-full">
      <legend className={showLegend ? "pb-1.5 text-label text-muted max-md:pb-2" : "sr-only"}>
        {legend}
      </legend>
      <div
        className={cx(
          "flex flex-wrap gap-0.5 rounded-control border border-line bg-canvas p-0.5",
          "max-md:w-full max-md:flex-nowrap max-md:gap-2 max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:p-0",
          // Where they do not fit in one line, they stand two by two.
          "tiny:grid tiny:grid-cols-2 tiny:gap-y-3",
          stretch ? "w-full" : "w-fit",
        )}
      >
        {options.map((option) => (
          <label
            key={option.value}
            className={cx(
              "inline-flex min-h-[calc(var(--control-height)-6px)] items-center justify-center gap-1.5 rounded-chip border border-transparent px-2.5",
              "text-label font-medium whitespace-nowrap text-muted transition-colors hover:text-text",
              "has-checked:border-line has-checked:bg-raised has-checked:text-text",
              "max-md:min-h-8 max-md:flex-auto max-md:rounded-full max-md:bg-selected max-md:px-1 max-md:text-text",
              "max-md:has-checked:border-transparent max-md:has-checked:bg-text max-md:has-checked:text-surface",
              PRESSED_ON_PHONE,
              // 32px are seen, and a finger gets 44px. It is counted from inside the border.
              "max-md:relative max-md:after:absolute max-md:after:-inset-x-1.25 max-md:after:-inset-y-1.75",
              "has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-text max-md:has-focus-visible:outline-offset-2",
              stretch && "flex-1",
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
