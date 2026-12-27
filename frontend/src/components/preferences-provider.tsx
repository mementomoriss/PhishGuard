"use client";

import {
  createContext,
  use,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { isTheme, PREFERENCE_COOKIES, type Theme } from "@/lib/preferences";

interface PreferencesContext {
  timeZone: string;
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const Context = createContext<PreferencesContext | null>(null);

const ONE_YEAR = 60 * 60 * 24 * 365;

function writeCookie(name: string, value: string) {
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${ONE_YEAR}; samesite=lax${secure}`;
}

function readThemeCookie(): Theme | undefined {
  const start = `${PREFERENCE_COOKIES.theme}=`;
  const value = document.cookie.split("; ").find((entry) => entry.startsWith(start));
  const theme = value?.slice(start.length);
  return isTheme(theme) ? theme : undefined;
}

let browserTimeZone: string | undefined;
function readBrowserTimeZone(): string {
  browserTimeZone ??= Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  return browserTimeZone;
}
const neverChanges = () => () => undefined;

interface PreferencesProviderProps {
  theme: Theme;
  timeZone: string;
  children: ReactNode;
}

/**
 * Display preferences live in cookies, so the server renders the right theme
 * straight away. Nothing flashes and no inline script is needed.
 */
export function PreferencesProvider({
  theme: initialTheme,
  timeZone: cookieTimeZone,
  children,
}: PreferencesProviderProps) {
  const [theme, setThemeState] = useState(initialTheme);
  const timeZone = useSyncExternalStore(neverChanges, readBrowserTimeZone, () => cookieTimeZone);

  // Another tab may have changed the theme, and the next answer of the server has
  // it. Or the answer is older than the last choice here, so the cookie decides.
  const [serverTheme, setServerTheme] = useState(initialTheme);
  if (serverTheme !== initialTheme) {
    setServerTheme(initialTheme);
    setThemeState(readThemeCookie() ?? initialTheme);
  }
  // Such an answer also writes its own theme into <html>.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme, initialTheme]);

  // The user comes back from another tab, where the theme may have been changed.
  useEffect(() => {
    function catchUp() {
      const latest = document.hidden ? undefined : readThemeCookie();
      if (latest) setThemeState(latest);
    }
    document.addEventListener("visibilitychange", catchUp);
    window.addEventListener("focus", catchUp);
    return () => {
      document.removeEventListener("visibilitychange", catchUp);
      window.removeEventListener("focus", catchUp);
    };
  }, []);

  useEffect(() => {
    if (timeZone !== cookieTimeZone) writeCookie(PREFERENCE_COOKIES.timeZone, timeZone);
  }, [timeZone, cookieTimeZone]);

  const value = useMemo<PreferencesContext>(
    () => ({
      timeZone,
      theme,
      setTheme(next) {
        writeCookie(PREFERENCE_COOKIES.theme, next);
        setThemeState(next);
      },
    }),
    [theme, timeZone],
  );

  return <Context value={value}>{children}</Context>;
}

export function usePreferences(): PreferencesContext {
  const context = use(Context);
  if (!context) throw new Error("usePreferences needs a PreferencesProvider above it.");
  return context;
}
