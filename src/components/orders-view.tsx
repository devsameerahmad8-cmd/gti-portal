"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { DataTable } from "@/components/data-table";
import { AreaField, FormActions, FormError, SelectField, TextField } from "@/components/fields";
import { FilterBar } from "@/components/filter-bar";
import { DetailFrame, FactGrid, MissingRecord, PageHeader, Panel, PrimaryLink } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { useListFilters } from "@/components/use-list-filters";
import { formatDate, inDateRange, includesQuery } from "@/lib/format";
import { clientName, deskLabel, ordersWithoutInvoice } from "@/lib/lookups";
import { SAMPLE_TODAY } from "@/lib/seed";
import { usePortal } from "@/lib/store";
import { ORDER_STATUSES, SERVICE_TYPES, type Order, type OrderInput } from "@/lib/types";

const filters = ["All", ...ORDER_STATUSES, "To invoice", "Needs a fix"];

function blank(clientId: string, inspectorId: string): OrderInput {
  return {
    clientId,
    serviceType: "Inspection",
    title: "",
    site: "",
    date: SAMPLE_TODAY,
    status: "New",
    inspectorId,
    recordIssue: "",
    notes: "",
  };
}

function toInput(order: Order): OrderInput {
  return {
    clientId: order.clientId,
    serviceType: order.serviceType,
    title: order.title,
    site: order.site,
    date: order.date,
    status: order.status,
    inspectorId: order.inspectorId,
    recordIssue: order.recordIssue,
    notes: order.notes,
  };
}

export function OrdersList() {
  const { data } = usePortal();
  const filtersState = useListFilters();
  const rows = useMemo(() => {
    const openForInvoice = new Set(ordersWithoutInvoice(data).map((order) => order.id));
    const filtered = data.orders.filter((order) => {
      if (filtersState.status === "To invoice" && !openForInvoice.has(order.id)) return false;
      if (filtersState.status === "Needs a fix" && !order.recordIssue) return false;
      if (filtersState.status !== "All" && filtersState.status !== "To invoice" && filtersState.status !== "Needs a fix" && order.status !== filtersState.status) {
        return false;
      }
      if (!inDateRange(order.date, filtersState.from, filtersState.to)) return false;
      return includesQuery(filtersState.search, [order.number, order.title, order.serviceType, order.site, clientName(data, order.clientId), deskLabel(data, order.inspectorId)]);
    });
    return filtered.sort((a, b) => {
      if (filtersState.sort === "date-asc") return a.date.localeCompare(b.date) || a.number.localeCompare(b.number);
      if (filtersState.sort === "name-asc") return clientName(data, a.clientId).localeCompare(clientName(data, b.clientId));
      if (filtersState.sort === "status") return a.status.localeCompare(b.status) || b.date.localeCompare(a.date);
      return b.date.localeCompare(a.date) || b.number.localeCompare(a.number);
    });
  }, [data, filtersState]);

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Orders & Jobs"
        description="Inspection, testing, calibration, NDT, and lifting jobs on the sample register."
        action={<PrimaryLink href="/orders/new">New order</PrimaryLink>}
      />
      <FilterBar
        {...filtersState}
        onSearch={filtersState.setSearch}
        onStatus={filtersState.setStatus}
        onFrom={filtersState.setFrom}
        onTo={filtersState.setTo}
        onSort={filtersState.setSort}
        searchPlaceholder="Search job, client, site, or service"
        statuses={filters}
        sorts={[
          { value: "date-desc", label: "Newest date" },
          { value: "date-asc", label: "Oldest date" },
          { value: "name-asc", label: "Client name" },
          { value: "status", label: "Status" },
        ]}
        countLabel={`${rows.length} jobs`}
      />
      <DataTable
        caption="Orders and jobs"
        rows={rows}
        rowKey={(order) => order.id}
        href={(order) => `/orders/${order.id}`}
        empty="No jobs match these filters."
        columns={[
          { key: "number", header: "Job", cell: (order) => order.number },
          { key: "client", header: "Client", cell: (order) => clientName(data, order.clientId) },
          { key: "service", header: "Service", cell: (order) => order.serviceType },
          { key: "date", header: "Date", cell: (order) => formatDate(order.date) },
          { key: "desk", header: "Inspector", cell: (order) => deskLabel(data, order.inspectorId) },
          { key: "status", header: "Status", cell: (order) => <StatusBadge value={order.status} /> },
        ]}
      />
    </div>
  );
}

export function OrderDetail() {
  const params = useParams<{ id: string }>();
  const { data, raiseCertificate } = usePortal();
  const router = useRouter();
  const order = data.orders.find((item) => item.id === params.id);
  if (!order) return <MissingRecord href="/orders" label="Back to orders" />;
  const certificates = data.certificates.filter((certificate) => certificate.orderId === order.id);
  const invoices = data.invoices.filter((invoice) => invoice.orderId === order.id);

  return (
    <DetailFrame
      backHref="/orders"
      backLabel="Orders & Jobs"
      kicker={order.number}
      title={order.title}
      badge={<StatusBadge value={order.status} />}
      actions={
        <Link href={`/orders/${order.id}/edit`} className="inline-flex h-10 items-center rounded-lg border border-line bg-card px-4 text-sm">
          Edit order
        </Link>
      }
    >
      {order.recordIssue ? <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-950">Record to fix: {order.recordIssue}</p> : null}
      <FactGrid
        items={[
          { label: "Client", value: <Link href={`/clients/${order.clientId}`} className="text-navy">{clientName(data, order.clientId)}</Link> },
          { label: "Service", value: order.serviceType },
          { label: "Date", value: formatDate(order.date) },
          { label: "Site", value: order.site },
          { label: "Inspector", value: <Link href={`/team/${order.inspectorId}`} className="text-navy">{deskLabel(data, order.inspectorId)}</Link> },
          { label: "Status", value: order.status },
        ]}
      />
      <Panel title="Notes">
        <p className="text-sm leading-6 text-ink">{order.notes || "No note on this job."}</p>
      </Panel>
      <Panel title="Certificate">
        {certificates.length === 0 ? (
          <button
            type="button"
            className="rounded-lg bg-navy px-4 py-2 text-sm text-white"
            onClick={() => {
              const id = raiseCertificate(order.id);
              if (id) router.push(`/certificates/${id}`);
            }}
          >
            Raise certificate
          </button>
        ) : (
          <ul className="grid gap-2 text-sm">
            {certificates.map((certificate) => (
              <li key={certificate.id}>
                <Link href={`/certificates/${certificate.id}`} className="text-navy">
                  {certificate.number} · {certificate.status}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Panel title="Invoices">
        {invoices.length === 0 ? (
          <p className="text-sm text-muted">No invoice is linked to this job.</p>
        ) : (
          <ul className="grid gap-2 text-sm">
            {invoices.map((invoice) => (
              <li key={invoice.id}>
                <Link href={`/invoices/${invoice.id}`} className="text-navy">
                  {invoice.number} · {invoice.status}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </DetailFrame>
  );
}

export function OrderEdit() {
  const params = useParams<{ id: string }>();
  return <OrderForm key={params.id} orderId={params.id} />;
}

export function OrderForm({ orderId }: { orderId?: string }) {
  const { data, addOrder, updateOrder } = usePortal();
  const router = useRouter();
  const existing = data.orders.find((order) => order.id === orderId);
  const [form, setForm] = useState<OrderInput>(() => (existing ? toInput(existing) : blank(data.clients[0]?.id ?? "", data.desks[0]?.id ?? "")));
  const [error, setError] = useState("");

  if (orderId && !existing) return <MissingRecord href="/orders" label="Back to orders" />;

  function set<K extends keyof OrderInput>(key: K, value: OrderInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!form.title.trim() || !form.site.trim() || !form.clientId || !form.date) {
      setError("Client, title, site, and date are required.");
      return;
    }
    if (orderId) {
      updateOrder(orderId, form);
      router.push(`/orders/${orderId}`);
      return;
    }
    const id = addOrder(form);
    router.push(`/orders/${id}`);
  }

  return (
    <div className="grid gap-5">
      <PageHeader title={orderId ? "Edit order" : "New order"} description="Sample job record for the manager desk." />
      <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-line bg-card p-5 sm:grid-cols-2">
        <FormError>{error}</FormError>
        <SelectField label="Client" value={form.clientId} onChange={(value) => set("clientId", value)} options={data.clients.map((client) => ({ value: client.id, label: client.name }))} required />
        <SelectField label="Service type" value={form.serviceType} onChange={(value) => set("serviceType", value as OrderInput["serviceType"])} options={SERVICE_TYPES.map((item) => ({ value: item, label: item }))} required />
        <TextField label="Title" value={form.title} onChange={(value) => set("title", value)} required />
        <TextField label="Site" value={form.site} onChange={(value) => set("site", value)} required />
        <TextField label="Date" type="date" value={form.date} onChange={(value) => set("date", value)} required />
        <SelectField label="Status" value={form.status} onChange={(value) => set("status", value as OrderInput["status"])} options={ORDER_STATUSES.map((item) => ({ value: item, label: item }))} />
        <SelectField label="Assigned inspector" value={form.inspectorId} onChange={(value) => set("inspectorId", value)} options={data.desks.map((desk) => ({ value: desk.id, label: `${desk.code} · ${desk.role}` }))} />
        <TextField label="Record issue" value={form.recordIssue} onChange={(value) => set("recordIssue", value)} />
        <AreaField label="Notes" value={form.notes} onChange={(value) => set("notes", value)} />
        <FormActions cancelHref={orderId ? `/orders/${orderId}` : "/orders"} submitLabel={orderId ? "Save order" : "Create order"} />
      </form>
    </div>
  );
}
