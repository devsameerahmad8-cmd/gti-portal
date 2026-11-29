"use client";

import Link from "next/link";
import { Suspense, useEffect } from "react";
import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  useEffect(() => {
    document.title = `${title} · GTI Inspection Portal`;
  }, [title]);

  return (
    <div className="no-print flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-navy sm:text-3xl">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function PrimaryLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex h-10 items-center rounded-lg bg-navy px-4 text-sm font-medium text-white">
      {children}
    </Link>
  );
}

export function DetailFrame({
  backHref,
  backLabel,
  kicker,
  title,
  badge,
  actions,
  children,
}: {
  backHref: string;
  backLabel: string;
  kicker: string;
  title: string;
  badge?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  useEffect(() => {
    document.title = `${title} · GTI Inspection Portal`;
  }, [title]);

  return (
    <div className="grid gap-5">
      <div className="no-print">
        <Link href={backHref} className="text-sm font-medium text-navy">
          {backLabel}
        </Link>
      </div>
      <div className="no-print flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">{kicker}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-navy sm:text-3xl">{title}</h1>
            {badge}
          </div>
        </div>
        {actions}
      </div>
      {children}
    </div>
  );
}

export function FactGrid({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="bg-card px-4 py-3">
          <dt className="text-xs uppercase tracking-[0.14em] text-muted">{item.label}</dt>
          <dd className="mt-1 text-sm text-ink">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function MissingRecord({ href, label }: { href: string; label: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-card px-6 py-16 text-center">
      <p className="text-sm text-muted">This record is not in the sample register.</p>
      <Link href={href} className="mt-4 inline-flex text-sm font-medium text-navy">
        {label}
      </Link>
    </div>
  );
}

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-card p-5">
      <h2 className="text-sm font-semibold text-navy">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function PageLoading() {
  return <div className="h-40 animate-pulse rounded-2xl bg-white" />;
}

export function PageSuspense({ children }: { children: ReactNode }) {
  return <Suspense fallback={<PageLoading />}>{children}</Suspense>;
}
