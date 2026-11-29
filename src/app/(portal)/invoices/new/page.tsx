import { InvoiceForm } from "@/components/invoices-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <InvoiceForm />
    </PageSuspense>
  );
}
