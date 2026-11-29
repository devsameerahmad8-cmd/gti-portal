import { Suspense } from "react";
import { PortalShell, ShellFallback } from "@/components/portal-shell";

export const instant = false;

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <PortalShell>{children}</PortalShell>
    </Suspense>
  );
}
