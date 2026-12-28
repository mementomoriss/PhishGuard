"use client";

import { Settings } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { IconButton } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { t } from "@/lib/texts";
import { SignOut } from "./sign-out";
import { BackendStatus } from "./backend-status";
import { PreferenceControls } from "./preference-controls";

const SHEET_ID = "settings";

/** At the end of a phone's top bar. Larger screens show the same things in the sidebar. */
export function SettingsButton() {
  return (
    <IconButton
      label={t.preferences.settings}
      aria-haspopup="dialog"
      onClick={(event) => {
        // The window gives the focus back to what had it. Safari does not focus a pressed button.
        event.currentTarget.focus();
        document.querySelector<HTMLDialogElement>(`dialog#${SHEET_ID}`)?.showModal();
      }}
      className="max-md:rounded-full max-md:text-text"
    >
      <Settings aria-hidden className="size-6" />
    </IconButton>
  );
}

/**
 * Not in the bar: a phone turned on its side can be wide enough for the sidebar. The bar is
 * hidden then, and an open window in it would block the page without being seen.
 */
export function SettingsSheet() {
  const pathname = usePathname();
  const sheet = useRef<HTMLDialogElement>(null);

  // Going back opens another page underneath.
  useEffect(() => sheet.current?.close(), [pathname]);

  return (
    <Sheet ref={sheet} id={SHEET_ID} title={t.preferences.settings}>
      <PreferenceControls />
      <div className="border-t border-line pt-4 max-md:mt-1">
        <BackendStatus />
        <SignOut />
      </div>
    </Sheet>
  );
}
