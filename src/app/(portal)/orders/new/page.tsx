import { OrderForm } from "@/components/orders-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <OrderForm />
    </PageSuspense>
  );
}
