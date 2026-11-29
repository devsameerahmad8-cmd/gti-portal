import { PageSuspense } from "@/components/page-header";
import { VerifyScreen } from "@/components/certificates-view";

export const instant = false;

export default function VerifyPage() {
  return (
    <PageSuspense>
      <VerifyScreen />
    </PageSuspense>
  );
}
