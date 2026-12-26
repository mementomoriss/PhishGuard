import { PageSkeleton } from "@/components/ui/page-skeleton";
import { t } from "@/lib/texts";

export default function Loading() {
  return (
    <PageSkeleton
      title={t.quarantine.title}
      description={t.quarantine.description}
      page="quarantine"
    />
  );
}
