"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { RevenueChart } from "@/components/revenue-chart";
import { StatusBadge } from "@/components/status-badge";
import { answerPortalQuestion } from "@/lib/ask";
import {
  formatDate,
  formatLong,
  formatMonth,
  formatSar,
  greetingForHour,
  monthEnd,
  monthKey,
  monthStart,
  riyadhHour,
  riyadhTodayIso,
} from "@/lib/format";
import { clientName } from "@/lib/lookups";
import { availableMonths, dashboardMetrics } from "@/lib/metrics";
import { usePortal } from "@/lib/store";

const attentionCards: {
  key: "waitingCertificates" | "quotesWaiting" | "workToInvoice" | "recordsToFix" | "newOrders";
  label: string;
  href: string;
  icon: IconName;
}[] = [
  {
    key: "waitingCertificates",
    label: "Certificates to review",
    href: "/certificates?status=Waiting",
    icon: "seal",
  },
  {
    key: "quotesWaiting",
    label: "Quotes awaiting response",
    href: "/quotes?status=Sent",
    icon: "file",
  },
  {
    key: "workToInvoice",
    label: "Work to invoice",
    href: "/orders?status=To%20invoice",
    icon: "invoice",
  },
  {
    key: "recordsToFix",
    label: "Records to correct",
    href: "/orders?status=Needs%20a%20fix",
    icon: "wrench",
  },
  {
    key: "newOrders",
    label: "New orders",
    href: "/orders?status=New",
    icon: "clipboard",
  },
];

export function DashboardView() {
  const { data } = usePortal();
  const [period, setPeriod] = useState(() => monthKey(riyadhTodayIso()));
  const periods = availableMonths(data);
  const month = `from=${monthStart(period)}&to=${monthEnd(period)}`;
  const reportingMonth = formatMonth(monthStart(period));
  const reportingPeriod = `${formatDate(monthStart(period))} - ${formatDate(monthEnd(period))}`;
  const metrics = dashboardMetrics(data, period);
  const [greeting] = useState(() => greetingForHour(riyadhHour()));
  const [todayIso] = useState(() => riyadhTodayIso());
  const [ask, setAsk] = useState("");
  const [askQuestion, setAskQuestion] = useState("");
  const [askNote, setAskNote] = useState("");

  useEffect(() => {
    document.title = "Dashboard · GTI Inspection Portal";
  }, []);

  const summaryCards = [
    {
      label: "Revenue",
      value: formatSar(metrics.revenue.billed),
      caption: "Billed this period",
      href: `/invoices?${month}`,
      accent: true,
    },
    {
      label: "Settled",
      value: formatSar(metrics.revenue.settled),
      caption: "Paid invoices issued this month",
      href: `/invoices?status=Paid&${month}`,
      accent: false,
    },
    {
      label: "Received",
      value: formatSar(metrics.revenue.received),
      caption: "Payments recorded this month",
      href: `/payments?status=Received&${month}`,
      accent: false,
    },
    {
      label: "Pending",
      value: formatSar(metrics.revenue.pending),
      caption: "Remaining balance on pending invoices",
      href: "/invoices?status=Pending",
      accent: false,
    },
    {
      label: "Overdue",
      value: formatSar(metrics.revenue.overdue),
      caption: "Remaining balance on overdue invoices",
      href: "/invoices?status=Overdue",
      accent: false,
    },
    {
      label: "Processed",
      value: String(metrics.revenue.completedOrders),
      caption: "Completed orders this month",
      href: `/orders?status=Completed&${month}`,
      accent: false,
    },
  ];

  const attentionTotal =
    metrics.cards.waitingCertificates +
    metrics.cards.quotesWaiting +
    metrics.cards.workToInvoice +
    metrics.cards.recordsToFix +
    metrics.cards.newOrders;

  function onAsk(event: FormEvent) {
    event.preventDefault();
    const q = ask.trim();
    if (!q) {
      setAskQuestion("");
      setAskNote("Enter a short question about sample orders, certificates, or billing");
      return;
    }
    setAskQuestion(q);
    setAskNote(answerPortalQuestion(data, q));
  }

  return (
    <div className="mx-auto grid max-w-[1440px] gap-6">
      <header className="grid gap-4">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="text-sm text-muted">{formatLong(todayIso)}</p>
            <h1 className="mt-2 text-3xl font-medium tracking-tight text-navy">
              {greeting}, Manager desk
            </h1>
            <p className="mt-2 text-sm text-muted">
              Reporting period {reportingMonth} · {reportingPeriod}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-card px-4 py-3 shadow-sm">
            <label className="grid gap-1 text-xs font-medium text-muted">
              Reporting period
              <select
                value={period}
                onChange={(event) => setPeriod(event.target.value)}
                className="h-9 rounded-lg border border-line bg-white px-2 text-sm font-medium text-ink"
              >
                {periods.map((key) => (
                  <option key={key} value={key}>
                    {formatMonth(monthStart(key))}
                  </option>
                ))}
              </select>
            </label>
            <p className="mt-1 text-xs tabular-nums text-muted">{reportingPeriod} · Riyadh time</p>
          </div>
        </div>

        <form
          onSubmit={onAsk}
          className="flex items-center gap-3 rounded-2xl border border-line bg-card px-4 py-3 shadow-sm"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy text-white">
            <Icon name="spark" className="h-4 w-4" />
          </span>
          <label className="min-w-0 flex-1">
            <span className="sr-only">Ask the portal</span>
            <input
              value={ask}
              onChange={(event) => {
                setAsk(event.target.value);
                if (askNote) setAskNote("");
              }}
              placeholder="Ask the portal about sample jobs, certificates, or billing"
              className="h-9 w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted"
            />
          </label>
          <button
            type="submit"
            className="hidden shrink-0 rounded-lg bg-navy px-3 py-2 text-sm font-medium text-white sm:inline-flex"
          >
            Ask
          </button>
        </form>
        {askQuestion || askNote ? (
          <div className="rounded-xl border border-line bg-[#f7f9fb] px-4 py-3">
            {askQuestion ? (
              <>
                <p className="text-xs font-medium text-muted">Your question</p>
                <p className="mt-1 text-sm text-ink">{askQuestion}</p>
              </>
            ) : null}
            {askNote ? (
              <>
                <p className={`text-xs font-medium text-muted ${askQuestion ? "mt-3" : ""}`}>
                  {askQuestion ? "Answer from sample books" : "Note"}
                </p>
                <p className="mt-1 text-sm leading-6 text-navy">{askNote}</p>
              </>
            ) : null}
          </div>
        ) : null}
      </header>

      <section
        aria-labelledby="today-heading"
        className="rounded-2xl border border-line bg-card px-5 py-4 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="today-heading" className="text-base font-medium text-navy">
              Today
            </h2>
            <p className="mt-1 text-sm text-muted">
              {formatLong(todayIso)} · {attentionTotal} items need attention in the sample books
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <p className="tabular-nums text-ink">
              <span className="text-muted">Orders </span>
              {metrics.revenue.totalOrders}
            </p>
            <p className="tabular-nums text-ink">
              <span className="text-muted">Outstanding </span>
              {formatSar(metrics.revenue.outstanding)}
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="needs-attention-heading">
        <div className="mb-3">
          <h2 id="needs-attention-heading" className="text-base font-medium text-navy">
            Needs attention
          </h2>
          <p className="mt-1 text-sm text-muted">Work queue for the current reporting period</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {attentionCards.map((card) => (
            <Link
              key={card.key}
              href={`${card.href}&${month}`}
              className="rounded-2xl border border-line bg-card p-4 shadow-sm transition-colors hover:border-navy/25 hover:bg-[#fbfcfd] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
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

      <section aria-labelledby="billing-summary-heading">
        <div className="mb-3">
          <h2 id="billing-summary-heading" className="sr-only">
            Billing summary
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {summaryCards.map((card) => (
            <Link
              key={card.label}
              href={card.href}
              className={
                card.accent
                  ? "rounded-2xl bg-navy p-4 text-white shadow-sm transition-colors hover:bg-navy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
                  : "rounded-2xl border border-line bg-card p-4 shadow-sm transition-colors hover:border-navy/25 hover:bg-[#fbfcfd] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
              }
            >
              <span className={card.accent ? "block text-sm text-white/70" : "block text-sm text-muted"}>
                {card.label}
              </span>
              <span
                className={
                  card.accent
                    ? "mt-3 block text-2xl font-medium tabular-nums tracking-tight text-white"
                    : "mt-3 block text-2xl font-medium tabular-nums tracking-tight text-navy"
                }
              >
                {card.value}
              </span>
              <span className={card.accent ? "mt-2 block text-xs leading-4 text-white/60" : "mt-2 block text-xs leading-4 text-muted"}>
                {card.caption}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <RevenueChart />
        </div>

        <div className="grid content-start gap-4 xl:col-span-2">
          <div className="rounded-2xl border border-line bg-card shadow-sm">
            <div className="flex items-end justify-between gap-2 border-b border-line px-4 py-3">
              <div>
                <h2 className="text-base font-medium text-navy">Recent Orders</h2>
                <p className="mt-1 text-sm text-muted">Latest sample jobs</p>
              </div>
              <Link href="/orders" className="text-sm font-medium text-navy hover:underline">
                View all
              </Link>
            </div>
            {metrics.recentOrders.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-muted">No sample orders to show</p>
            ) : (
              <ul className="divide-y divide-line">
                {metrics.recentOrders.map((order) => (
                  <li key={order.id}>
                    <Link
                      href={`/orders/${order.id}`}
                      className="block px-4 py-3 transition-colors hover:bg-[#f7f9fb]"
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="min-w-0">
                          <span className="block font-medium text-navy">{order.number}</span>
                          <span className="mt-0.5 block truncate text-xs text-muted">
                            {clientName(data, order.clientId)}
                          </span>
                        </span>
                        <StatusBadge value={order.status} />
                      </span>
                      <span className="mt-2 flex justify-between gap-3 text-xs text-muted">
                        <span>{order.serviceType}</span>
                        <span className="tabular-nums">{formatDate(order.date)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-line bg-card shadow-sm">
            <div className="flex items-end justify-between gap-2 border-b border-line px-4 py-3">
              <div>
                <h2 className="text-base font-medium text-navy">Who owes us</h2>
                <p className="mt-1 text-sm text-muted">Open balances by sample account</p>
              </div>
              <Link href="/clients" className="text-sm font-medium text-navy hover:underline">
                View all
              </Link>
            </div>
            {metrics.debtors.length === 0 ? (
              <p className="px-4 py-8 text-sm text-muted">No open balances in the sample records</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[300px] text-left text-sm">
                  <caption className="sr-only">Clients with an open balance</caption>
                  <thead className="bg-[#f7f9fb] text-xs text-muted">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-medium">
                        Client
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        Balance
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        Certificates
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.debtors.map((row) => (
                      <tr key={row.clientId} className="border-t border-line">
                        <td className="px-4 py-3">
                          <Link href={`/clients/${row.clientId}`} className="font-medium text-navy hover:underline">
                            {clientName(data, row.clientId)}
                          </Link>
                        </td>
                        <td className="px-4 py-3 tabular-nums text-ink">{formatSar(row.amount)}</td>
                        <td className="px-4 py-3 tabular-nums text-ink">{row.certificates}</td>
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
