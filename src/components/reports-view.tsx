"use client";

import Link from "next/link";
import { formatSar } from "@/lib/format";
import { clientName } from "@/lib/lookups";
import { dashboardMetrics, reportSummaries } from "@/lib/metrics";
import { usePortal } from "@/lib/store";
import { PageHeader } from "@/components/page-header";

function CountCard({ title, rows, hrefFor }: { title: string; rows: { label: string; count: number }[]; hrefFor?: (label: string) => string }) {
  return (
    <section className="rounded-2xl border border-line bg-card p-5">
      <h2 className="text-sm font-semibold text-navy">{title}</h2>
      <ul className="mt-4 divide-y divide-line">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center justify-between py-2 text-sm">
            {hrefFor ? (
              <Link href={hrefFor(row.label)} className="text-navy">
                {row.label}
              </Link>
            ) : (
              <span>{row.label}</span>
            )}
            <span className="tabular-nums font-medium">{row.count}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ReportsView() {
  const { data } = usePortal();
  const reports = reportSummaries(data);
  const metrics = dashboardMetrics(data);
  const maxService = Math.max(...reports.services.map((row) => row.amount), 1);

  return (
    <div className="grid gap-5">
      <PageHeader title="Reports" description="Figures are calculated from the same sample registers as the rest of the portal." />
      <div className="grid gap-4 lg:grid-cols-2">
        <CountCard title="Orders by status" rows={reports.orders} hrefFor={(label) => `/orders?status=${encodeURIComponent(label)}`} />
        <CountCard title="Certificates by status" rows={reports.certificates} hrefFor={(label) => `/certificates?status=${encodeURIComponent(label)}`} />
        <CountCard title="Quotes by status" rows={reports.quotes} hrefFor={(label) => `/quotes?status=${encodeURIComponent(label)}`} />
        <CountCard title="Invoices by status" rows={reports.invoices} hrefFor={(label) => `/invoices?status=${encodeURIComponent(label)}`} />
      </div>
      <section className="rounded-2xl border border-line bg-card p-5">
        <h2 className="text-sm font-semibold text-navy">Billed amount by service</h2>
        <p className="mt-1 text-xs text-muted">Draft invoices are excluded. Invoices without a job are grouped on their own.</p>
        <ul className="mt-4 grid gap-3">
          {reports.services.map((row) => (
            <li key={row.label}>
              <div className="flex items-center justify-between text-sm">
                <span>{row.label}</span>
                <span className="tabular-nums">{formatSar(row.amount)}</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-[#e7eef5]">
                <div className="h-2 rounded-full bg-navy" style={{ width: `${(row.amount / maxService) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-2xl border border-line bg-card p-5">
        <h2 className="text-sm font-semibold text-navy">Open balances</h2>
        <ul className="mt-4 divide-y divide-line">
          {metrics.debtors.map((row) => (
            <li key={row.clientId} className="flex items-center justify-between py-2 text-sm">
              <Link href={`/clients/${row.clientId}`} className="text-navy">
                {clientName(data, row.clientId)}
              </Link>
              <span className="tabular-nums">{formatSar(row.amount)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
