"use client";

import "./globals.css";

/**
 * The last resort: the root layout itself failed, so there is no navigation and
 * no provider to rely on. The texts stand here, because their file may be the fault.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="tr">
      <body className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-surface p-6 text-center font-sans text-text">
        <title>PhishGuard</title>
        <h1 className="text-title font-semibold">PhishGuard açılamadı</h1>
        <p className="max-w-prose text-muted">
          Uygulamanın kendisinde bir sorun oluştu. Tekrar deneyin veya sayfayı yenileyin.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="min-h-control rounded-control bg-brand px-4 font-medium text-on-brand"
        >
          Tekrar dene
        </button>
      </body>
    </html>
  );
}
