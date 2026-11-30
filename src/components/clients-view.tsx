"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { AreaField, FormActions, FormError, NumberField, SelectField, TextField } from "@/components/fields";
import { DetailFrame, FactGrid, MissingRecord, PageHeader, Panel } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { formatSar } from "@/lib/format";
import { amountOwed } from "@/lib/lookups";
import { usePortal } from "@/lib/store";
import { CLIENT_STATUSES, type Client, type ClientInput } from "@/lib/types";

export { ClientsListRich as ClientsList } from "@/components/clients-list-rich";

function toInput(client: Client): ClientInput {
  return {
    name: client.name,
    sector: client.sector,
    city: client.city,
    contactDesk: client.contactDesk,
    contactPerson: client.contactPerson,
    address: client.address,
    vatNumber: client.vatNumber,
    crNumber: client.crNumber,
    creditLimitSar: client.creditLimitSar,
    paymentTermsDays: client.paymentTermsDays,
    ownerDeskId: client.ownerDeskId,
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
  contactPerson: "",
  address: "",
  vatNumber: "",
  crNumber: "",
  creditLimitSar: 0,
  paymentTermsDays: 30,
  ownerDeskId: "",
  email: "",
  phone: "",
  status: "Active",
  notes: "",
};

export function ClientDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data, deleteClient } = usePortal();
  const client = data.clients.find((item) => item.id === params.id);
  if (!client) return <MissingRecord href="/clients" label="Back to clients" />;
  const owed = data.invoices.filter((invoice) => invoice.clientId === client.id).reduce((sum, invoice) => sum + amountOwed(data, invoice.id), 0);
  const orders = data.orders.filter((order) => order.clientId === client.id);
  const certificates = data.certificates.filter((certificate) => certificate.clientId === client.id);
  const invoices = data.invoices.filter((invoice) => invoice.clientId === client.id);
  const quotes = data.quotes.filter((quote) => quote.clientId === client.id);
  const payments = data.payments.filter((payment) => payment.clientId === client.id);
  const ownerDesk = data.desks.find((desk) => desk.id === client.ownerDeskId);

  return (
    <DetailFrame
      backHref="/clients"
      backLabel="Clients"
      kicker={client.code}
      title={client.name}
      badge={<StatusBadge value={client.status} />}
      actions={
        <span className="flex flex-wrap gap-2">
          <Link href={`/clients/${client.id}/edit`} className="inline-flex h-10 items-center rounded-lg border border-line bg-card px-4 text-sm">Edit client</Link>
          <button
            type="button"
            className="inline-flex h-10 items-center rounded-lg border border-line bg-card px-4 text-sm text-rose-800"
            onClick={() => {
              deleteClient(client.id);
              router.push("/clients");
            }}
          >
            Delete client
          </button>
        </span>
      }
    >
      <FactGrid
        items={[
          { label: "Sector", value: client.sector },
          { label: "City", value: client.city },
          { label: "Contact desk", value: client.contactDesk },
          { label: "Contact person", value: client.contactPerson || "—" },
          { label: "Address", value: client.address || "—" },
          { label: "VAT number", value: client.vatNumber || "—" },
          { label: "CR number", value: client.crNumber || "—" },
          { label: "Credit limit", value: formatSar(client.creditLimitSar) },
          { label: "Payment terms", value: `${client.paymentTermsDays} days` },
          { label: "Owner desk", value: ownerDesk ? `${ownerDesk.code} · ${ownerDesk.role}` : "—" },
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
      <Panel title="Certificates">
        <RecordLinks items={certificates.map((certificate) => ({ href: `/certificates/${certificate.id}`, label: `${certificate.number} · ${certificate.status}` }))} empty="No certificates for this client." />
      </Panel>
      <Panel title="Invoices">
        <RecordLinks items={invoices.map((invoice) => ({ href: `/invoices/${invoice.id}`, label: `${invoice.number} · ${formatSar(invoice.amountSar)} · ${invoice.status}` }))} empty="No invoices for this client." />
      </Panel>
      <Panel title="Quotes">
        <RecordLinks items={quotes.map((quote) => ({ href: `/quotes/${quote.id}`, label: `${quote.number} · ${formatSar(quote.amountSar)} · ${quote.status}` }))} empty="No quotes for this client." />
      </Panel>
      <Panel title="Payments">
        <RecordLinks items={payments.map((payment) => ({ href: `/payments/${payment.id}`, label: `${payment.number} · ${formatSar(payment.amountSar)} · ${payment.status}` }))} empty="No payments from this client." />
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
        <TextField label="Contact person" value={form.contactPerson} onChange={(value) => setForm({ ...form, contactPerson: value })} />
        <TextField label="Address" value={form.address} onChange={(value) => setForm({ ...form, address: value })} />
        <TextField label="VAT number" value={form.vatNumber} onChange={(value) => setForm({ ...form, vatNumber: value })} />
        <TextField label="CR number" value={form.crNumber} onChange={(value) => setForm({ ...form, crNumber: value })} />
        <NumberField label="Credit limit (SAR)" value={String(form.creditLimitSar)} onChange={(value) => setForm({ ...form, creditLimitSar: Number(value) })} />
        <NumberField label="Payment terms (days)" value={String(form.paymentTermsDays)} onChange={(value) => setForm({ ...form, paymentTermsDays: Number(value) })} />
        <SelectField
          label="Owner desk"
          value={form.ownerDeskId}
          onChange={(value) => setForm({ ...form, ownerDeskId: value })}
          options={[{ value: "", label: "No owner desk" }, ...data.desks.map((desk) => ({ value: desk.id, label: `${desk.code} · ${desk.role}` }))]}
        />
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
