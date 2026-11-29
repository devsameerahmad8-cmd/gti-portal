import { DashboardView } from "@/components/dashboard-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <DashboardView />
    </PageSuspense>
  );
}
