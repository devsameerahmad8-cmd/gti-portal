"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { DataTable } from "@/components/data-table";
import { FormActions, FormError, SelectField, TextField } from "@/components/fields";
import { FilterBar } from "@/components/filter-bar";
import { DetailFrame, FactGrid, MissingRecord, PageHeader, Panel, PrimaryLink } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { useListFilters } from "@/components/use-list-filters";
import { formatDate, inDateRange, includesQuery, riyadhTodayIso } from "@/lib/format";
import { usePortal } from "@/lib/store";
import { REGISTER_CATEGORIES, REGISTER_STATUSES, type RegisterInput, type RegisterStatus } from "@/lib/types";

export function RegistersList() {
  const { data } = usePortal();
  const filters = useListFilters("date-asc");
  const rows = useMemo(() => {
    return data.registers
      .filter((item) => {
        if (filters.status !== "All" && item.status !== filters.status && item.category !== filters.status) return false;
        if (!inDateRange(item.nextDue, filters.from, filters.to)) return false;
        return includesQuery(filters.search, [item.code, item.asset, item.location, item.category]);
      })
      .sort((a, b) => {
        if (filters.sort === "date-desc") return b.nextDue.localeCompare(a.nextDue);
        if (filters.sort === "name-asc") return a.asset.localeCompare(b.asset);
        if (filters.sort === "status") return a.status.localeCompare(b.status);
        return a.nextDue.localeCompare(b.nextDue);
      });
  }, [data.registers, filters]);

  return (
    <div className="grid gap-5">
      <PageHeader title="Registers" description="Sample equipment and instrument register. Dates are the next due check." action={<PrimaryLink href="/registers/new">New register item</PrimaryLink>} />
      <FilterBar
        {...filters}
        onSearch={filters.setSearch}
        onStatus={filters.setStatus}
        onFrom={filters.setFrom}
        onTo={filters.setTo}
        onSort={filters.setSort}
        searchPlaceholder="Search asset, code, or location"
        statuses={["All", ...REGISTER_STATUSES, ...REGISTER_CATEGORIES]}
        sorts={[
          { value: "date-asc", label: "Due soonest" },
          { value: "date-desc", label: "Due latest" },
          { value: "name-asc", label: "Asset" },
          { value: "status", label: "Status" },
        ]}
        countLabel={`${rows.length} register rows`}
      />
      <DataTable
        caption="Equipment register"
        rows={rows}
        rowKey={(item) => item.id}
        href={(item) => `/registers/${item.id}`}
        empty="No register rows match these filters."
        columns={[
          { key: "code", header: "Code", cell: (item) => item.code },
          { key: "asset", header: "Asset", cell: (item) => item.asset },
          { key: "category", header: "Category", cell: (item) => item.category },
          { key: "due", header: "Next due", cell: (item) => formatDate(item.nextDue) },
          { key: "status", header: "Status", cell: (item) => <StatusBadge value={item.status} /> },
        ]}
      />
    </div>
  );
}

export function RegisterDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data, updateRegisterStatus, deleteRegister } = usePortal();
  const item = data.registers.find((entry) => entry.id === params.id);
  if (!item) return <MissingRecord href="/registers" label="Back to registers" />;

  return (
    <DetailFrame
      backHref="/registers"
      backLabel="Registers"
      kicker={item.code}
      title={item.asset}
      badge={<StatusBadge value={item.status} />}
      actions={
        <span className="flex flex-wrap gap-2">
          <Link href={`/registers/${item.id}/edit`} className="inline-flex h-10 items-center rounded-lg border border-line bg-card px-4 text-sm">Edit register item</Link>
          <button
            type="button"
            className="inline-flex h-10 items-center rounded-lg border border-line bg-card px-4 text-sm text-rose-800"
            onClick={() => {
              deleteRegister(item.id);
              router.push("/registers");
            }}
          >
            Delete register item
          </button>
        </span>
      }
    >
      <FactGrid
        items={[
          { label: "Category", value: item.category },
          { label: "Location", value: item.location },
          { label: "Last check", value: formatDate(item.lastCheck) },
          { label: "Next due", value: formatDate(item.nextDue) },
        ]}
      />
      <Panel title="Note">
        <p className="text-sm leading-6">{item.note}</p>
        <label className="mt-4 grid max-w-xs gap-1 text-sm font-medium">
          Update status
          <select
            value={item.status}
            onChange={(event) => updateRegisterStatus(item.id, event.target.value as RegisterStatus)}
            className="h-10 rounded-lg border border-line px-3"
          >
            {REGISTER_STATUSES.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </label>
      </Panel>
    </DetailFrame>
  );
}

export function RegisterEdit() {
  const params = useParams<{ id: string }>();
  return <RegisterForm key={params.id} registerId={params.id} />;
}

export function RegisterForm({ registerId }: { registerId?: string }) {
  const { data, addRegister, updateRegister } = usePortal();
  const router = useRouter();
  const existing = data.registers.find((item) => item.id === registerId);
  const [form, setForm] = useState<RegisterInput>(() =>
    existing
      ? {
          asset: existing.asset,
          category: existing.category,
          location: existing.location,
          lastCheck: existing.lastCheck,
          nextDue: existing.nextDue,
          status: existing.status,
          note: existing.note,
        }
      : {
          asset: "",
          category: "Lifting gear",
          location: "",
          lastCheck: riyadhTodayIso(),
          nextDue: riyadhTodayIso(),
          status: "In service",
          note: "",
        },
  );
  const [error, setError] = useState("");

  if (registerId && !existing) return <MissingRecord href="/registers" label="Back to registers" />;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!form.asset.trim() || !form.location.trim() || !form.nextDue) {
      setError("Asset, location, and next due date are required.");
      return;
    }
    if (registerId) {
      updateRegister(registerId, form);
      router.push(`/registers/${registerId}`);
      return;
    }
    const id = addRegister(form);
    router.push(`/registers/${id}`);
  }

  return (
    <div className="grid gap-5">
      <PageHeader title={registerId ? "Edit register item" : "New register item"} description="Sample equipment and instrument register." />
      <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-line bg-card p-5 sm:grid-cols-2">
        <FormError>{error}</FormError>
        <TextField label="Asset" value={form.asset} onChange={(value) => setForm({ ...form, asset: value })} required />
        <SelectField label="Category" value={form.category} onChange={(value) => setForm({ ...form, category: value as RegisterInput["category"] })} options={REGISTER_CATEGORIES.map((item) => ({ value: item, label: item }))} />
        <TextField label="Location" value={form.location} onChange={(value) => setForm({ ...form, location: value })} required />
        <SelectField label="Status" value={form.status} onChange={(value) => setForm({ ...form, status: value as RegisterInput["status"] })} options={REGISTER_STATUSES.map((item) => ({ value: item, label: item }))} />
        <TextField label="Last check" type="date" value={form.lastCheck} onChange={(value) => setForm({ ...form, lastCheck: value })} />
        <TextField label="Next due" type="date" value={form.nextDue} onChange={(value) => setForm({ ...form, nextDue: value })} required />
        <TextField label="Note" value={form.note} onChange={(value) => setForm({ ...form, note: value })} />
        <FormActions cancelHref={registerId ? `/registers/${registerId}` : "/registers"} submitLabel={registerId ? "Save register item" : "Add register item"} />
      </form>
    </div>
  );
}
