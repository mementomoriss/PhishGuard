"use client";

import { Check, Copy, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cx } from "@/lib/cx";
import { t } from "@/lib/texts";
import { IconButton } from "./button";

type CopyState = "idle" | "copied" | "failed";

const MARKS = {
  idle: { icon: Copy, color: undefined },
  // The darker tones, because the pointer is on the button and shades it.
  copied: { icon: Check, color: "text-deliver-text" },
  failed: { icon: X, color: "text-tag-text" },
};

/** For a table cell: it takes the height of one line, so its icon sits next to the text. */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const [state, setState] = useState<CopyState>("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  const { icon: Icon, color } = MARKS[state];
  return (
    <>
      <IconButton
        label={label}
        onClick={copy}
        className="my-[calc((var(--text-body--line-height)-var(--control-height))/2)]"
      >
        <Icon aria-hidden className={cx("size-4 max-md:size-4.5", color)} />
      </IconButton>
      <span role="status" className="sr-only">
        {state === "copied" && t.common.copied}
        {state === "failed" && t.common.copyFailed}
      </span>
    </>
  );
}
