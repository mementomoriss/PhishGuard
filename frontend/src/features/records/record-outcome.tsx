"use client";

import { Check, X } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import { focusMain } from "@/components/ui/focus-main";
import { RichText } from "@/components/ui/rich-text";
import { UntrustedText } from "@/components/ui/untrusted-text";
import { useFocusOnMount } from "@/components/ui/use-focus-on-mount";
import { t } from "@/lib/texts";
import type { RecordChange } from "./record-dialog";

interface RecordOutcomeProps {
  change: RecordChange;
  onDismiss: () => void;
}

/**
 * Says what was done to a record that has just left the list. It takes the focus
 * from the missing row and stays in view however far the list is scrolled: at the top,
 * and on a phone above the tabs, where it covers the list instead of moving it.
 */
export function RecordOutcome({ change: { action, email }, onDismiss }: RecordOutcomeProps) {
  const message = useFocusOnMount<HTMLDivElement>();
  return (
    <div
      ref={message}
      tabIndex={-1}
      // globals.css keeps the focused row clear of it.
      data-sticky-message
      className="z-sticky flex items-start gap-3 rounded-panel bg-raised py-3 pr-2 pl-4 shadow-overlay max-md:fixed max-md:max-h-[calc(100dvh-var(--spacing-bottombar)-1rem)] max-md:overflow-y-auto max-md:right-[calc(var(--spacing-safe-right)+0.5rem)] max-md:bottom-[calc(var(--spacing-bottombar)+0.5rem)] max-md:left-[calc(var(--spacing-safe-left)+0.5rem)] md:sticky md:top-2 low:static tiny:flex-wrap"
    >
      <Check
        aria-hidden
        className="mt-0.5 size-4.5 shrink-0 text-deliver max-md:mt-0 max-md:size-5 tiny:hidden"
      />
      <p className="min-w-0 flex-1 tiny:basis-full">
        <RichText
          template={t.record[action].done}
          values={{
            subject: email.subject ? (
              // Short, because a tall message would hide the focused control below it.
              <UntrustedText value={email.subject} maxLength={40} className="font-medium" />
            ) : (
              t.record.withoutSubject
            ),
          }}
        />
      </p>
      <IconButton
        label={t.record.dismiss}
        onClick={() => {
          // Not left to the button: in Safari a click focuses the message around it.
          focusMain();
          onDismiss();
        }}
        className="-my-1.5 max-md:-my-2"
      >
        <X aria-hidden className="size-4 max-md:size-4.5" />
      </IconButton>
    </div>
  );
}
