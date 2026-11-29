import { ClientEdit } from "@/components/clients-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <ClientEdit />
    </PageSuspense>
  );
}