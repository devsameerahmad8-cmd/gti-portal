"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Breadcrumb,
  CountHeading,
  FilterSelect,
  Pagination,
  SearchPanel,
  SummaryTiles,
  usePagedRows,
} from "@/components/list-chrome";
import { PageHeader, PrimaryLink } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { formatSar, includesQuery } from "@/lib/format";
import { amountOwed } from "@/lib/lookups";
import { usePortal } from "@/lib/store";
import { CLIENT_STATUSES, type Client, type ClientInput } from "@/lib/types";

const TERMS = ["14 days", "30 days", "45 days"] as const;

function toClientInput(client: Client): ClientInput {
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
const COLUMN_OPTIONS = [
  { id: "code", label: "Code" },
  { id: "city", label: "City" },
  { id: "sector", label: "Sector" },
  { id: "desk", label: "Contact desk" },
  { id: "terms", label: "Payment terms" },
  { id: "owner", label: "Owner desk" },
] as const;

export function ClientsListRich() {
  const { data, updateClient } = usePortal();
  const [search, setSearch] = useState("");
  const [applied, setApplied] = useState("");
  const [status, setStatus] = useState("All");
  const [sort, setSort] = useState("name-asc");
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [visible, setVisible] = useState<Record<string, boolean>>({
    code: true,
    city: true,
    sector: true,
    desk: true,
    terms: true,
    owner: true,
  });
  const [pinned, setPinned] = useState<string[]>([]);

  const totals = useMemo(() => {
    const billed = data.invoices
      .filter((invoice) => invoice.status !== "Draft")
      .reduce((sum, invoice) => sum + invoice.amountSar, 0);
    const collected = data.payments
      .filter((payment) => payment.status === "Received")
      .reduce((sum, payment) => sum + payment.amountSar, 0);
    const outstanding = data.invoices.reduce((sum, invoice) => sum + amountOwed(data, invoice.id), 0);
    return { billed, collected, outstanding };
  }, [data]);

  const rows = useMemo(() => {
    const filtered = data.clients.filter((client) => {
      if (status !== "All" && client.status !== status) return false;
      return includesQuery(applied, [client.code, client.name, client.sector, client.city, client.contactDesk, client.email]);
    });
    return filtered.sort((a, b) => {
      const pin = Number(pinned.includes(b.id)) - Number(pinned.includes(a.id));
      if (pin) return pin;
      if (sort === "status") return a.status.localeCompare(b.status) || a.name.localeCompare(b.name);
      if (sort === "city") return a.city.localeCompare(b.city);
      if (sort === "balance") {
        const aBal = data.invoices.filter((invoice) => invoice.clientId === a.id).reduce((sum, invoice) => sum + amountOwed(data, invoice.id), 0);
        const bBal = data.invoices.filter((invoice) => invoice.clientId === b.id).reduce((sum, invoice) => sum + amountOwed(data, invoice.id), 0);
        return bBal - aBal;
      }
      return a.name.localeCompare(b.name);
    });
  }, [applied, data, pinned, sort, status]);

  const paged = usePagedRows(rows, 8);

  function exportCsv() {
    const header = ["Code", "Client", "City", "Sector", "Status", "Open balance"];
    const lines = rows.map((client) => {
      const owed = data.invoices.filter((invoice) => invoice.clientId === client.id).reduce((sum, invoice) => sum + amountOwed(data, invoice.id), 0);
      return [client.code, client.name, client.city, client.sector, client.status, String(owed)]
        .map((value) => `"${value.replaceAll('"', '""')}"`)
        .join(",");
    });
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "gti-sample-clients.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <Breadcrumb items={[{ label: "Desk", href: "/dashboard" }, { label: "Client list" }]} />
      <PageHeader
        title="Client list"
        description="Sample client accounts. Names and contact desks are demonstration records."
        action={<PrimaryLink href="/clients/new">Add client</PrimaryLink>}
      />

      <SummaryTiles
        items={[
          { label: "Total clients", value: String(data.clients.length), hint: "Sample accounts" },
          { label: "Billed", value: formatSar(totals.billed), hint: "Issued invoices excl. drafts" },
          { label: "Collected", value: formatSar(totals.collected), hint: "Received payments" },
          { label: "Outstanding", value: formatSar(totals.outstanding), hint: "Open balances" },
        ]}
      />

      <SearchPanel
        value={search}
        onChange={setSearch}
        onSubmit={() => setApplied(search)}
        placeholder="Search client, city, or desk"
      >
        <FilterSelect
          label="Status"
          value={status}
          onChange={setStatus}
          options={[{ value: "All", label: "All" }, ...CLIENT_STATUSES.map((item) => ({ value: item, label: item }))]}
        />
        <FilterSelect
          label="Sort"
          value={sort}
          onChange={setSort}
          options={[
            { value: "name-asc", label: "Name" },
            { value: "city", label: "City" },
            { value: "status", label: "Status" },
            { value: "balance", label: "Open balance" },
          ]}
        />
        <div className="relative">
          <button
            type="button"
            onClick={() => setColumnsOpen((open) => !open)}
            className="h-10 rounded-lg border border-line bg-white px-4 text-sm font-medium text-navy"
          >
            Columns
          </button>
          {columnsOpen ? (
            <div className="absolute right-0 z-10 mt-2 w-52 rounded-xl border border-line bg-card p-3 shadow-sm">
              {COLUMN_OPTIONS.map((column) => (
                <label key={column.id} className="flex items-center gap-2 py-1.5 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={visible[column.id]}
                    onChange={(event) => setVisible((current) => ({ ...current, [column.id]: event.target.checked }))}
                  />
                  {column.label}
                </label>
              ))}
            </div>
          ) : null}
        </div>
        <button type="button" onClick={exportCsv} className="h-10 rounded-lg border border-line bg-white px-4 text-sm font-medium text-navy">
          Export CSV
        </button>
      </SearchPanel>

      <CountHeading count={rows.length} label="sample clients" action={<PrimaryLink href="/clients/new">Add client</PrimaryLink>} />

      <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="bg-[#f7f9fb] text-xs text-muted">
              <tr>
                {visible.code ? <th className="px-4 py-3 font-medium">Code</th> : null}
                <th className="px-4 py-3 font-medium">Client</th>
                {visible.city ? <th className="px-4 py-3 font-medium">City</th> : null}
                {visible.sector ? <th className="px-4 py-3 font-medium">Sector</th> : null}
                {visible.desk ? <th className="px-4 py-3 font-medium">Contact desk</th> : null}
                {visible.terms ? <th className="px-4 py-3 font-medium">Payment terms</th> : null}
                {visible.owner ? <th className="px-4 py-3 font-medium">Owner desk</th> : null}
                <th className="px-4 py-3 font-medium">Balance</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.rows.map((client) => {
                const owed = data.invoices
                  .filter((invoice) => invoice.clientId === client.id)
                  .reduce((sum, invoice) => sum + amountOwed(data, invoice.id), 0);
                return (
                  <tr key={client.id} className="border-t border-line">
                    {visible.code ? <td className="px-4 py-3 tabular-nums text-muted">{client.code}</td> : null}
                    <td className="px-4 py-3 font-medium text-navy">{client.name}</td>
                    {visible.city ? <td className="px-4 py-3">{client.city}</td> : null}
                    {visible.sector ? <td className="px-4 py-3">{client.sector}</td> : null}
                    {visible.desk ? (
                      <td className="px-4 py-3">
                        <input
                          defaultValue={client.contactDesk}
                          onBlur={(event) => {
                            const value = event.target.value.trim();
                            if (!value || value === client.contactDesk) return;
                            updateClient(client.id, { ...toClientInput(client), contactDesk: value });
                          }}
                          className="h-9 w-full min-w-[140px] rounded-lg border border-line bg-white px-2 text-sm"
                          aria-label={`Contact desk for ${client.name}`}
                        />
                      </td>
                    ) : null}
                    {visible.terms ? (
                      <td className="px-4 py-3">
                        <select
                          value={`${client.paymentTermsDays} days`}
                          onChange={(event) => {
                            const days = Number(event.target.value.replace(" days", ""));
                            if (Number.isFinite(days)) updateClient(client.id, { ...toClientInput(client), paymentTermsDays: days });
                          }}
                          className="h-9 rounded-lg border border-line bg-white px-2 text-sm"
                          aria-label={`Payment terms for ${client.name}`}
                        >
                          {TERMS.map((term) => (
                            <option key={term}>{term}</option>
                          ))}
                        </select>
                      </td>
                    ) : null}
                    {visible.owner ? (
                      <td className="px-4 py-3">
                        <select
                          value={client.ownerDeskId ?? ""}
                          onChange={(event) => updateClient(client.id, { ...toClientInput(client), ownerDeskId: event.target.value })}
                          className="h-9 rounded-lg border border-line bg-white px-2 text-sm"
                          aria-label={`Owner desk for ${client.name}`}
                        >
                          <option value="">No owner</option>
                          {data.desks.map((desk) => (
                            <option key={desk.id} value={desk.id}>
                              {desk.code}
                            </option>
                          ))}
                        </select>
                      </td>
                    ) : null}
                    <td className="px-4 py-3 tabular-nums">{formatSar(owed)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge value={client.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Link href={`/clients/${client.id}`} className="text-sm font-medium text-navy hover:underline">
                          View
                        </Link>
                        <Link href={`/orders/new`} className="text-sm font-medium text-navy hover:underline">
                          Order
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            setPinned((current) =>
                              current.includes(client.id) ? current.filter((id) => id !== client.id) : [...current, client.id],
                            )
                          }
                          className="text-sm font-medium text-navy hover:underline"
                        >
                          {pinned.includes(client.id) ? "Unpin" : "Pin"}
                        </button>
                        <Link href={`/clients/${client.id}/edit`} className="text-sm font-medium text-navy hover:underline">
                          Details
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={paged.page} pageCount={paged.pageCount} onPage={paged.setPage} />
    </div>
  );
}
