import { ToolsView } from "@/components/tools-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <ToolsView />
    </PageSuspense>
  );
}
