import { RegisterForm } from "@/components/registers-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <RegisterForm />
    </PageSuspense>
  );
}
