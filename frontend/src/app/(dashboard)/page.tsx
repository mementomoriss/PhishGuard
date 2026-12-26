import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Dashboard } from "@/features/dashboard/dashboard";
import { getDashboardStats, getRecentEmails } from "@/lib/server/backend";
import { t } from "@/lib/texts";

export const metadata: Metadata = { title: t.dashboard.title };

export default async function DashboardPage() {
  const [stats, recent] = await Promise.all([getDashboardStats(), getRecentEmails()]);
  const loadedAt = new Date().toISOString();
  // An empty page has this button in its middle.
  const isEmpty = recent.ok && recent.data.length === 0;
  return (
    <>
      <PageHeader
        title={t.dashboard.title}
        description={t.dashboard.description}
        loadedAt={stats.ok || recent.ok ? loadedAt : null}
        actions={
          !isEmpty && (
            // On a phone the tab below leads there.
            <Link href="/analysis" className={buttonClass("primary", "max-md:hidden")}>
              {t.common.analyzeEmail}
            </Link>
          )
        }
      />
      <Dashboard stats={stats} recent={recent} loadedAt={loadedAt} />
    </>
  );
}
