"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { focusMainOnRemoval } from "@/components/ui/focus-main";
import { RECORD_ACTIONS } from "@/lib/api/client";
import { t } from "@/lib/texts";
import type { RecordChange } from "./record-dialog";
import { spokenSubject } from "./spoken-subject";

interface RecordButtonsProps {
  email: RecordChange["email"];
  onAsk: (change: RecordChange) => void;
}

/** Release and Delete. Both only ask, so a slip of the thumb changes nothing. */
export function RecordButtons({ email, onAsk }: RecordButtonsProps) {
  const subject = spokenSubject(email.subject);
  return RECORD_ACTIONS.map((action) => (
    <Button
      key={action}
      // The dialog gives the focus back, also when the record turns out to be gone.
      ref={focusMainOnRemoval}
      isDeleting={action === "delete"}
      aria-haspopup="dialog"
      aria-label={`${t.record[action].button}: ${subject}`}
      onClick={(event) => onAsk({ action, email, opener: event.currentTarget })}
    >
      {action === "delete" && <Trash2 aria-hidden className="size-4" />}
      {t.record[action].button}
    </Button>
  ));
}
