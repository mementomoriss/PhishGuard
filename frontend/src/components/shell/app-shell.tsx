import { SunMoon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { t } from "@/lib/texts";
import { AnalysisAnnouncement } from "./analysis-activity";
import { BackendStatus } from "./backend-status";
import { FocusMode } from "./focus-mode";
import { LogoMark } from "./logo";
import { NavLinks } from "./nav-links";
import { PreferenceControls } from "./preference-controls";
import { SettingsSheet } from "./settings";
import { SignOut } from "./sign-out";
import { TabBar } from "./tab-bar";
import { TopBar } from "./top-bar";

const PREFERENCES_POPOVER = "display-preferences";

/**
 * Phone: a bar at the top and tabs at the bottom, the same on every page. Tablet: rail of
 * icons with labels. Desktop: sidebar.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[calc(var(--spacing-rail)+var(--spacing-safe-left))_minmax(0,1fr)] xl:grid-cols-[calc(var(--spacing-sidebar)+var(--spacing-safe-left))_minmax(0,1fr)]">
      <a
        href="#main"
        className="fixed top-2 left-2 z-skip-link -translate-y-16 rounded-control bg-brand px-4 py-2 font-medium text-on-brand focus:translate-y-0"
      >
        {t.nav.skip}
      </a>
      <AnalysisAnnouncement />
      <FocusMode />

      <TopBar />
      <header className="sticky top-0 hidden h-dvh flex-col gap-5 overflow-y-auto border-r border-line bg-canvas p-2 py-4 pl-[calc(var(--spacing-safe-left)+0.5rem)] md:flex xl:px-3 xl:pl-[calc(var(--spacing-safe-left)+0.75rem)]">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-control px-2.5 max-xl:flex-col max-xl:gap-1 max-xl:px-0 pointer-coarse:min-h-control"
        >
          <LogoMark className="h-5.5" />
          <span className="text-section font-semibold max-xl:text-caption">PhishGuard</span>
        </Link>
        <NavLinks />
        <div className="mt-auto flex flex-col gap-4 pt-4">
          <SignOut />
          <div className="hidden px-2.5 xl:block">
            <PreferenceControls />
          </div>
          <button
            type="button"
            popoverTarget={PREFERENCES_POPOVER}
            className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-control text-caption font-medium text-muted transition-colors hover:bg-hover hover:text-text active:bg-hover xl:hidden"
          >
            <SunMoon aria-hidden className="size-4.5" />
            {t.preferences.title}
          </button>
          <div className="xl:hidden">
            <BackendStatus compact />
          </div>
          <div className="hidden border-t border-line px-2.5 pt-4 xl:block">
            <BackendStatus />
          </div>
        </div>
        <div
          id={PREFERENCES_POPOVER}
          popover="auto"
          role="group"
          aria-label={t.preferences.title}
          className="fixed inset-auto bottom-4 left-[calc(var(--spacing-safe-left)+5.5rem)] m-0 w-60 rounded-panel bg-raised p-4 text-text shadow-overlay"
        >
          <PreferenceControls />
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        className="min-w-0 bg-surface pr-safe-right max-md:pl-safe-left"
      >
        {/* A phone's bars cover the page's end; the last of it must come out above them. */}
        <div className="mx-auto w-full max-w-page px-gutter max-md:pb-[calc(var(--spacing-bottombar)+1rem)] md:px-6 md:py-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>

      <TabBar />
      <SettingsSheet />
    </div>
  );
}
