"use client";

import { Search, X } from "lucide-react";
import { useEffect, useEffectEvent, useId, useRef } from "react";

interface SearchFieldProps {
  label: string;
  clearLabel: string;
  value: string;
  onChange: (value: string) => void;
}

/** The label stands above the field, and on a phone in it, as long as there is room. */
export function SearchField({ label, clearLabel, value, onChange }: SearchFieldProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);

  // React does not hear of text typed while the page was still loading.
  const adoptTypedText = useEffectEvent(() => {
    if (input.current?.value) onChange(input.current.value);
  });
  useEffect(() => adoptTypedText(), []);

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block pb-1 text-label text-muted max-md:not-tiny:sr-only">
        {label}
      </label>
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted max-md:left-3.5 max-md:size-4.5"
        />
        <input
          ref={input}
          id={id}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            // The list has changed with every letter. Now a keyboard on the screen makes
            // room for it. Any other one can go on typing.
            const isOnScreen = window.matchMedia("(pointer: coarse)").matches;
            if (event.key === "Enter" && isOnScreen) event.currentTarget.blur();
          }}
          // The browser's own clear button has no name in our language and no focus.
          className="h-control w-full appearance-none rounded-control border border-control bg-surface pr-11 pl-9 placeholder:text-muted placeholder:opacity-100 max-md:h-10 max-md:rounded-full max-md:border-transparent max-md:bg-selected max-md:pl-10 max-md:placeholder:text-body md:placeholder:text-transparent tiny:placeholder:text-transparent [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            aria-label={clearLabel}
            title={clearLabel}
            onClick={() => {
              onChange("");
              input.current?.focus();
            }}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-control text-muted transition-colors hover:text-text"
          >
            <X aria-hidden className="size-4 max-md:size-4.5" />
          </button>
        )}
      </div>
    </div>
  );
}
