import { TeamDetail } from "@/components/team-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <TeamDetail />
    </PageSuspense>
  );
}
