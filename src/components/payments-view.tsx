"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { DataTable } from "@/components/data-table";
import { FormActions, FormError, NumberField, SelectField, TextField } from "@/components/fields";
import { FilterBar } from "@/components/filter-bar";
import { DetailFrame, FactGrid, MissingRecord, PageHeader, Panel, PrimaryLink } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { useListFilters } from "@/components/use-list-filters";
import { formatDate, formatSar, inDateRange, includesQuery, riyadhTodayIso } from "@/lib/format";
import { clientName, invoiceById } from "@/lib/lookups";
import { usePortal } from "@/lib/store";
import { PAYMENT_METHODS, PAYMENT_STATUSES, type PaymentInput, type PaymentStatus } from "@/lib/types";

export function PaymentsList() {
  const { data } = usePortal();
  const filters = useListFilters();
  const rows = useMemo(() => {
    return data.payments
      .filter((payment) => {
        if (filters.status !== "All" && payment.status !== filters.status) return false;
        if (!inDateRange(payment.paidOn, filters.from, filters.to)) return false;
        const invoice = invoiceById(data, payment.invoiceId);
        return includesQuery(filters.search, [payment.number, payment.reference, payment.method, clientName(data, payment.clientId), invoice?.number ?? ""]);
      })
      .sort((a, b) => {
        if (filters.sort === "date-asc") return a.paidOn.localeCompare(b.paidOn);
        if (filters.sort === "amount-desc") return b.amountSar - a.amountSar;
        if (filters.sort === "amount-asc") return a.amountSar - b.amountSar;
        return b.paidOn.localeCompare(a.paidOn) || b.number.localeCompare(a.number);
      });
  }, [data, filters]);

  return (
    <div className="grid gap-5">
      <PageHeader title="Payments" description="Sample receipts in SAR. Pending and failed items are not counted as received." action={<PrimaryLink href="/payments/new">Record payment</PrimaryLink>} />
      <FilterBar
        {...filters}
        onSearch={filters.setSearch}
        onStatus={filters.setStatus}
        onFrom={filters.setFrom}
        onTo={filters.setTo}
        onSort={filters.setSort}
        searchPlaceholder="Search payment, client, or reference"
        statuses={["All", ...PAYMENT_STATUSES]}
        sorts={[
          { value: "date-desc", label: "Newest date" },
          { value: "date-asc", label: "Oldest date" },
          { value: "amount-desc", label: "Highest amount" },
          { value: "amount-asc", label: "Lowest amount" },
        ]}
        countLabel={`${rows.length} payments`}
      />
      <DataTable
        caption="Payments"
        rows={rows}
        rowKey={(payment) => payment.id}
        href={(payment) => `/payments/${payment.id}`}
        empty="No payments match these filters."
        columns={[
          { key: "number", header: "Payment", cell: (payment) => payment.number },
          { key: "client", header: "Client", cell: (payment) => clientName(data, payment.clientId) },
          { key: "amount", header: "Amount", cell: (payment) => formatSar(payment.amountSar) },
          { key: "date", header: "Date", cell: (payment) => formatDate(payment.paidOn) },
          { key: "method", header: "Method", cell: (payment) => payment.method },
          { key: "status", header: "Status", cell: (payment) => <StatusBadge value={payment.status} /> },
        ]}
      />
    </div>
  );
}

export function PaymentDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data, updatePaymentStatus, voidPayment, deletePayment } = usePortal();
  const payment = data.payments.find((item) => item.id === params.id);
  if (!payment) return <MissingRecord href="/payments" label="Back to payments" />;
  const invoice = invoiceById(data, payment.invoiceId);

  return (
    <DetailFrame
      backHref="/payments"
      backLabel="Payments"
      kicker={payment.number}
      title={formatSar(payment.amountSar)}
      badge={<StatusBadge value={payment.status} />}
      actions={
        <span className="flex flex-wrap gap-2">
          <Link href={`/payments/${payment.id}/edit`} className="inline-flex h-10 items-center rounded-lg border border-line bg-card px-4 text-sm">Edit payment</Link>
          {payment.status !== "Void" ? (
            <button
              type="button"
              className="inline-flex h-10 items-center rounded-lg border border-line bg-card px-4 text-sm text-amber-900"
              onClick={() => voidPayment(payment.id)}
            >
              Void payment
            </button>
          ) : null}
          <button
            type="button"
            className="inline-flex h-10 items-center rounded-lg border border-line bg-card px-4 text-sm text-rose-800"
            onClick={() => {
              deletePayment(payment.id);
              router.push("/payments");
            }}
          >
            Delete payment
          </button>
        </span>
      }
    >
      <FactGrid
        items={[
          { label: "Client", value: <Link href={`/clients/${payment.clientId}`} className="text-navy">{clientName(data, payment.clientId)}</Link> },
          { label: "Invoice", value: invoice ? <Link href={`/invoices/${invoice.id}`} className="text-navy">{invoice.number}</Link> : "—" },
          { label: "Method", value: payment.method },
          { label: "Date", value: formatDate(payment.paidOn) },
          { label: "Reference", value: payment.reference },
          { label: "Status", value: payment.status },
        ]}
      />
      <Panel title="Note">
        <p className="text-sm leading-6">{payment.note || "No note on this payment."}</p>
        <label className="mt-4 grid max-w-xs gap-1 text-sm font-medium">
          Update status
          <select
            value={payment.status}
            onChange={(event) => updatePaymentStatus(payment.id, event.target.value as PaymentStatus)}
            className="h-10 rounded-lg border border-line px-3"
          >
            {PAYMENT_STATUSES.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </label>
        <p className="mt-2 text-xs text-muted">A received total that covers the invoice marks that invoice paid.</p>
      </Panel>
    </DetailFrame>
  );
}

export function PaymentEdit() {
  const params = useParams<{ id: string }>();
  return <PaymentForm key={params.id} paymentId={params.id} />;
}

export function PaymentForm({ paymentId }: { paymentId?: string }) {
  const { data, addPayment, updatePayment } = usePortal();
  const router = useRouter();
  const params = useSearchParams();
  const preset = params.get("invoice") ?? data.invoices[0]?.id ?? "";
  const presetInvoice = data.invoices.find((invoice) => invoice.id === preset);
  const existing = data.payments.find((payment) => payment.id === paymentId);
  const [form, setForm] = useState<PaymentInput>(() =>
    existing
      ? {
          invoiceId: existing.invoiceId,
          clientId: existing.clientId,
          amountSar: existing.amountSar,
          status: existing.status,
          method: existing.method,
          paidOn: existing.paidOn,
          reference: existing.reference,
          note: existing.note,
        }
      : {
          invoiceId: preset,
          clientId: presetInvoice?.clientId ?? data.clients[0]?.id ?? "",
          amountSar: presetInvoice?.amountSar ?? 0,
          status: "Received",
          method: "Bank transfer",
          paidOn: riyadhTodayIso(),
          reference: "",
          note: "",
        },
  );
  const [error, setError] = useState("");

  if (paymentId && !existing) return <MissingRecord href="/payments" label="Back to payments" />;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!form.invoiceId || form.amountSar <= 0 || !form.paidOn || !form.reference.trim()) {
      setError("Invoice, amount, date, and reference are required.");
      return;
    }
    if (paymentId) {
      updatePayment(paymentId, form);
      router.push(`/payments/${paymentId}`);
      return;
    }
    const id = addPayment(form);
    router.push(`/payments/${id}`);
  }

  return (
    <div className="grid gap-5">
      <PageHeader title={paymentId ? "Edit payment" : "Record payment"} description="Sample receipt against an invoice. Amounts are SAR." />
      <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-line bg-card p-5 sm:grid-cols-2">
        <FormError>{error}</FormError>
        <SelectField
          label="Invoice"
          value={form.invoiceId}
          onChange={(value) => {
            const invoice = data.invoices.find((item) => item.id === value);
            setForm({ ...form, invoiceId: value, clientId: invoice?.clientId ?? form.clientId, amountSar: invoice?.amountSar ?? form.amountSar });
          }}
          options={data.invoices.map((invoice) => ({ value: invoice.id, label: `${invoice.number} · ${formatSar(invoice.amountSar)} · ${invoice.status}` }))}
          required
        />
        <SelectField label="Client" value={form.clientId} onChange={(value) => setForm({ ...form, clientId: value })} options={data.clients.map((client) => ({ value: client.id, label: client.name }))} />
        <NumberField label="Amount (SAR)" value={String(form.amountSar)} onChange={(value) => setForm({ ...form, amountSar: Number(value) })} required />
        <SelectField label="Status" value={form.status} onChange={(value) => setForm({ ...form, status: value as PaymentInput["status"] })} options={PAYMENT_STATUSES.map((item) => ({ value: item, label: item }))} />
        <SelectField label="Method" value={form.method} onChange={(value) => setForm({ ...form, method: value as PaymentInput["method"] })} options={PAYMENT_METHODS.map((item) => ({ value: item, label: item }))} />
        <TextField label="Date" type="date" value={form.paidOn} onChange={(value) => setForm({ ...form, paidOn: value })} required />
        <TextField label="Reference" value={form.reference} onChange={(value) => setForm({ ...form, reference: value })} required />
        <TextField label="Note" value={form.note} onChange={(value) => setForm({ ...form, note: value })} />
        <FormActions cancelHref={paymentId ? `/payments/${paymentId}` : "/payments"} submitLabel={paymentId ? "Save payment" : "Save payment"} />
      </form>
    </div>
  );
}
