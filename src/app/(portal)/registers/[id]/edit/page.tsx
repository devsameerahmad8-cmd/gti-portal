import { RegisterEdit } from "@/components/registers-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <RegisterEdit />
    </PageSuspense>
  );
}
