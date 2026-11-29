import { InvoicesList } from "@/components/invoices-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <InvoicesList />
    </PageSuspense>
  );
}
