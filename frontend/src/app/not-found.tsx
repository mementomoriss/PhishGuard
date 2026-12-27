import { MapPinOff } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { t } from "@/lib/texts";

export const metadata: Metadata = { title: t.notFound.title };

export default function NotFound() {
  return (
    <>
      <PageHeader title={t.notFound.title} />
      <EmptyState
        icon={MapPinOff}
        title={t.notFound.body}
        action={
          <Link href="/" className={buttonClass("primary")}>
            {t.notFound.action}
          </Link>
        }
      />
    </>
  );
}
