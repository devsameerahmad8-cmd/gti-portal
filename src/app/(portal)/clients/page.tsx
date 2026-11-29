import { ClientsList } from "@/components/clients-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <ClientsList />
    </PageSuspense>
  );
}
