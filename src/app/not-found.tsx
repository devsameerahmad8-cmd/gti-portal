import Link from "next/link";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-canvas px-6">
      <div className="text-center">
        <div className="flex justify-center">
          <Logo />
        </div>
        <h1 className="mt-6 text-2xl font-semibold text-navy">Page not found</h1>
        <p className="mt-2 text-sm text-muted">That address is not part of the GTI portal.</p>
        <Link href="/dashboard" className="mt-4 inline-flex text-sm font-medium text-navy">
          Go to the dashboard
        </Link>
      </div>
    </div>
  );
}
