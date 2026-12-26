import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import { focusMainOnRemoval } from "@/components/ui/focus-main";
import { format } from "@/lib/format";
import { t } from "@/lib/texts";
import { quarantineHref } from "./page-href";

interface PagerProps {
  page: number;
  pageCount: number;
  /** Another page was asked for and is not there yet. */
  isLoading: boolean;
  onOpen: (page: number) => void;
}

/**
 * Links, so that a page can be bookmarked. Both stay in their places on every page; on a
 * phone they share the width, below the number of the page and the word that one is loading.
 */
export function Pager({ page, pageCount, isLoading, onOpen }: PagerProps) {
  return (
    <nav
      aria-label={t.quarantine.pages}
      className="flex flex-wrap items-center gap-3 max-md:grid max-md:grid-cols-2 max-md:gap-2 tiny:grid-cols-1"
    >
      {/* Wide enough for two digits, so that page 10 does not push the links aside. */}
      <p className="text-label text-muted tabular-nums max-md:col-span-full max-md:row-start-1 max-md:text-center md:min-w-20">
        {format(t.quarantine.pageOf, { page, pages: pageCount })}
      </p>
      <PageLink page={page > 1 ? page - 1 : null} rel="prev" onOpen={onOpen}>
        <ChevronLeft aria-hidden className="size-4" />
        {t.quarantine.newer}
      </PageLink>
      <PageLink page={page < pageCount ? page + 1 : null} rel="next" onOpen={onOpen}>
        {t.quarantine.older}
        <ChevronRight aria-hidden className="size-4" />
      </PageLink>
      <p
        role="status"
        className="text-label text-muted max-md:col-span-full max-md:row-start-1 max-md:justify-self-end tiny:row-start-auto"
      >
        {isLoading && <span className="animate-appear">{t.common.loading}</span>}
      </p>
    </nav>
  );
}

interface PageLinkProps extends Pick<PagerProps, "onOpen"> {
  /** Null where there is no such page. */
  page: number | null;
  rel: "prev" | "next";
  children: ReactNode;
}

function PageLink({ page, rel, onOpen, children }: PageLinkProps) {
  const searchParams = useSearchParams();
  if (page === null) {
    return (
      <a role="link" aria-disabled className={buttonClass()}>
        {children}
      </a>
    );
  }
  return (
    <Link
      ref={focusMainOnRemoval}
      href={quarantineHref(searchParams, page)}
      rel={rel}
      // The list opens the page itself, to know when it has arrived.
      onNavigate={(event) => {
        event.preventDefault();
        onOpen(page);
      }}
      className={buttonClass()}
    >
      {children}
    </Link>
  );
}
