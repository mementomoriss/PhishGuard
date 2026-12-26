"use client";

import { RotateCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useBackendCheck } from "@/components/backend-status-provider";
import { cx } from "@/lib/cx";
import { t } from "@/lib/texts";
import { Button, ROUND_ON_PHONE } from "./button";
import { focusMainOnRemoval } from "./focus-main";
import { LocalTime } from "./local-time";

interface RefreshButtonProps {
  /** `retry` words it as a second attempt, for an error message. */
  purpose?: "refresh" | "retry";
  /** When the data on the page was read. A retry has none. */
  loadedAt?: string;
}

/**
 * Loads the page's server data again. While it works its icon turns; the text stays,
 * because a longer one would push what stands next to it to the side. Next to the name of a
 * page on a phone the icon stands alone.
 */
export function RefreshButton({ purpose = "refresh", loadedAt }: RefreshButtonProps) {
  const router = useRouter();
  const checkBackend = useBackendCheck();
  const [isPending, startTransition] = useTransition();
  const [isUsed, setIsUsed] = useState(false);
  const isRetry = purpose === "retry";

  return (
    <>
      <Button
        // Try again leaves the page together with the error it belongs to.
        ref={focusMainOnRemoval}
        aria-disabled={isPending}
        onClick={() => {
          if (isPending) return;
          setIsUsed(true);
          startTransition(() => router.refresh());
          checkBackend();
        }}
        className={isRetry ? undefined : cx(ROUND_ON_PHONE, "max-md:min-h-0 max-md:px-0")}
      >
        <RotateCw
          aria-hidden
          className={cx("size-4", !isRetry && "max-md:size-4.5", isPending && "animate-spin")}
        />
        <span className={isRetry ? undefined : "max-md:sr-only"}>
          {isRetry ? t.common.tryAgain : t.common.refresh}
        </span>
      </Button>
      <span role="status" className="sr-only">
        {isPending
          ? isRetry
            ? t.common.trying
            : t.common.refreshing
          : isUsed &&
            loadedAt && (
              <>
                {t.common.updated} <LocalTime iso={loadedAt} show="time" />
              </>
            )}
      </span>
    </>
  );
}
