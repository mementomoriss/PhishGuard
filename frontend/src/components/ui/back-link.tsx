"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { t } from "@/lib/texts";
import { hasPageBehind } from "./page-trail";

/**
 * The way back, in front of the name of the page on a phone. It returns to the list the user came
 * from, with its place and its filters. Whoever opened the address directly has no
 * page of this app behind it and gets the one above.
 */
export function BackLink() {
  const router = useRouter();
  return (
    <Link
      href="/analysis"
      aria-label={t.nav.back}
      onNavigate={(event) => {
        if (!hasPageBehind()) return;
        event.preventDefault();
        router.back();
      }}
      className="relative -ml-1.5 inline-flex size-control shrink-0 items-center justify-center rounded-full transition-colors after:absolute after:-inset-1 active:bg-selected md:hidden"
    >
      <ArrowLeft aria-hidden className="size-6" />
    </Link>
  );
}
