import { CertificatesList } from "@/components/certificates-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <CertificatesList />
    </PageSuspense>
  );
}
