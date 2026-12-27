import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { PmgQuarantine } from "@/features/quarantine/pmg-quarantine";
import { quarantineHref } from "@/features/quarantine/page-href";
import { Quarantine } from "@/features/quarantine/quarantine";
import { parsePositiveInteger } from "@/lib/domain/positive-integer";
import { getQuarantine, QUARANTINE_PAGE_SIZE } from "@/lib/server/backend";
import { t } from "@/lib/texts";

export const metadata: Metadata = { title: t.quarantine.title };

export default async function QuarantinePage({ searchParams }: PageProps<"/quarantine">) {
  const query = await searchParams;
  const page = parsePositiveInteger(query.page) ?? 1;
  const list = await getQuarantine(page);

  // The last email of the last page was released or deleted, or the address is old.
  if (list.ok && page > 1 && list.data.emails.length === 0) {
    const given = Object.entries(query).flatMap(([name, value]) =>
      typeof value === "string" ? [[name, value]] : [],
    );
    redirect(quarantineHref(new URLSearchParams(given), 1));
  }

  const loadedAt = new Date().toISOString();
  return (
    <>
      <PageHeader
        title={t.quarantine.title}
        description={t.quarantine.description}
        loadedAt={list.ok ? loadedAt : null}
      />
      <Quarantine list={list} page={page} pageSize={QUARANTINE_PAGE_SIZE} loadedAt={loadedAt} />
      <Suspense fallback={<p className="mt-10 text-muted">PMG karantinası yükleniyor…</p>}>
        <PmgQuarantine />
      </Suspense>
    </>
  );
}
