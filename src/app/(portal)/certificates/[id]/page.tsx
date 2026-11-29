import { CertificateDetail } from "@/components/certificates-view";
import { PageSuspense } from "@/components/page-header";

export default function Page() {
  return (
    <PageSuspense>
      <CertificateDetail />
    </PageSuspense>
  );
}
