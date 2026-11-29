"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Icon, type IconName } from "@/components/icons";
import { RevenueChart } from "@/components/revenue-chart";
import { StatusBadge } from "@/components/status-badge";
import { formatDate, formatMonth, formatSar } from "@/lib/format";
import { clientName } from "@/lib/lookups";
import { dashboardMetrics } from "@/lib/metrics";
import { SAMPLE_MONTH_END, SAMPLE_MONTH_START } from "@/lib/seed";
import { usePortal } from "@/lib/store";

const month = `from=${SAMPLE_MONTH_START}&to=${SAMPLE_MONTH_END}`;
const reportingMonth = formatMonth(SAMPLE_MONTH_START);
const reportingPeriod = `${formatDate(SAMPLE_MONTH_START)} – ${formatDate(SAMPLE_MONTH_END)}`;

const cards: {
  key: "waitingCertificates" | "quotesWaiting" | "workToInvoice" | "recordsToFix" | "newOrders";
  label: string;
  href: string;
  icon: IconName;
}[] = [
  {
    key: "waitingCertificates",
    label: "Certificates to review",
    href: `/certificates?status=Waiting&${month}`,
    icon: "seal",
  },
  {
    key: "quotesWaiting",
    label: "Quotes awaiting response",
    href: `/quotes?status=Sent&${month}`,
    icon: "file",
  },
  {
    key: "workToInvoice",
    label: "Work to invoice",
    href: `/orders?status=To%20invoice&${month}`,
    icon: "invoice",
  },
  {
    key: "recordsToFix",
    label: "Records to correct",
    href: `/orders?status=Needs%20a%20fix&${month}`,
    icon: "wrench",
  },
  {
    key: "newOrders",
    label: "New orders",
    href: `/orders?status=New&${month}`,
    icon: "clipboard",
  },
];

export function DashboardView() {
  const { data } = usePortal();
  const metrics = dashboardMetrics(data);

  useEffect(() => {
    document.title = "Dashboard · GTI Inspection Portal";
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
      caption: "Payments recorded this month",
      href: `/payments?status=Received&${month}`,
    },
    {
      label: "Pending",
      value: formatSar(metrics.revenue.pending),
      caption: "Remaining balance on pending invoices",
      href: "/invoices?status=Pending",
    },
    {
      label: "Overdue",
      value: formatSar(metrics.revenue.overdue),
      caption: "Remaining balance on overdue invoices",
      href: "/invoices?status=Overdue",
    },
    {
      label: "Completed orders",
      value: String(metrics.revenue.completedOrders),
      caption: "Jobs completed this month",
      href: `/orders?status=Completed&${month}`,
    },
  ];

  return (
    <div className="grid gap-8">
      <header className="flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-medium tracking-tight text-navy">Inspection operations</h1>
          <p className="mt-2 text-sm text-muted">Orders, certificates and billing at a glance</p>
        </div>
        <div className="rounded-xl border border-line bg-card px-4 py-3">
          <p className="text-xs font-medium text-muted">Reporting period</p>
          <p className="mt-1 text-sm font-medium text-ink">{reportingMonth}</p>
          <p className="mt-1 text-xs tabular-nums text-muted">{reportingPeriod}</p>
        </div>
      </header>

      <section aria-labelledby="work-queue-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="work-queue-heading" className="text-base font-medium text-navy">Work queue</h2>
            <p className="mt-1 text-sm text-muted">Items for the current reporting period</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {cards.map((card) => (
            <Link
              key={card.key}
              href={card.href}
              className="group rounded-xl border border-line bg-card p-4 shadow-sm transition-colors hover:border-navy/25 hover:bg-[#fbfcfd] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
            >
              <span className="flex items-center gap-2 text-sm leading-5 text-muted">
                <Icon name={card.icon} className="h-4 w-4 shrink-0" />
                <span>{card.label}</span>
              </span>
              <span className="mt-4 block text-3xl font-medium tabular-nums tracking-tight text-navy">
                {metrics.cards[card.key]}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        <div className="rounded-2xl border border-line bg-card p-5 xl:col-span-1">
          <h2 className="text-base font-medium text-navy">Billing summary</h2>
          <p className="mt-1 text-sm text-muted">Balances and activity for the sample period</p>
          <dl className="mt-4 divide-y divide-line">
            {revenue.map((item) => (
              <div key={item.label} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <dt className="text-sm text-ink">{item.label}</dt>
                  <dd className="mt-0.5 text-xs leading-4 text-muted">{item.caption}</dd>
                </div>
                <Link
                  href={item.href}
                  className="shrink-0 text-right text-sm font-medium tabular-nums text-navy hover:underline"
                >
                  {item.value}
                </Link>
              </div>
            ))}
          </dl>
        </div>
        <div className="xl:col-span-2">
          <RevenueChart />
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-5">
        <div className="grid content-start gap-3 xl:col-span-3">
          <div>
            <h2 className="text-base font-medium text-navy">Recent orders</h2>
            <p className="mt-1 text-sm text-muted">Latest sample jobs in the portal</p>
          </div>
          {metrics.recentOrders.length === 0 ? (
            <div className="rounded-2xl border border-line bg-card px-6 py-14 text-center">
              <p className="text-sm text-muted">No sample orders to show</p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-hidden rounded-2xl border border-line bg-card md:block">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] table-fixed text-left text-sm">
                    <caption className="sr-only">Recent sample orders</caption>
                    <colgroup>
                      <col className="w-[40%]" />
                      <col className="w-[25%]" />
                      <col className="w-[17%]" />
                      <col className="w-[18%]" />
                    </colgroup>
                    <thead className="bg-[#f7f9fb] text-xs text-muted">
                      <tr>
                        <th scope="col" className="px-4 py-3 font-medium">Job</th>
                        <th scope="col" className="px-4 py-3 font-medium">Service</th>
                        <th scope="col" className="px-4 py-3 font-medium">Date</th>
                        <th scope="col" className="px-4 py-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics.recentOrders.map((order) => (
                        <tr key={order.id} className="border-t border-line">
                          <td className="px-4 py-3 align-middle">
                            <Link href={`/orders/${order.id}`} className="font-medium text-navy hover:underline">
                              {order.number}
                            </Link>
                            <p className="mt-0.5 truncate text-xs text-muted">{clientName(data, order.clientId)}</p>
                          </td>
                          <td className="px-4 py-3 align-middle text-ink">{order.serviceType}</td>
                          <td className="px-4 py-3 align-middle tabular-nums text-ink">{formatDate(order.date)}</td>
                          <td className="px-4 py-3 align-middle"><StatusBadge value={order.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card md:hidden">
                {metrics.recentOrders.map((order) => (
                  <li key={order.id}>
                    <Link href={`/orders/${order.id}`} className="block px-4 py-4 transition-colors hover:bg-[#f7f9fb]">
                      <span className="flex items-center justify-between gap-3">
                        <span className="font-medium text-navy">{order.number}</span>
                        <StatusBadge value={order.status} />
                      </span>
                      <span className="mt-1 block truncate text-sm text-ink">{clientName(data, order.clientId)}</span>
                      <span className="mt-2 flex justify-between gap-3 text-xs text-muted">
                        <span>{order.serviceType}</span>
                        <span className="tabular-nums">{formatDate(order.date)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="xl:col-span-2">
          <div>
            <h2 className="text-base font-medium text-navy">Open client balances</h2>
            <p className="mt-1 text-sm text-muted">Outstanding amounts by sample account</p>
          </div>
          <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-card">
            {metrics.debtors.length === 0 ? (
              <p className="px-4 py-8 text-sm text-muted">No open balances in the sample records</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[360px] text-left text-sm">
                  <caption className="sr-only">Clients with an open balance</caption>
                  <thead className="bg-[#f7f9fb] text-xs text-muted">
                    <tr>
                      <th scope="col" className="px-3 py-3 font-medium sm:px-4">Client</th>
                      <th scope="col" className="px-3 py-3 font-medium sm:px-4">Balance</th>
                      <th scope="col" className="px-3 py-3 font-medium sm:px-4">Certificates</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.debtors.map((row) => (
                      <tr key={row.clientId} className="border-t border-line">
                        <td className="px-3 py-3 sm:px-4">
                          <Link href={`/clients/${row.clientId}`} className="font-medium text-navy hover:underline">
                            {clientName(data, row.clientId)}
                          </Link>
                        </td>
                        <td className="px-3 py-3 tabular-nums text-ink sm:px-4">{formatSar(row.amount)}</td>
                        <td className="px-3 py-3 tabular-nums text-ink sm:px-4">{row.certificates}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
