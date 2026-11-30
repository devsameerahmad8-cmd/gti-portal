import { addDays, formatDay, formatMonth, monthEnd, monthKey, monthStart, riyadhTodayIso } from "@/lib/format";
import { amountOwed, certificatesForClient, ordersWithoutInvoice } from "@/lib/lookups";
import type { Invoice, PortalData } from "@/lib/types";

export type ChartRange = "Daily" | "Weekly" | "Monthly" | "Yearly";

export type ChartPoint = {
  label: string;
  amount: number;
};

/** Months present in the books, newest first, always including the current month. */
export function availableMonths(data: PortalData): string[] {
  const keys = new Set<string>([monthKey(riyadhTodayIso())]);
  data.invoices.forEach((invoice) => keys.add(monthKey(invoice.issuedOn)));
  data.orders.forEach((order) => keys.add(monthKey(order.date)));
  data.quotes.forEach((quote) => keys.add(monthKey(quote.issuedOn)));
  return [...keys].sort().reverse();
}

function inMonth(iso: string, key: string) {
  return iso >= monthStart(key) && iso <= monthEnd(key);
}

function billed(invoices: Invoice[]) {
  return invoices.filter((invoice) => invoice.status !== "Draft");
}

export function dashboardMetrics(data: PortalData, month = monthKey(riyadhTodayIso())) {
  const monthInvoices = billed(data.invoices).filter((invoice) => inMonth(invoice.issuedOn, month));
  const settled = monthInvoices
    .filter((invoice) => invoice.status === "Paid")
    .reduce((sum, invoice) => sum + invoice.amountSar, 0);
  const received = data.payments
    .filter((payment) => payment.status === "Received" && inMonth(payment.paidOn, month))
    .reduce((sum, payment) => sum + payment.amountSar, 0);
  const pending = data.invoices
    .filter((invoice) => invoice.status === "Pending")
    .reduce((sum, invoice) => sum + amountOwed(data, invoice.id), 0);
  const overdue = data.invoices
    .filter((invoice) => invoice.status === "Overdue")
    .reduce((sum, invoice) => sum + amountOwed(data, invoice.id), 0);

  const debtors = data.clients
    .map((client) => ({
      clientId: client.id,
      amount: data.invoices
        .filter((invoice) => invoice.clientId === client.id)
        .reduce((sum, invoice) => sum + amountOwed(data, invoice.id), 0),
      certificates: certificatesForClient(data, client.id),
    }))
    .filter((row) => row.amount > 0)
    .sort((a, b) => b.amount - a.amount || a.clientId.localeCompare(b.clientId));

  const recentOrders = [...data.orders].sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number)).slice(0, 6);

  const billedAmount = monthInvoices.reduce((sum, invoice) => sum + invoice.amountSar, 0);

  return {
    cards: {
      waitingCertificates: data.certificates.filter((certificate) => certificate.status === "Waiting" && inMonth(certificate.openedOn, month)).length,
      quotesWaiting: data.quotes.filter((quote) => quote.status === "Sent" && inMonth(quote.issuedOn, month)).length,
      workToInvoice: ordersWithoutInvoice(data).filter((order) => inMonth(order.date, month)).length,
      recordsToFix: data.orders.filter((order) => order.recordIssue && inMonth(order.date, month)).length,
      newOrders: data.orders.filter((order) => order.status === "New" && inMonth(order.date, month)).length,
    },
    revenue: {
      billed: billedAmount,
      settled,
      received,
      pending,
      overdue,
      outstanding: pending + overdue,
      completedOrders: data.orders.filter((order) => order.status === "Completed" && inMonth(order.date, month)).length,
      totalOrders: data.orders.length,
    },
    recentOrders,
    debtors,
  };
}

function sumOn(invoices: Invoice[], match: (iso: string) => boolean) {
  return billed(invoices)
    .filter((invoice) => match(invoice.issuedOn))
    .reduce((sum, invoice) => sum + invoice.amountSar, 0);
}

function weekStart(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  utc.setUTCDate(utc.getUTCDate() - utc.getUTCDay());
  return utc.toISOString().slice(0, 10);
}

export function revenueSeries(data: PortalData, range: ChartRange): ChartPoint[] {
  if (range === "Daily") {
    return Array.from({ length: 14 }, (_, index) => {
      const iso = addDays(riyadhTodayIso(), index - 13);
      return { label: formatDay(iso), amount: sumOn(data.invoices, (issued) => issued === iso) };
    });
  }

  if (range === "Weekly") {
    const start = weekStart(riyadhTodayIso());
    return Array.from({ length: 8 }, (_, index) => {
      const iso = addDays(start, (index - 7) * 7);
      const end = addDays(iso, 6);
      return {
        label: formatDay(iso),
        amount: sumOn(data.invoices, (issued) => issued >= iso && issued <= end),
      };
    });
  }

  if (range === "Yearly") {
    const years = [...new Set(billed(data.invoices).map((invoice) => invoice.issuedOn.slice(0, 4)))].sort();
    return years.map((year) => ({
      label: year,
      amount: sumOn(data.invoices, (issued) => issued.startsWith(year)),
    }));
  }

  return Array.from({ length: 6 }, (_, index) => {
    const iso = addDays(monthStart(monthKey(riyadhTodayIso())), 0);
    const [year, month] = iso.split("-").map(Number);
    const shifted = new Date(Date.UTC(year, month - 1 - (5 - index), 1));
    const key = `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}`;
    return {
      label: formatMonth(`${key}-01`),
      amount: sumOn(data.invoices, (issued) => issued.startsWith(key)),
    };
  });
}

export function reportSummaries(data: PortalData) {
  const countBy = <T extends string>(values: T[]) => {
    const map = new Map<T, number>();
    values.forEach((value) => map.set(value, (map.get(value) ?? 0) + 1));
    return [...map.entries()].map(([label, count]) => ({ label, count }));
  };

  const serviceTotals = new Map<string, number>();
  billed(data.invoices).forEach((invoice) => {
    const order = data.orders.find((item) => item.id === invoice.orderId);
    const key = order?.serviceType ?? "Not tied to a job";
    serviceTotals.set(key, (serviceTotals.get(key) ?? 0) + invoice.amountSar);
  });

  return {
    orders: countBy(data.orders.map((order) => order.status)),
    certificates: countBy(data.certificates.map((certificate) => certificate.status)),
    quotes: countBy(data.quotes.map((quote) => quote.status)),
    invoices: countBy(data.invoices.map((invoice) => invoice.status)),
    services: [...serviceTotals.entries()]
      .map(([label, amount]) => ({ label, amount }))
      .sort((a, b) => b.amount - a.amount),
  };
}
