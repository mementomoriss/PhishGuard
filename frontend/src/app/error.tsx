"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { focusMainOnRemoval } from "@/components/ui/focus-main";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { format } from "@/lib/format";
import { t } from "@/lib/texts";

interface ErrorPageProps {
  error: unknown;
  retry: () => void;
}

function digestOf(error: unknown): string | null {
  return error instanceof Error && "digest" in error && typeof error.digest === "string"
    ? error.digest
    : null;
}

/** A fault in this app, as opposed to a failed API call, which pages handle. */
export default function ErrorPage({ error, retry }: ErrorPageProps) {
  const digest = digestOf(error);

  useEffect(() => {
    // The name only: a message could quote text from an email.
    console.error(
      "[app] Rendering failed:",
      error instanceof Error ? error.name : "unknown",
      digest,
    );
  }, [error, digest]);

  return (
    <>
      <PageHeader title={t.crash.title} />
      <Notice
        tone="error"
        action={
          <Button ref={focusMainOnRemoval} onClick={() => retry()}>
            {t.common.tryAgain}
          </Button>
        }
      >
        <p>{t.crash.body}</p>
        {digest && <p className="text-label">{format(t.crash.reference, { digest })}</p>}
      </Notice>
    </>
  );
}
