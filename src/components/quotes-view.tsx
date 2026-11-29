"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { DataTable } from "@/components/data-table";
import { AreaField, FormActions, FormError, NumberField, SelectField, TextField } from "@/components/fields";
import { FilterBar } from "@/components/filter-bar";
import { DetailFrame, FactGrid, MissingRecord, PageHeader, Panel, PrimaryLink } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { useListFilters } from "@/components/use-list-filters";
import { formatDate, formatSar, inDateRange, includesQuery } from "@/lib/format";
import { clientName } from "@/lib/lookups";
import { SAMPLE_TODAY } from "@/lib/seed";
import { usePortal } from "@/lib/store";
import { QUOTE_STATUSES, SERVICE_TYPES, type Quote, type QuoteInput } from "@/lib/types";

function toInput(quote: Quote): QuoteInput {
  return {
    clientId: quote.clientId,
    serviceType: quote.serviceType,
    title: quote.title,
    amountSar: quote.amountSar,
    status: quote.status,
    issuedOn: quote.issuedOn,
    validUntil: quote.validUntil,
    notes: quote.notes,
  };
}

export function QuotesList() {
  const { data } = usePortal();
  const filters = useListFilters();
  const rows = useMemo(() => {
    return data.quotes
      .filter((quote) => {
        if (filters.status !== "All" && quote.status !== filters.status) return false;
        if (!inDateRange(quote.issuedOn, filters.from, filters.to)) return false;
        return includesQuery(filters.search, [quote.number, quote.title, quote.serviceType, clientName(data, quote.clientId)]);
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
      <PageHeader title="Quotes" description="Sample quotations waiting for an answer, accepted, declined, or still in draft." action={<PrimaryLink href="/quotes/new">New quote</PrimaryLink>} />
      <FilterBar
        {...filters}
        onSearch={filters.setSearch}
        onStatus={filters.setStatus}
        onFrom={filters.setFrom}
        onTo={filters.setTo}
        onSort={filters.setSort}
        searchPlaceholder="Search quote, client, or service"
        statuses={["All", ...QUOTE_STATUSES]}
        sorts={[
          { value: "date-desc", label: "Newest date" },
          { value: "date-asc", label: "Oldest date" },
          { value: "amount-desc", label: "Highest amount" },
          { value: "amount-asc", label: "Lowest amount" },
          { value: "name-asc", label: "Client name" },
        ]}
        countLabel={`${rows.length} quotes`}
      />
      <DataTable
        caption="Quotes"
        rows={rows}
        rowKey={(quote) => quote.id}
        href={(quote) => `/quotes/${quote.id}`}
        empty="No quotes match these filters."
        columns={[
          { key: "number", header: "Quote", cell: (quote) => quote.number },
          { key: "client", header: "Client", cell: (quote) => clientName(data, quote.clientId) },
          { key: "title", header: "Title", cell: (quote) => quote.title },
          { key: "amount", header: "Amount", cell: (quote) => formatSar(quote.amountSar) },
          { key: "date", header: "Issued", cell: (quote) => formatDate(quote.issuedOn) },
          { key: "status", header: "Status", cell: (quote) => <StatusBadge value={quote.status} /> },
        ]}
      />
    </div>
  );
}

export function QuoteDetail() {
  const params = useParams<{ id: string }>();
  const { data } = usePortal();
  const quote = data.quotes.find((item) => item.id === params.id);
  if (!quote) return <MissingRecord href="/quotes" label="Back to quotes" />;
  const invoice = data.invoices.find((item) => item.quoteId === quote.id);

  return (
    <DetailFrame
      backHref="/quotes"
      backLabel="Quotes"
      kicker={quote.number}
      title={quote.title}
      badge={<StatusBadge value={quote.status} />}
      actions={<Link href={`/quotes/${quote.id}/edit`} className="inline-flex h-10 items-center rounded-lg border border-line bg-card px-4 text-sm">Edit quote</Link>}
    >
      <FactGrid
        items={[
          { label: "Client", value: <Link href={`/clients/${quote.clientId}`} className="text-navy">{clientName(data, quote.clientId)}</Link> },
          { label: "Service", value: quote.serviceType },
          { label: "Amount", value: formatSar(quote.amountSar) },
          { label: "Issued", value: formatDate(quote.issuedOn) },
          { label: "Valid until", value: formatDate(quote.validUntil) },
          { label: "Invoice", value: invoice ? <Link href={`/invoices/${invoice.id}`} className="text-navy">{invoice.number}</Link> : "Not invoiced" },
        ]}
      />
      <Panel title="Notes">
        <p className="text-sm leading-6">{quote.notes || "No note on this quote."}</p>
      </Panel>
    </DetailFrame>
  );
}

export function QuoteEdit() {
  const params = useParams<{ id: string }>();
  return <QuoteForm key={params.id} quoteId={params.id} />;
}

export function QuoteForm({ quoteId }: { quoteId?: string }) {
  const { data, addQuote, updateQuote } = usePortal();
  const router = useRouter();
  const existing = data.quotes.find((quote) => quote.id === quoteId);
  const [form, setForm] = useState<QuoteInput>(() =>
    existing
      ? toInput(existing)
      : {
          clientId: data.clients[0]?.id ?? "",
          serviceType: "Inspection",
          title: "",
          amountSar: 0,
          status: "Draft",
          issuedOn: SAMPLE_TODAY,
          validUntil: "2026-12-29",
          notes: "",
        },
  );
  const [error, setError] = useState("");

  if (quoteId && !existing) return <MissingRecord href="/quotes" label="Back to quotes" />;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!form.title.trim() || !form.clientId || form.amountSar <= 0) {
      setError("Client, title, and an amount above zero are required.");
      return;
    }
    if (quoteId) {
      updateQuote(quoteId, form);
      router.push(`/quotes/${quoteId}`);
      return;
    }
    const id = addQuote(form);
    router.push(`/quotes/${id}`);
  }

  return (
    <div className="grid gap-5">
      <PageHeader title={quoteId ? "Edit quote" : "New quote"} description="Amounts are sample SAR figures." />
      <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-line bg-card p-5 sm:grid-cols-2">
        <FormError>{error}</FormError>
        <SelectField label="Client" value={form.clientId} onChange={(value) => setForm({ ...form, clientId: value })} options={data.clients.map((client) => ({ value: client.id, label: client.name }))} required />
        <SelectField label="Service type" value={form.serviceType} onChange={(value) => setForm({ ...form, serviceType: value as QuoteInput["serviceType"] })} options={SERVICE_TYPES.map((item) => ({ value: item, label: item }))} />
        <TextField label="Title" value={form.title} onChange={(value) => setForm({ ...form, title: value })} required />
        <NumberField label="Amount (SAR)" value={String(form.amountSar)} onChange={(value) => setForm({ ...form, amountSar: Number(value) })} required />
        <SelectField label="Status" value={form.status} onChange={(value) => setForm({ ...form, status: value as QuoteInput["status"] })} options={QUOTE_STATUSES.map((item) => ({ value: item, label: item }))} />
        <TextField label="Issued" type="date" value={form.issuedOn} onChange={(value) => setForm({ ...form, issuedOn: value })} required />
        <TextField label="Valid until" type="date" value={form.validUntil} onChange={(value) => setForm({ ...form, validUntil: value })} required />
        <AreaField label="Notes" value={form.notes} onChange={(value) => setForm({ ...form, notes: value })} />
        <FormActions cancelHref={quoteId ? `/quotes/${quoteId}` : "/quotes"} submitLabel={quoteId ? "Save quote" : "Create quote"} />
      </form>
    </div>
  );
}
