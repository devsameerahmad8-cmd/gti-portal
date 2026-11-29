"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DataTable } from "@/components/data-table";
import { RevenueChart } from "@/components/revenue-chart";
import { StatusBadge } from "@/components/status-badge";
import { formatDate, formatLong, formatSar, greetingForHour, karachiHour, karachiTodayIso } from "@/lib/format";
import { clientName } from "@/lib/lookups";
import { dashboardMetrics } from "@/lib/metrics";
import { SAMPLE_MONTH_END, SAMPLE_MONTH_START, SAMPLE_TODAY } from "@/lib/seed";
import { usePortal } from "@/lib/store";

const month = `from=${SAMPLE_MONTH_START}&to=${SAMPLE_MONTH_END}`;

const cards = [
  {
    key: "waitingCertificates" as const,
    label: "Certificates waiting for review",
    href: `/certificates?status=Waiting&${month}`,
    tone: "bg-amber-500",
  },
  {
    key: "quotesWaiting" as const,
    label: "Quotes waiting for an answer",
    href: `/quotes?status=Sent&${month}`,
    tone: "bg-sky-600",
  },
  {
    key: "workToInvoice" as const,
    label: "Work to invoice",
    href: `/orders?status=To%20invoice&${month}`,
    tone: "bg-navy",
  },
  {
    key: "recordsToFix" as const,
    label: "Records that need fixing",
    href: `/orders?status=Needs%20a%20fix&${month}`,
    tone: "bg-rose-700",
  },
  {
    key: "newOrders" as const,
    label: "New orders",
    href: `/orders?status=New&${month}`,
    tone: "bg-sand",
  },
];

export function DashboardView() {
  const { data } = usePortal();
  const metrics = dashboardMetrics(data);
  const [greeting, setGreeting] = useState("Welcome");
  const [today, setToday] = useState(formatLong(SAMPLE_TODAY));

  useEffect(() => {
    document.title = "Dashboard · GTI Inspection Portal";
    queueMicrotask(() => {
      setGreeting(greetingForHour(karachiHour()));
      setToday(formatLong(karachiTodayIso()));
    });
  }, []);

  const revenue = [
    {
      label: "Settled",
      value: formatSar(metrics.revenue.settled),
      caption: "Paid invoices issued this month",
      href: `/invoices?status=Paid&${month}`,
    },
    {
      label: "Received",
      value: formatSar(metrics.revenue.received),
      caption: "Payments marked received this month",
      href: `/payments?status=Received&${month}`,
    },
    {
      label: "Pending",
      value: formatSar(metrics.revenue.pending),
      caption: "Open pending balance",
      href: "/invoices?status=Pending",
    },
    {
      label: "Overdue",
      value: formatSar(metrics.revenue.overdue),
      caption: "Open overdue balance",
      href: "/invoices?status=Overdue",
    },
    {
      label: "Processed completed orders",
      value: String(metrics.revenue.completedOrders),
      caption: "Completed jobs this month",
      href: `/orders?status=Completed&${month}`,
    },
  ];

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-navy/70">{greeting}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-navy">Manager desk</h1>
          <p className="mt-2 text-sm text-muted">{today}</p>
        </div>
        <p className="rounded-full border border-line bg-card px-4 py-2 text-sm text-ink">
          This month · {formatDate(SAMPLE_MONTH_START)} – {formatDate(SAMPLE_MONTH_END)}
        </p>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((card) => (
          <Link key={card.key} href={card.href} className="rounded-2xl border border-line bg-card p-4 shadow-sm">
            <span className={`mb-4 block h-1 w-10 rounded-full ${card.tone}`} />
            <p className="min-h-10 text-sm leading-5 text-muted">{card.label}</p>
            <p className="mt-3 text-3xl font-semibold tabular-nums tracking-tight text-navy">{metrics.cards[card.key]}</p>
          </Link>
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-5">
        <div className="rounded-2xl border border-line bg-card p-5 xl:col-span-2">
          <h2 className="text-sm font-semibold text-navy">Revenue (billed)</h2>
          <p className="mt-1 text-xs leading-5 text-muted">Settled and received use this month. Pending and overdue are the open balances.</p>
          <dl className="mt-4 divide-y divide-line">
            {revenue.map((item) => (
              <div key={item.label} className="flex items-start justify-between gap-4 py-3">
                <div>
                  <dt className="text-sm text-ink">{item.label}</dt>
                  <dd className="text-xs text-muted">{item.caption}</dd>
                </div>
                <Link href={item.href} className="text-right text-sm font-semibold tabular-nums text-navy">
                  {item.value}
                </Link>
              </div>
            ))}
          </dl>
        </div>
        <div className="xl:col-span-3">
          <RevenueChart />
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-5">
        <div className="grid gap-3 xl:col-span-3">
          <h2 className="text-sm font-semibold text-navy">Recent orders</h2>
          <DataTable
            caption="Recent orders"
            rows={metrics.recentOrders}
            rowKey={(order) => order.id}
            href={(order) => `/orders/${order.id}`}
            empty="No sample orders yet."
            columns={[
              { key: "client", header: "Client", cell: (order) => clientName(data, order.clientId) },
              { key: "service", header: "Service", cell: (order) => order.serviceType },
              { key: "date", header: "Date", cell: (order) => formatDate(order.date) },
              { key: "status", header: "Status", cell: (order) => <StatusBadge value={order.status} /> },
            ]}
          />
        </div>
        <div className="xl:col-span-2">
          <h2 className="text-sm font-semibold text-navy">Who owes us</h2>
          <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-card">
            {metrics.debtors.length === 0 ? (
              <p className="px-4 py-8 text-sm text-muted">No open balances in the sample books.</p>
            ) : (
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Clients with an open balance</caption>
                <thead className="bg-[#f7f9fb] text-xs uppercase tracking-[0.14em] text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Client</th>
                    <th className="px-4 py-3 font-medium">Amount</th>
                    <th className="px-4 py-3 font-medium">Certificates</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.debtors.map((row) => (
                    <tr key={row.clientId} className="border-t border-line">
                      <td className="px-4 py-3">
                        <Link href={`/clients/${row.clientId}`} className="font-medium text-navy">
                          {clientName(data, row.clientId)}
                        </Link>
                      </td>
                      <td className="px-4 py-3 tabular-nums">{formatSar(row.amount)}</td>
                      <td className="px-4 py-3 tabular-nums">{row.certificates}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
