import { ClientDetail } from "@/components/clients-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <ClientDetail />
    </PageSuspense>
  );
}
