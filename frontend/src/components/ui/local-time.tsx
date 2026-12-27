"use client";

import { usePreferences } from "@/components/preferences-provider";
import { formatDateTime, formatRecent, formatTime } from "@/lib/format";

interface LocalTimeProps {
  iso: string;
  show?: "date-and-time" | "time";
  className?: string;
}

/**
 * A moment in the viewer's time zone. On the very first visit the server does
 * not know the zone yet and writes UTC, which hydration then corrects.
 */
export function LocalTime({ iso, show = "date-and-time", className }: LocalTimeProps) {
  const { timeZone } = usePreferences();
  const formatter = show === "time" ? formatTime : formatDateTime;
  return (
    <time dateTime={iso} className={className} suppressHydrationWarning>
      {formatter(iso, timeZone)}
    </time>
  );
}

/**
 * The same as short as possible. `now` is when the list was read: a clock of its own
 * would give the server and the browser different answers around midnight.
 */
export function RecentTime({ iso, now }: { iso: string; now: string }) {
  const { timeZone } = usePreferences();
  return (
    <time dateTime={iso} className="whitespace-nowrap tabular-nums" suppressHydrationWarning>
      {formatRecent(iso, timeZone, now)}
    </time>
  );
}
