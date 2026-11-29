import { PaymentDetail } from "@/components/payments-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <PaymentDetail />
    </PageSuspense>
  );
}
