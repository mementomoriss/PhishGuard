import { t } from "@/lib/texts";
import { PageHeader } from "./page-header";
import { Skeleton } from "./skeleton";

interface PageSkeletonProps {
  title: string;
  description?: string;
  /** The page it stands for, which decides its shape. */
  page: "dashboard" | "result" | "quarantine" | "threats";
  /** The size of the buttons in the header. */
  actionsSize?: string;
}

const ROWS = ["w-3/5", "w-2/5", "w-1/2", "w-3/5", "w-1/3", "w-1/2"];

/**
 * What a data page looks like while the backend answers. Title and description
 * are real, because they are known; only the data is a placeholder. A phone gets the
 * shape of its own page.
 */
export function PageSkeleton({
  title,
  description,
  page,
  actionsSize = "h-control w-52",
}: PageSkeletonProps) {
  return (
    <>
      <PageHeader
        title={title}
        hasWayBack={page === "result"}
        isLoading={page !== "result"}
        description={
          description ?? (
            <span className="block animate-appear">
              <Skeleton className="mt-1.5 h-4 w-48" />
            </span>
          )
        }
        actions={
          <div className="animate-appear max-md:hidden">
            <Skeleton className={actionsSize} />
          </div>
        }
      />
      <p role="status" className="sr-only">
        {t.common.loading}
      </p>
      <div className="animate-appear max-md:hidden">
        <PageShape page={page} />
      </div>
      <div className="animate-appear md:hidden">
        <PhoneShape page={page} />
      </div>
    </>
  );
}

function PageShape({ page }: Pick<PageSkeletonProps, "page">) {
  const hasSideColumn = page === "dashboard" || page === "result";
  return (
    <>
      {(page === "dashboard" || page === "threats") && <FiguresSkeleton />}
      {page === "quarantine" && <FiltersSkeleton />}
      {page === "result" && <VerdictSkeleton />}
      <div className={hasSideColumn ? "grid gap-8 xl:grid-cols-[minmax(0,1fr)_19rem]" : undefined}>
        <div className="min-w-0">
          {page === "quarantine" ? (
            <Skeleton className="mb-3 h-5 w-24" />
          ) : (
            // On Threats the text below the title nearly always has a second line.
            <HeadingSkeleton height={page === "threats" ? "h-16" : "h-11"} />
          )}
          <div className="divide-y divide-line overflow-hidden rounded-panel border border-line">
            <div className="h-9 bg-canvas" />
            {ROWS.map((width, index) => (
              <div key={index} className="flex h-16.5 flex-col justify-center gap-2 px-cell">
                <Skeleton className={`h-4 max-w-112 ${width}`} />
                <Skeleton className="h-3.5 w-1/4 max-w-60" />
              </div>
            ))}
          </div>
        </div>
        {hasSideColumn && (
          <div className="max-xl:hidden">
            <HeadingSkeleton height="h-11" />
            <Skeleton className="h-32 w-full" />
          </div>
        )}
      </div>
    </>
  );
}

/** A title and the text below it. */
function HeadingSkeleton({ height }: { height: string }) {
  return (
    <div className={`mb-3 flex flex-col justify-around ${height}`}>
      <Skeleton className="h-4.5 w-36" />
      <Skeleton className="h-3.5 w-52 max-w-full" />
    </div>
  );
}

function FiguresSkeleton() {
  return (
    <div className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-panel border border-line bg-line lg:grid-cols-4">
      {ROWS.slice(0, 4).map((_, index) => (
        <div key={index} className="flex h-27 flex-col gap-3 bg-surface px-cell py-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-7 w-14" />
        </div>
      ))}
    </div>
  );
}

function FiltersSkeleton() {
  return (
    <div className="mb-6 flex flex-col gap-6">
      <Skeleton className="h-5.5 w-full max-w-measure" />
      <div className="grid grid-cols-[minmax(0,1fr)_11rem_11rem] gap-3 pt-6">
        <Skeleton className="h-control" />
        <Skeleton className="h-control" />
        <Skeleton className="h-control" />
      </div>
    </div>
  );
}

function VerdictSkeleton() {
  return (
    <>
      <div className="mb-4 flex h-12 flex-col justify-around">
        <Skeleton className="h-4.5 w-3/5 max-w-112" />
        <Skeleton className="h-4 w-2/5 max-w-60" />
      </div>
      <div className="mb-8 flex h-52 flex-col justify-between rounded-panel bg-canvas p-6">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-9 w-full" />
      </div>
    </>
  );
}

function PhoneShape({ page }: Pick<PageSkeletonProps, "page">) {
  if (page === "result") {
    return (
      <>
        <Skeleton className="mt-1 h-4.5 w-4/5" />
        <Skeleton className="mt-3 h-3.5 w-2/5" />
        <Skeleton className="mt-1.5 h-3.5 w-3/5" />
        <div className="mt-4 mb-4 flex h-59 flex-col items-center rounded-panel bg-canvas pt-5">
          <Skeleton isRound className="size-24" />
          <Skeleton className="mt-4 h-5 w-1/2" />
          <Skeleton className="mt-2.5 h-3.5 w-3/4" />
        </div>
        <div className="phone-section">
          <HeadingSkeleton height="h-5.5" />
          <Skeleton className="h-24 w-full" />
        </div>
      </>
    );
  }
  if (page === "quarantine") {
    return (
      <>
        <div className="mb-3 grid grid-cols-2 gap-2 tiny:grid-cols-1">
          <Skeleton isRound className="col-span-full h-10" />
          <Skeleton isRound className="h-control" />
          <Skeleton isRound className="h-control" />
          <Skeleton className="mt-1.5 h-3.5 w-24" />
        </div>
        <EmailListSkeleton cardHeight="h-37.5" />
      </>
    );
  }
  return (
    <>
      <div className="grid grid-cols-2 gap-2 min-[40rem]:grid-cols-4 tiny:grid-cols-1">
        {ROWS.slice(0, 4).map((_, index) => (
          <div key={index} className="h-18.5 animate-pulse rounded-panel bg-selected" />
        ))}
      </div>
      {page === "dashboard" && <Skeleton className="mt-3 h-3.5 w-4/5" />}
      <div className="phone-section mt-4">
        <HeadingSkeleton height="h-10" />
        {page === "dashboard" && <Skeleton isRound className="mb-3 h-8" />}
        <EmailListSkeleton cardHeight={page === "threats" ? "h-59" : "h-34.5"} />
      </div>
    </>
  );
}

function EmailListSkeleton({ cardHeight }: { cardHeight: string }) {
  return (
    <div className="phone-edge">
      {ROWS.map((width, index) => (
        <div key={index} className={`border-t-8 border-canvas px-gutter py-3.5 ${cardHeight}`}>
          <div className="flex items-center gap-3">
            <Skeleton isRound className="size-10 shrink-0" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3.5 w-2/5" />
              <Skeleton className="h-3.5 w-3/4" />
            </div>
          </div>
          <Skeleton className={`mt-3.5 h-4 ${width}`} />
        </div>
      ))}
    </div>
  );
}
