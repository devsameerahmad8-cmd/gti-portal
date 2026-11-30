import { TeamEdit } from "@/components/team-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <TeamEdit />
    </PageSuspense>
  );
}
