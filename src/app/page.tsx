"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ShellFallback } from "@/components/portal-shell";
import { readSession } from "@/lib/session";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    router.replace(readSession() ? "/dashboard" : "/login");
  }, [router]);

  return <ShellFallback />;
}
