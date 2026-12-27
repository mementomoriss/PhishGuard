import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { BackendStatusProvider } from "@/components/backend-status-provider";
import { PreferencesProvider } from "@/components/preferences-provider";
import { AppShell } from "@/components/shell/app-shell";
import { AnalysisProvider } from "@/features/analysis/analysis-store";
import { getPreferences } from "@/lib/server/preferences";
import { t } from "@/lib/texts";
import "./globals.css";

/* Latin letters in the weights 400 to 700. Served by this app, never by Google. */
const openSans = localFont({
  src: "./fonts/OpenSans.woff2",
  weight: "400 700",
  variable: "--font-open-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "PhishGuard", template: "%s | PhishGuard" },
  description: t.meta.description,
  robots: { index: false, follow: false },
  // An iPhone would turn a phone number from an email into something to tap.
  formatDetection: { telephone: false, date: false, address: false, email: false, url: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
  // Up to the edges of the screen; the bars keep clear of a notch themselves.
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { theme, timeZone } = await getPreferences();

  return (
    <html lang="tr" data-theme={theme} className={openSans.variable}>
      <body className="font-sans">
        <PreferencesProvider theme={theme} timeZone={timeZone}>
          <AnalysisProvider>
            <BackendStatusProvider>
              <AppShell>{children}</AppShell>
            </BackendStatusProvider>
          </AnalysisProvider>
        </PreferencesProvider>
      </body>
    </html>
  );
}
