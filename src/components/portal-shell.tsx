"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Logo } from "@/components/logo";
import { cx, formatLong, karachiTodayIso } from "@/lib/format";
import { SAMPLE_TODAY } from "@/lib/seed";
import { clearSession, readSession } from "@/lib/session";
import { usePortal } from "@/lib/store";

const links: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Dashboard", icon: "grid" },
  { href: "/orders", label: "Orders & Jobs", icon: "clipboard" },
  { href: "/certificates", label: "Certificates", icon: "seal" },
  { href: "/clients", label: "Clients", icon: "building" },
  { href: "/quotes", label: "Quotes", icon: "file" },
  { href: "/invoices", label: "Invoices", icon: "invoice" },
  { href: "/payments", label: "Payments", icon: "card" },
  { href: "/team", label: "Team", icon: "desks" },
  { href: "/registers", label: "Registers", icon: "book" },
  { href: "/reports", label: "Reports", icon: "chart" },
  { href: "/tools", label: "Tools", icon: "wrench" },
  { href: "/settings", label: "Settings", icon: "gear" },
];

function active(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function ShellFallback() {
  return (
    <div className="min-h-screen bg-canvas">
      <div className="h-14 bg-navy" />
      <div className="mx-auto grid max-w-6xl gap-4 px-6 py-8">
        <div className="h-10 w-56 animate-pulse rounded-lg bg-white" />
        <div className="h-40 animate-pulse rounded-2xl bg-white" />
      </div>
    </div>
  );
}

function NavLinks({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="grid gap-1" aria-label="Portal">
      {links.map((link) => {
        const current = active(pathname, link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={current ? "page" : undefined}
            onClick={onNavigate}
            className={cx(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm",
              current ? "bg-white/10 text-white" : "text-white/75 hover:bg-white/5 hover:text-white",
            )}
          >
            <Icon name={link.icon} className="h-4 w-4" />
            <span>{link.label}</span>
            {current ? <span className="ml-auto h-4 w-0.5 rounded-full bg-sand" /> : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { settings } = usePortal();
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [today, setToday] = useState(formatLong(SAMPLE_TODAY));

  useEffect(() => {
    if (!readSession()) {
      router.replace("/login");
      return;
    }
    queueMicrotask(() => {
      setReady(true);
      setToday(formatLong(karachiTodayIso()));
    });
  }, [router]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!ready) return <ShellFallback />;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <div className="flex min-h-screen">
        <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-navy px-4 py-5 text-white lg:flex">
          <Logo light />
          <div className="mt-8 flex-1 overflow-y-auto">
            <NavLinks pathname={pathname} />
          </div>
          <p className="mt-4 rounded-lg bg-white/10 px-3 py-2 text-xs text-white/80">Sample data</p>
        </aside>
        {open ? (
          <div className="no-print fixed inset-0 z-40 lg:hidden">
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-navy/50" onClick={() => setOpen(false)} />
            <div className="relative flex h-full w-72 flex-col bg-navy px-4 py-5 text-white">
              <div className="flex items-center justify-between">
                <Logo light />
                <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="rounded-md p-2">
                  <Icon name="close" />
                </button>
              </div>
              <div className="mt-8">
                <NavLinks pathname={pathname} onNavigate={() => setOpen(false)} />
              </div>
            </div>
          </div>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="topbar sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-card/95 px-4 py-3 backdrop-blur sm:px-6">
            <div className="flex items-center gap-3">
              <button type="button" className="rounded-md p-2 text-navy lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
                <Icon name="menu" />
              </button>
              <p className="text-sm text-muted">{today}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-navy sm:inline">Manager desk</span>
              <button
                type="button"
                className="rounded-lg border border-line px-3 py-1.5 text-sm text-ink"
                onClick={() => {
                  clearSession();
                  router.replace("/login");
                }}
              >
                Sign out
              </button>
            </div>
          </header>
          {settings.showSampleBanner ? (
            <p className="no-print border-b border-[#eadcba] bg-[#fbf6ea] px-4 py-2 text-sm text-[#6d5420] sm:px-6">
              Sample portal. Clients, orders, certificates, and amounts are demonstration records only.
            </p>
          ) : null}
          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
