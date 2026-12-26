import "server-only";

import { cookies } from "next/headers";
import {
  DEFAULT_THEME,
  isTheme,
  isTimeZone,
  PREFERENCE_COOKIES,
  type Theme,
} from "@/lib/preferences";

interface Preferences {
  theme: Theme;
  /** The viewer's time zone from an earlier visit, or UTC on the first one. */
  timeZone: string;
}

/** Cookie values come from the client, so each one is checked. */
export async function getPreferences(): Promise<Preferences> {
  const store = await cookies();
  const theme = store.get(PREFERENCE_COOKIES.theme)?.value;
  const timeZone = store.get(PREFERENCE_COOKIES.timeZone)?.value;
  return {
    theme: isTheme(theme) ? theme : DEFAULT_THEME,
    timeZone: isTimeZone(timeZone) ? timeZone : "UTC",
  };
}
