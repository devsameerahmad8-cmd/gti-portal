import { PaymentForm } from "@/components/payments-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <PaymentForm />
    </PageSuspense>
  );
}
