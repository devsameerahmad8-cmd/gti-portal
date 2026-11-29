import { ReportsView } from "@/components/reports-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <ReportsView />
    </PageSuspense>
  );
}
