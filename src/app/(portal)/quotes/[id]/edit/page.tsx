import { QuoteEdit } from "@/components/quotes-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <QuoteEdit />
    </PageSuspense>
  );
}
