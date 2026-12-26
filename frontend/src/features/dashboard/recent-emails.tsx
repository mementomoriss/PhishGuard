"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ignoreSecondTap } from "@/components/ui/second-tap";
import { SectionHeader } from "@/components/ui/section-header";
import { Segmented } from "@/components/ui/segmented";
import { createLimitMemory, useShowMore } from "@/components/ui/use-show-more";
import { useUrlChoice } from "@/components/ui/use-url-choice";
import { EmailItem, EmailList } from "@/features/emails/email-list";
import { EmailTable } from "@/features/emails/email-table";
import { countDecisions, DECISIONS } from "@/lib/domain/decision";
import type { StoredEmail } from "@/lib/domain/types";
import { format } from "@/lib/format";
import { t } from "@/lib/texts";

const ROWS_PER_STEP = 12;
const limitMemory = createLimitMemory();

const FILTERS = ["all", ...DECISIONS] as const;
type Filter = (typeof FILTERS)[number];

/** In the address, so that it is the same for everything on the page. */
export function useDecisionFilter() {
  return useUrlChoice<Filter>("decision", FILTERS, "all");
}

const SECTION_ID = "recent";
/** Opens the page at the list. */
export const RECENT_HASH = `#${SECTION_ID}` as const;

/** Moves the page and the focus to the list, for something further up that has changed it. */
export function showRecent() {
  const section = document.getElementById(SECTION_ID);
  if (!section) return;
  const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  section.scrollIntoView({ behavior: isStill ? "auto" : "smooth" });
  section.focus({ preventScroll: true });
  // What is touched moves away from under the finger.
  ignoreSecondTap(document.body);
}

interface RecentEmailsProps {
  emails: readonly StoredEmail[];
  loadedAt: string;
}

export function RecentEmails({ emails, loadedAt }: RecentEmailsProps) {
  const [filter, setFilter] = useDecisionFilter();
  const matching = filter === "all" ? emails : emails.filter(({ decision }) => decision === filter);
  const { visible, remaining, showMore, listRef } = useShowMore(
    matching,
    ROWS_PER_STEP,
    limitMemory,
  );
  const counts = countDecisions(emails);

  // The browser looks for the place before the list has arrived. Only once: whoever comes
  // back from an email finds the list where it was.
  useEffect(() => {
    if (window.location.hash !== RECENT_HASH) return;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    document.getElementById(SECTION_ID)?.scrollIntoView();
  }, []);

  const options = [
    { value: "all" as const, name: t.dashboard.all, count: emails.length },
    ...DECISIONS.map((value) => ({ value, name: t.decision[value], count: counts[value] })),
  ].map(({ value, name, count }) => ({
    value,
    label: (
      <>
        {name} <span className="font-normal tabular-nums max-md:sr-only">{count}</span>
      </>
    ),
  }));

  return (
    <section id={SECTION_ID} tabIndex={-1} aria-labelledby="recent-title" className="phone-section">
      <SectionHeader
        id="recent-title"
        title={t.dashboard.recent}
        note={format(t.dashboard.recentScope, { count: emails.length })}
      >
        <Segmented<Filter>
          legend={t.dashboard.filter}
          options={options}
          value={filter}
          onChange={setFilter}
        />
      </SectionHeader>

      {matching.length === 0 ? (
        <div className="phone-edge flex flex-wrap items-center gap-3 rounded-panel border border-line px-cell py-5 max-md:flex-col max-md:rounded-none max-md:border-x-0 max-md:py-8 max-md:text-center">
          <p className="text-muted">{t.dashboard.noMatch}</p>
          <Button
            onClick={() => {
              setFilter("all");
              // This button goes away with the empty list.
              document.getElementById(SECTION_ID)?.focus({ preventScroll: true });
            }}
          >
            {t.dashboard.showAll}
          </Button>
        </div>
      ) : (
        <>
          <EmailTable caption={t.dashboard.recent} emails={visible} rowsRef={listRef} />
          <EmailList label={t.dashboard.recent} listRef={listRef}>
            {visible.map((email) => (
              <EmailItem key={email.id} email={email} now={loadedAt} />
            ))}
          </EmailList>
        </>
      )}

      {remaining > 0 && (
        <Button className="mt-4 max-md:w-full" onClick={showMore}>
          {format(t.common.showMore, { count: Math.min(remaining, ROWS_PER_STEP) })}
        </Button>
      )}
    </section>
  );
}
