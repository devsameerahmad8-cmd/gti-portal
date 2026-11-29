"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { addDays, formatDate, formatSar } from "@/lib/format";
import { amountOwed, clientName } from "@/lib/lookups";
import { usePortal } from "@/lib/store";

const control = "h-10 w-full rounded-lg border border-line bg-white px-3 text-sm";

export function ToolsView() {
  const { data } = usePortal();
  const [code, setCode] = useState("GTI-V-4107");
  const [clientId, setClientId] = useState(data.clients[0]?.id ?? "");
  const [net, setNet] = useState("10000");
  const [issued, setIssued] = useState(() =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Karachi",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date()),
  );
  const [terms, setTerms] = useState("14");

  const certificate = useMemo(
    () => data.certificates.find((item) => item.verificationCode.toLowerCase() === code.trim().toLowerCase()),
    [code, data.certificates],
  );
  const balance = data.invoices.filter((invoice) => invoice.clientId === clientId).reduce((sum, invoice) => sum + amountOwed(data, invoice.id), 0);
  const netAmount = Number(net) || 0;
  const vat = Math.round(netAmount * 0.15);
  const due = issued ? addDays(issued, Number(terms) || 0) : "";

  return (
    <div className="grid gap-5">
      <PageHeader title="Tools" description="Lookups and worksheets for the sample books. The VAT line is a calculator only." />
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/tools/load-test" className="rounded-2xl border border-line bg-card p-4 shadow-sm transition-colors hover:border-navy/25">
          <p className="text-sm font-medium text-navy">Load-test calculator</p>
          <p className="mt-1 text-xs text-muted">Sample proof-load worksheet</p>
        </Link>
        <Link href="/tools/standards" className="rounded-2xl border border-line bg-card p-4 shadow-sm transition-colors hover:border-navy/25">
          <p className="text-sm font-medium text-navy">Standards reference</p>
          <p className="mt-1 text-xs text-muted">Sample method notes by discipline</p>
        </Link>
      </div>
      <section className="grid gap-4 lg:grid-cols-2">
        <form className="rounded-2xl border border-line bg-card p-5" onSubmit={(event) => event.preventDefault()}>
          <h2 className="text-sm font-semibold text-navy">Certificate code lookup</h2>
          <label className="mt-4 grid gap-1 text-sm">
            Verification code
            <input value={code} onChange={(event) => setCode(event.target.value)} className={control} />
          </label>
          <div className="mt-4 text-sm">
            {!certificate ? (
              <p className="text-muted">No sample certificate uses that code.</p>
            ) : (
              <p>
                <Link href={`/certificates/${certificate.id}`} className="font-medium text-navy">
                  {certificate.number}
                </Link>{" "}
                <StatusBadge value={certificate.status} />
                <span className="mt-2 block text-muted">{certificate.title}</span>
              </p>
            )}
          </div>
        </form>
        <form className="rounded-2xl border border-line bg-card p-5" onSubmit={(event) => event.preventDefault()}>
          <h2 className="text-sm font-semibold text-navy">Client balance</h2>
          <label className="mt-4 grid gap-1 text-sm">
            Client
            <select value={clientId} onChange={(event) => setClientId(event.target.value)} className={control}>
              {data.clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
          </label>
          <p className="mt-4 text-2xl font-semibold tabular-nums text-navy">{formatSar(balance)}</p>
          <p className="mt-1 text-xs text-muted">Open pending and overdue balance for {clientName(data, clientId)}.</p>
        </form>
        <form className="rounded-2xl border border-line bg-card p-5" onSubmit={(event) => event.preventDefault()}>
          <h2 className="text-sm font-semibold text-navy">VAT worksheet</h2>
          <p className="mt-1 text-xs text-muted">Uses a 15% worksheet rate. This is not a tax filing.</p>
          <label className="mt-4 grid gap-1 text-sm">
            Net amount (SAR)
            <input type="number" min="0" value={net} onChange={(event) => setNet(event.target.value)} className={control} />
          </label>
          <dl className="mt-4 grid gap-2 text-sm">
            <div className="flex justify-between"><dt>VAT</dt><dd className="tabular-nums">{formatSar(vat)}</dd></div>
            <div className="flex justify-between font-medium"><dt>Gross</dt><dd className="tabular-nums">{formatSar(netAmount + vat)}</dd></div>
          </dl>
        </form>
        <form className="rounded-2xl border border-line bg-card p-5" onSubmit={(event) => event.preventDefault()}>
          <h2 className="text-sm font-semibold text-navy">Due date helper</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">
              Issued
              <input type="date" value={issued} onChange={(event) => setIssued(event.target.value)} className={control} />
            </label>
            <label className="grid gap-1 text-sm">
              Terms (days)
              <input type="number" min="0" value={terms} onChange={(event) => setTerms(event.target.value)} className={control} />
            </label>
          </div>
          <p className="mt-4 text-sm">Due on <span className="font-semibold text-navy">{formatDate(due)}</span></p>
        </form>
      </section>
    </div>
  );
}
