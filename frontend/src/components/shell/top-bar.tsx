"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "./logo";
import { scrollToStart } from "./nav-items";
import { SettingsButton } from "./settings";

/**
 * The bar at the top of a phone. It belongs to the app and not to a page, so it is the same
 * everywhere and nothing in it changes when another page opens. The page's name stands below.
 */
export function TopBar() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-sticky flex h-[calc(var(--spacing-topbar)+var(--spacing-safe-top))] items-center justify-between border-b border-line bg-surface pt-safe-top pr-[calc(var(--spacing-safe-right)+0.625rem)] pl-[calc(var(--spacing-safe-left)+var(--spacing-gutter))] md:hidden short:static low:static">
      <Link
        href="/"
        onNavigate={pathname === "/" ? scrollToStart : undefined}
        className="flex min-h-11 items-center gap-2 rounded-control text-lead font-bold"
      >
        <LogoMark className="h-6" />
        PhishGuard
      </Link>
      <SettingsButton />
    </header>
  );
}
