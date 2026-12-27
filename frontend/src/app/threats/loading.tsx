import { PageSkeleton } from "@/components/ui/page-skeleton";
import { t } from "@/lib/texts";

export default function Loading() {
  return (
    <PageSkeleton title={t.threats.title} description={t.threats.description} page="threats" />
  );
}
