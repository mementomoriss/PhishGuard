"use client";

import { Check, ChevronDown } from "lucide-react";
import { useId, useRef } from "react";
import { cx } from "@/lib/cx";
import { buttonClass } from "./button";
import { Sheet } from "./sheet";

interface SelectProps<Value extends string> {
  label: string;
  value: Value;
  options: readonly { value: Value; label: string }[];
  onChange: (value: Value) => void;
  disabled?: boolean;
}

/**
 * On a larger screen the native control, which works with every keyboard. On a phone the
 * options come from the lower edge: the list a browser draws there can be wider than the
 * screen, and its lines are too low for a finger. The label is only spoken there, because
 * every option says what it is about.
 */
export function Select<Value extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: SelectProps<Value>) {
  const id = useId();
  const sheet = useRef<HTMLDialogElement>(null);
  const chosen = useRef<HTMLButtonElement>(null);
  return (
    <div className="min-w-0">
      <div className="max-md:hidden">
        <label htmlFor={id} className="block pb-1 text-label text-muted">
          {label}
        </label>
        <div className="relative">
          <select
            id={id}
            value={value}
            disabled={disabled}
            onChange={(event) => {
              const next = options.find((option) => option.value === event.target.value);
              if (next) onChange(next.value);
            }}
            className="h-control w-full appearance-none rounded-control border border-control bg-surface pr-9 pl-3 transition-colors hover:bg-hover disabled:opacity-60"
          >
            {options.map((option) => (
              <option key={option.value} value={option.value} className="bg-raised text-text">
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted"
          />
        </div>
      </div>

      <button
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        onClick={(event) => {
          // The window gives the focus back to what had it. Safari does not focus a pressed button.
          event.currentTarget.focus();
          sheet.current?.showModal();
          chosen.current?.focus();
        }}
        className={buttonClass(
          "secondary",
          "w-full pr-2.5 pl-3 text-label disabled:opacity-60 max-md:rounded-full md:hidden",
        )}
      >
        <span className="sr-only">{label}: </span>
        <span className="min-w-0 flex-1 truncate text-left">
          {options.find((option) => option.value === value)?.label}
        </span>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-muted" />
      </button>
      <Sheet ref={sheet} title={label}>
        <ul className="-mx-4">
          {options.map((option) => {
            const isChosen = option.value === value;
            return (
              <li key={option.value}>
                <button
                  ref={isChosen ? chosen : undefined}
                  type="button"
                  aria-current={isChosen || undefined}
                  onClick={() => {
                    onChange(option.value);
                    sheet.current?.close();
                  }}
                  className={cx(
                    "flex min-h-12 w-full items-center justify-between gap-3 px-4 text-left transition-colors focus-visible:-outline-offset-2 active:bg-selected",
                    isChosen && "font-semibold",
                  )}
                >
                  {option.label}
                  {isChosen && <Check aria-hidden className="size-5 shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>
      </Sheet>
    </div>
  );
}
