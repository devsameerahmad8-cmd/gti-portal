import { SettingsView } from "@/components/settings-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <SettingsView />
    </PageSuspense>
  );
}