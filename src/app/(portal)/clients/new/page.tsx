import { ClientForm } from "@/components/clients-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <ClientForm />
    </PageSuspense>
  );
}
