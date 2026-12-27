import { PageSkeleton } from "@/components/ui/page-skeleton";
import { t } from "@/lib/texts";

export default function Loading() {
  return (
    <PageSkeleton
      title={t.dashboard.title}
      description={t.dashboard.description}
      page="dashboard"
      actionsSize="h-control w-88"
    />
  );
}
