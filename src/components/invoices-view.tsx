"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { DataTable } from "@/components/data-table";
import { FormActions, FormError, NumberField, SelectField, TextField } from "@/components/fields";
import { FilterBar } from "@/components/filter-bar";
import { LineItemsEditor, VatBreakdownTable, vatBreakdown } from "@/components/line-items";
import { DetailFrame, FactGrid, MissingRecord, PageHeader, Panel, PrimaryLink } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { useListFilters } from "@/components/use-list-filters";
import { addDays, formatDate, formatSar, inDateRange, includesQuery, riyadhTodayIso } from "@/lib/format";
import { amountOwed, clientName, orderById } from "@/lib/lookups";
import { usePortal } from "@/lib/store";
import { INVOICE_STATUSES, type Invoice, type InvoiceInput } from "@/lib/types";

function toInput(invoice: Invoice): InvoiceInput {
  return {
    clientId: invoice.clientId,
    orderId: invoice.orderId,
    quoteId: invoice.quoteId,
    description: invoice.description,
    amountSar: invoice.amountSar,
    lineItems: invoice.lineItems,
    vatNumber: invoice.vatNumber,
    zatcaUuid: invoice.zatcaUuid,
    sentStatus: invoice.sentStatus,
    status: invoice.status,
    issuedOn: invoice.issuedOn,
    dueOn: invoice.dueOn,
  };
}

export function InvoicesList() {
  const { data } = usePortal();
  const filters = useListFilters();
  const rows = useMemo(() => {
    return data.invoices
      .filter((invoice) => {
        if (filters.status !== "All" && invoice.status !== filters.status) return false;
        if (!inDateRange(invoice.issuedOn, filters.from, filters.to)) return false;
        return includesQuery(filters.search, [invoice.number, invoice.description, clientName(data, invoice.clientId)]);
      })
      .sort((a, b) => {
        if (filters.sort === "date-asc") return a.issuedOn.localeCompare(b.issuedOn);
        if (filters.sort === "amount-desc") return b.amountSar - a.amountSar;
        if (filters.sort === "amount-asc") return a.amountSar - b.amountSar;
        if (filters.sort === "name-asc") return clientName(data, a.clientId).localeCompare(clientName(data, b.clientId));
        return b.issuedOn.localeCompare(a.issuedOn) || b.number.localeCompare(a.number);
      });
  }, [data, filters]);

  return (
    <div className="grid gap-5">
      <PageHeader title="Invoices" description="Sample bills in SAR. Drafts are excluded from billed revenue." action={<PrimaryLink href="/invoices/new">New invoice</PrimaryLink>} />
      <FilterBar
        {...filters}
        onSearch={filters.setSearch}
        onStatus={filters.setStatus}
        onFrom={filters.setFrom}
        onTo={filters.setTo}
        onSort={filters.setSort}
        searchPlaceholder="Search invoice, client, or description"
        statuses={["All", ...INVOICE_STATUSES]}
        sorts={[
          { value: "date-desc", label: "Newest issued" },
          { value: "date-asc", label: "Oldest issued" },
          { value: "amount-desc", label: "Highest amount" },
          { value: "amount-asc", label: "Lowest amount" },
          { value: "name-asc", label: "Client name" },
        ]}
        countLabel={`${rows.length} invoices · ${formatSar(rows.reduce((sum, invoice) => sum + invoice.amountSar, 0))}`}
      />
      <DataTable
        caption="Invoices"
        rows={rows}
        rowKey={(invoice) => invoice.id}
        href={(invoice) => `/invoices/${invoice.id}`}
        empty="No invoices match these filters."
        columns={[
          { key: "number", header: "Invoice", cell: (invoice) => invoice.number },
          { key: "client", header: "Client", cell: (invoice) => clientName(data, invoice.clientId) },
          { key: "description", header: "Description", cell: (invoice) => invoice.description },
          { key: "amount", header: "Amount", cell: (invoice) => formatSar(invoice.amountSar) },
          { key: "date", header: "Issued", cell: (invoice) => formatDate(invoice.issuedOn) },
          { key: "status", header: "Status", cell: (invoice) => <StatusBadge value={invoice.status} /> },
        ]}
      />
    </div>
  );
}

export function InvoiceDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data, updateInvoice, deleteInvoice } = usePortal();
  const invoice = data.invoices.find((item) => item.id === params.id);
  if (!invoice) return <MissingRecord href="/invoices" label="Back to invoices" />;
  const payments = data.payments.filter((payment) => payment.invoiceId === invoice.id);
  const received = payments.filter((payment) => payment.status === "Received").reduce((sum, payment) => sum + payment.amountSar, 0);
  const order = orderById(data, invoice.orderId);

  return (
    <DetailFrame
      backHref="/invoices"
      backLabel="Invoices"
      kicker={invoice.number}
      title={invoice.description}
      badge={<StatusBadge value={invoice.status} />}
      actions={
        <span className="flex flex-wrap gap-2">
          <button
            type="button"
            className="inline-flex h-10 items-center rounded-lg border border-line bg-card px-4 text-sm"
            onClick={() => window.print()}
          >
            Print / PDF
          </button>
          <Link href={`/invoices/${invoice.id}/edit`} className="inline-flex h-10 items-center rounded-lg border border-line bg-card px-4 text-sm">Edit invoice</Link>
          <button
            type="button"
            className="inline-flex h-10 items-center rounded-lg border border-line bg-card px-4 text-sm text-rose-800"
            onClick={() => {
              deleteInvoice(invoice.id);
              router.push("/invoices");
            }}
          >
            Delete invoice
          </button>
        </span>
      }
    >
      <FactGrid
        items={[
          { label: "Client", value: <Link href={`/clients/${invoice.clientId}`} className="text-navy">{clientName(data, invoice.clientId)}</Link> },
          { label: "Amount", value: formatSar(invoice.amountSar) },
          { label: "Open balance", value: formatSar(amountOwed(data, invoice.id)) },
          { label: "Issued", value: formatDate(invoice.issuedOn) },
          { label: "Due", value: formatDate(invoice.dueOn) },
          { label: "Job", value: order ? <Link href={`/orders/${order.id}`} className="text-navy">{order.number}</Link> : "Not linked" },
          { label: "VAT number", value: invoice.vatNumber || "—" },
          { label: "ZATCA UUID", value: invoice.zatcaUuid || "—" },
          { label: "Sent", value: invoice.sentStatus },
        ]}
      />
      <Panel title="Lines and VAT">
        {invoice.lineItems.length > 0 ? (
          <VatBreakdownTable items={invoice.lineItems} total={invoice.amountSar} />
        ) : (
          <p className="text-sm text-muted">Single-amount invoice — no line items. Total {formatSar(invoice.amountSar)}.</p>
        )}
      </Panel>
      <Panel title="Payments">
        <p className="text-sm">
          Received <strong className="tabular-nums">{formatSar(received)}</strong> of {formatSar(invoice.amountSar)}
          {received > 0 && received < invoice.amountSar ? " — partially paid" : received >= invoice.amountSar ? " — fully paid" : " — nothing received yet"}.
        </p>
        {payments.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No payments recorded.</p>
        ) : (
          <ul className="mt-2 grid gap-2 text-sm">
            {payments.map((payment) => (
              <li key={payment.id}>
                <Link href={`/payments/${payment.id}`} className="text-navy">
                  {payment.number} · {formatSar(payment.amountSar)} · {payment.status}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link href={`/payments/new?invoice=${invoice.id}`} className="mt-4 inline-flex text-sm font-medium text-navy">
          Record a payment
        </Link>
      </Panel>
      {invoice.sentStatus !== "Sent (sample)" ? (
        <Panel title="Send">
          <p className="text-sm text-muted">Sample only — this flips the local sent flag; no email is actually sent.</p>
          <button
            type="button"
            className="mt-3 h-10 rounded-lg bg-navy px-4 text-sm font-medium text-white"
            onClick={() => updateInvoice(invoice.id, { ...toInput(invoice), sentStatus: "Sent (sample)" })}
          >
            Mark sent (sample)
          </button>
        </Panel>
      ) : null}
    </DetailFrame>
  );
}

export function InvoiceEdit() {
  const params = useParams<{ id: string }>();
  return <InvoiceForm key={params.id} invoiceId={params.id} />;
}

export function InvoiceForm({ invoiceId }: { invoiceId?: string }) {
  const { data, addInvoice, updateInvoice } = usePortal();
  const router = useRouter();
  const existing = data.invoices.find((invoice) => invoice.id === invoiceId);
  const [form, setForm] = useState<InvoiceInput>(() =>
    existing
      ? toInput(existing)
      : {
          clientId: data.clients[0]?.id ?? "",
          orderId: "",
          quoteId: "",
          description: "",
          amountSar: 0,
          lineItems: [],
          vatNumber: "300000000000003",
          zatcaUuid: crypto.randomUUID(),
          sentStatus: "Not sent",
          status: "Pending",
          issuedOn: riyadhTodayIso(),
          dueOn: addDays(riyadhTodayIso(), 14),
        },
  );
  const [error, setError] = useState("");

  if (invoiceId && !existing) return <MissingRecord href="/invoices" label="Back to invoices" />;

  function submit(event: FormEvent) {
    event.preventDefault();
    const amountSar = form.lineItems.length > 0 ? vatBreakdown(form.lineItems).total : form.amountSar;
    if (!form.clientId || !form.description.trim() || amountSar <= 0 || !form.issuedOn || !form.dueOn) {
      setError("Client, description, amount, issue date, and due date are required.");
      return;
    }
    const payload = { ...form, amountSar };
    if (invoiceId) {
      updateInvoice(invoiceId, payload);
      router.push(`/invoices/${invoiceId}`);
      return;
    }
    const id = addInvoice(payload);
    router.push(`/invoices/${id}`);
  }

  return (
    <div className="grid gap-5">
      <PageHeader title={invoiceId ? "Edit invoice" : "New invoice"} description="Paid is never set by hand — it is worked out from recorded payments. Amounts are SAR." />
      <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-line bg-card p-5 sm:grid-cols-2">
        <FormError>{error}</FormError>
        <SelectField label="Client" value={form.clientId} onChange={(value) => setForm({ ...form, clientId: value })} options={data.clients.map((client) => ({ value: client.id, label: client.name }))} required />
        <SelectField
          label="Linked job"
          value={form.orderId}
          onChange={(value) => setForm({ ...form, orderId: value })}
          options={[{ value: "", label: "No linked job" }, ...data.orders.map((order) => ({ value: order.id, label: `${order.number} · ${order.title}` }))]}
        />
        <TextField label="Description" value={form.description} onChange={(value) => setForm({ ...form, description: value })} required />
        {form.lineItems.length === 0 ? (
          <NumberField label="Amount (SAR)" value={String(form.amountSar)} onChange={(value) => setForm({ ...form, amountSar: Number(value) })} required />
        ) : (
          <p className="grid gap-1 text-sm font-medium text-ink">
            Amount (SAR)
            <span className="flex h-10 items-center rounded-lg border border-line bg-[#f7f9fb] px-3 text-sm tabular-nums text-ink">
              {formatSar(vatBreakdown(form.lineItems).total)} — from line items below
            </span>
          </p>
        )}
        <LineItemsEditor items={form.lineItems} onChange={(lineItems) => setForm({ ...form, lineItems })} />
        <SelectField label="Status" value={form.status} onChange={(value) => setForm({ ...form, status: value as InvoiceInput["status"] })} options={INVOICE_STATUSES.filter((item) => item !== "Paid" || existing?.status === "Paid").map((item) => ({ value: item, label: item }))} />
        <SelectField
          label="Linked quote"
          value={form.quoteId}
          onChange={(value) => setForm({ ...form, quoteId: value })}
          options={[{ value: "", label: "No linked quote" }, ...data.quotes.map((quote) => ({ value: quote.id, label: `${quote.number} · ${quote.title}` }))]}
        />
        <TextField label="VAT number" value={form.vatNumber} onChange={(value) => setForm({ ...form, vatNumber: value })} />
        <TextField label="ZATCA UUID" value={form.zatcaUuid} onChange={(value) => setForm({ ...form, zatcaUuid: value })} />
        <TextField label="Issued" type="date" value={form.issuedOn} onChange={(value) => setForm({ ...form, issuedOn: value })} required />
        <TextField label="Due" type="date" value={form.dueOn} onChange={(value) => setForm({ ...form, dueOn: value })} required />
        <FormActions cancelHref={invoiceId ? `/invoices/${invoiceId}` : "/invoices"} submitLabel={invoiceId ? "Save invoice" : "Create invoice"} />
      </form>
    </div>
  );
}
