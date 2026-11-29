import { QuoteForm } from "@/components/quotes-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <QuoteForm />
    </PageSuspense>
  );
}
