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
import { formatSar, includesQuery } from "@/lib/format";
import { amountOwed } from "@/lib/lookups";
import { usePortal } from "@/lib/store";
import { CLIENT_STATUSES, type Client, type ClientInput } from "@/lib/types";

function toInput(client: Client): ClientInput {
  return {
    name: client.name,
    sector: client.sector,
    city: client.city,
    contactDesk: client.contactDesk,
    email: client.email,
    phone: client.phone,
    status: client.status,
    notes: client.notes,
  };
}

const empty: ClientInput = {
  name: "",
  sector: "",
  city: "",
  contactDesk: "",
  email: "",
  phone: "",
  status: "Active",
  notes: "",
};

export function ClientsList() {
  const { data } = usePortal();
  const filters = useListFilters("name-asc");
  const rows = useMemo(() => {
    return data.clients
      .filter((client) => {
        if (filters.status !== "All" && client.status !== filters.status) return false;
        return includesQuery(filters.search, [client.code, client.name, client.sector, client.city, client.contactDesk, client.email]);
      })
      .sort((a, b) => {
        if (filters.sort === "status") return a.status.localeCompare(b.status) || a.name.localeCompare(b.name);
        if (filters.sort === "city") return a.city.localeCompare(b.city);
        return a.name.localeCompare(b.name);
      });
  }, [data.clients, filters]);

  return (
    <div className="grid gap-5">
      <PageHeader title="Clients" description="Sample client accounts. Names and contact desks are demonstration records." action={<PrimaryLink href="/clients/new">New client</PrimaryLink>} />
      <FilterBar
        {...filters}
        onSearch={filters.setSearch}
        onStatus={filters.setStatus}
        onFrom={filters.setFrom}
        onTo={filters.setTo}
        onSort={filters.setSort}
        searchPlaceholder="Search client, city, or desk"
        statuses={["All", ...CLIENT_STATUSES]}
        sorts={[
          { value: "name-asc", label: "Name" },
          { value: "city", label: "City" },
          { value: "status", label: "Status" },
        ]}
        countLabel={`${rows.length} clients`}
        showDates={false}
      />
      <DataTable
        caption="Clients"
        rows={rows}
        rowKey={(client) => client.id}
        href={(client) => `/clients/${client.id}`}
        empty="No clients match these filters."
        columns={[
          { key: "code", header: "Code", cell: (client) => client.code },
          { key: "name", header: "Client", cell: (client) => client.name },
          { key: "city", header: "City", cell: (client) => client.city },
          { key: "sector", header: "Sector", cell: (client) => client.sector },
          { key: "status", header: "Status", cell: (client) => <StatusBadge value={client.status} /> },
        ]}
      />
    </div>
  );
}

export function ClientDetail() {
  const params = useParams<{ id: string }>();
  const { data } = usePortal();
  const client = data.clients.find((item) => item.id === params.id);
  if (!client) return <MissingRecord href="/clients" label="Back to clients" />;
  const owed = data.invoices.filter((invoice) => invoice.clientId === client.id).reduce((sum, invoice) => sum + amountOwed(data, invoice.id), 0);
  const orders = data.orders.filter((order) => order.clientId === client.id);
  const certificates = data.certificates.filter((certificate) => certificate.clientId === client.id);

  return (
    <DetailFrame
      backHref="/clients"
      backLabel="Clients"
      kicker={client.code}
      title={client.name}
      badge={<StatusBadge value={client.status} />}
      actions={<Link href={`/clients/${client.id}/edit`} className="inline-flex h-10 items-center rounded-lg border border-line bg-card px-4 text-sm">Edit client</Link>}
    >
      <FactGrid
        items={[
          { label: "Sector", value: client.sector },
          { label: "City", value: client.city },
          { label: "Contact desk", value: client.contactDesk },
          { label: "Email", value: client.email },
          { label: "Phone", value: client.phone },
          { label: "Open balance", value: formatSar(owed) },
          { label: "Orders", value: String(orders.length) },
          { label: "Certificates", value: String(certificates.length) },
        ]}
      />
      <Panel title="Notes">
        <p className="text-sm leading-6">{client.notes || "No note on this account."}</p>
      </Panel>
      <Panel title="Orders">
        <RecordLinks items={orders.map((order) => ({ href: `/orders/${order.id}`, label: `${order.number} · ${order.status}` }))} empty="No jobs for this client." />
      </Panel>
    </DetailFrame>
  );
}

export function ClientEdit() {
  const params = useParams<{ id: string }>();
  return <ClientForm key={params.id} clientId={params.id} />;
}

export function ClientForm({ clientId }: { clientId?: string }) {
  const { data, addClient, updateClient } = usePortal();
  const router = useRouter();
  const existing = data.clients.find((client) => client.id === clientId);
  const [form, setForm] = useState<ClientInput>(() => (existing ? toInput(existing) : empty));
  const [error, setError] = useState("");

  if (clientId && !existing) return <MissingRecord href="/clients" label="Back to clients" />;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!form.name.trim() || !form.city.trim() || !form.email.includes("@")) {
      setError("Name, city, and a valid email are required.");
      return;
    }
    if (clientId) {
      updateClient(clientId, form);
      router.push(`/clients/${clientId}`);
      return;
    }
    const id = addClient(form);
    router.push(`/clients/${id}`);
  }

  return (
    <div className="grid gap-5">
      <PageHeader title={clientId ? "Edit client" : "New client"} description="Use a clearly marked sample name." />
      <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-line bg-card p-5 sm:grid-cols-2">
        <FormError>{error}</FormError>
        <TextField label="Display name" value={form.name} onChange={(value) => setForm({ ...form, name: value })} required />
        <TextField label="Sector" value={form.sector} onChange={(value) => setForm({ ...form, sector: value })} />
        <TextField label="City" value={form.city} onChange={(value) => setForm({ ...form, city: value })} required />
        <TextField label="Contact desk" value={form.contactDesk} onChange={(value) => setForm({ ...form, contactDesk: value })} />
        <TextField label="Email" type="email" value={form.email} onChange={(value) => setForm({ ...form, email: value })} required />
        <TextField label="Phone" value={form.phone} onChange={(value) => setForm({ ...form, phone: value })} />
        <SelectField label="Status" value={form.status} onChange={(value) => setForm({ ...form, status: value as ClientInput["status"] })} options={CLIENT_STATUSES.map((item) => ({ value: item, label: item }))} />
        <AreaField label="Notes" value={form.notes} onChange={(value) => setForm({ ...form, notes: value })} />
        <FormActions cancelHref={clientId ? `/clients/${clientId}` : "/clients"} submitLabel={clientId ? "Save client" : "Create client"} />
      </form>
    </div>
  );
}

export function RecordLinks({ items, empty }: { items: { href: string; label: string }[]; empty: string }) {
  if (items.length === 0) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="grid gap-2 text-sm">
      {items.map((item) => (
        <li key={item.href}>
          <Link href={item.href} className="text-navy">{item.label}</Link>
        </li>
      ))}
    </ul>
  );
}
