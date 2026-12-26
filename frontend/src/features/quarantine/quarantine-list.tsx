import { Inbox, SearchX } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchField } from "@/components/ui/search-field";
import { Select } from "@/components/ui/select";
import { createLimitMemory, useShowMore } from "@/components/ui/use-show-more";
import { useUrlChoice } from "@/components/ui/use-url-choice";
import { useAnalysisState } from "@/features/analysis/analysis-store";
import { withReasons } from "@/features/emails/email-rows";
import type { RecordChange } from "@/features/records/record-dialog";
import { cx } from "@/lib/cx";
import type { QuarantinePage } from "@/lib/domain/types";
import { format } from "@/lib/format";
import { t } from "@/lib/texts";
import { quarantineHref } from "./page-href";
import { Pager } from "./pager";
import { QuarantineTable } from "./quarantine-table";
import { recallSearch, rememberSearch } from "./search-memory";
import { PERIODS, selectRows, SORTS } from "./select-rows";

const ROWS_PER_STEP = 25;
const limitMemory = createLimitMemory();

interface QuarantineListProps extends QuarantinePage {
  page: number;
  pageSize: number;
  /** "Last 24 hours" counts back from here. */
  loadedAt: string;
  onAsk: (change: RecordChange) => void;
}

/** One page of the quarantine with its search, period and order. */
export function QuarantineList({
  emails,
  total,
  page,
  pageSize,
  loadedAt,
  onAsk,
}: QuarantineListProps) {
  const { analyses } = useAnalysisState();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isChangingPage, startPageChange] = useTransition();
  const [query, setQuery] = useState(recallSearch);
  const [period, setPeriod] = useUrlChoice("period", PERIODS, "all");
  const [sort, setSort] = useUrlChoice("sort", SORTS, "newest");
  const count = useRef<HTMLParagraphElement>(null);
  const rows = selectRows(withReasons(emails, analyses), {
    query,
    period,
    sort,
    now: Date.parse(loadedAt),
  });
  const { visible, remaining, showMore, listRef } = useShowMore(rows, ROWS_PER_STEP, limitMemory);

  if (emails.length === 0) {
    return (
      <EmptyState
        icon={Inbox}
        as="h2"
        title={t.quarantine.empty.title}
        action={
          <Link href="/analysis" className={buttonClass("primary")}>
            {t.common.analyzeEmail}
          </Link>
        }
      >
        {t.quarantine.empty.body}
      </EmptyState>
    );
  }

  const lacksReasons = rows.some((row) => row.reasons === null);
  const pageCount = Math.ceil(total / pageSize);
  const isFiltered = query.trim() !== "" || period !== "all";
  // The API cannot search, so nothing is known about the other pages.
  const noMatch = pageCount > 1 ? t.quarantine.noMatchOnPage : t.quarantine.noMatch;

  function search(text: string) {
    setQuery(text);
    rememberSearch(text);
  }

  return (
    <>
      <div className="grid grid-cols-2 items-end gap-3 max-md:gap-2 tiny:grid-cols-1 md:grid-cols-[minmax(0,1fr)_11rem_11rem]">
        <div className="max-md:col-span-full">
          <SearchField
            label={t.quarantine.search}
            clearLabel={t.quarantine.clearSearch}
            value={query}
            onChange={search}
          />
        </div>
        <Select
          label={t.quarantine.period}
          value={period}
          options={PERIODS.map((value) => ({ value, label: t.quarantine.periods[value] }))}
          onChange={setPeriod}
          // A new address now would silently cancel the change of page.
          disabled={isChangingPage}
        />
        <Select
          label={t.quarantine.sort}
          value={sort}
          options={SORTS.map((value) => ({ value, label: t.quarantine.sorts[value] }))}
          onChange={setSort}
          disabled={isChangingPage}
        />
      </div>

      <div>
        <p ref={count} tabIndex={-1} className="pb-3 text-label text-muted tabular-nums">
          <span role="status">
            {isFiltered
              ? format(t.quarantine.countFiltered, { count: rows.length, total: emails.length })
              : format(t.quarantine.count, { count: total })}
          </span>
          {pageCount > 1 && (
            <span className="block">
              {format(t.quarantine.pageOf, { page, pages: pageCount })}. {t.quarantine.pageScope}
            </span>
          )}
        </p>
        {rows.length > 0 ? (
          <QuarantineTable rows={visible} listRef={listRef} loadedAt={loadedAt} onAsk={onAsk} />
        ) : (
          <EmptyState
            icon={SearchX}
            title={noMatch.title}
            action={
              <Button
                aria-disabled={isChangingPage}
                onClick={() => {
                  if (isChangingPage) return;
                  search("");
                  setPeriod("all");
                  // This button goes away; the count above the list says what changed.
                  count.current?.focus();
                }}
              >
                {t.quarantine.noMatch.action}
              </Button>
            }
          >
            {noMatch.body}
          </EmptyState>
        )}
        {lacksReasons && (
          <p className="pt-3 text-label text-muted max-md:hidden">
            {t.quarantine.reasonsNotStored}
          </p>
        )}
        {remaining > 0 && (
          <Button className="mt-4 max-md:w-full" onClick={showMore}>
            {format(t.common.showMore, { count: Math.min(remaining, ROWS_PER_STEP) })}
          </Button>
        )}
      </div>
      {pageCount > 1 && (
        // On a phone "older" stands right below "more", as if it went on from there. So it
        // comes once this page is shown. Later pages also need the way back.
        <div className={cx(page === 1 && remaining > 0 && "max-md:hidden")}>
          <Pager
            // Another page has other links, so the focus goes to its content.
            key={page}
            page={page}
            pageCount={pageCount}
            isLoading={isChangingPage}
            onOpen={(next) =>
              startPageChange(() => router.push(quarantineHref(searchParams, next)))
            }
          />
        </div>
      )}
      <p className="text-label text-muted md:hidden">
        {t.quarantine.recordsOnly} {lacksReasons && t.quarantine.reasonsNotStored}
      </p>
    </>
  );
}
