"use client";

import { useParams, useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { RecordLinks } from "@/components/clients-view";
import { DataTable } from "@/components/data-table";
import { FormActions, FormError, SelectField, TextField } from "@/components/fields";
import { FilterBar } from "@/components/filter-bar";
import { DetailFrame, FactGrid, MissingRecord, PageHeader, Panel, PrimaryLink } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { useListFilters } from "@/components/use-list-filters";
import { includesQuery } from "@/lib/format";
import { usePortal } from "@/lib/store";
import { DESK_STATUSES, SERVICE_TYPES, type DeskInput } from "@/lib/types";

export function TeamList() {
  const { data } = usePortal();
  const filters = useListFilters("name-asc");
  const rows = useMemo(() => {
    return data.desks
      .filter((desk) => {
        if (filters.status !== "All" && desk.status !== filters.status) return false;
        return includesQuery(filters.search, [desk.code, desk.role, desk.discipline, desk.base]);
      })
      .sort((a, b) => {
        if (filters.sort === "status") return a.status.localeCompare(b.status) || a.code.localeCompare(b.code);
        if (filters.sort === "discipline") return a.discipline.localeCompare(b.discipline);
        return a.code.localeCompare(b.code);
      });
  }, [data.desks, filters]);

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Team"
        description="Inspection desks on the roster. Each desk is identified by a code and a role."
        action={<PrimaryLink href="/team/new">Add desk</PrimaryLink>}
      />
      <FilterBar
        {...filters}
        onSearch={filters.setSearch}
        onStatus={filters.setStatus}
        onFrom={filters.setFrom}
        onTo={filters.setTo}
        onSort={filters.setSort}
        searchPlaceholder="Search desk code, role, or base"
        statuses={["All", ...DESK_STATUSES]}
        sorts={[
          { value: "name-asc", label: "Desk code" },
          { value: "discipline", label: "Discipline" },
          { value: "status", label: "Status" },
        ]}
        countLabel={`${rows.length} desks`}
        showDates={false}
      />
      <DataTable
        caption="Team desks"
        rows={rows}
        rowKey={(desk) => desk.id}
        href={(desk) => `/team/${desk.id}`}
        empty="No desks match these filters."
        columns={[
          { key: "code", header: "Desk", cell: (desk) => desk.code },
          { key: "role", header: "Role", cell: (desk) => desk.role },
          { key: "discipline", header: "Discipline", cell: (desk) => desk.discipline },
          { key: "base", header: "Base", cell: (desk) => desk.base },
          { key: "status", header: "Status", cell: (desk) => <StatusBadge value={desk.status} /> },
        ]}
      />
    </div>
  );
}

export function TeamDetail() {
  const params = useParams<{ id: string }>();
  const { data } = usePortal();
  const desk = data.desks.find((item) => item.id === params.id);
  if (!desk) return <MissingRecord href="/team" label="Back to team" />;
  const orders = data.orders.filter((order) => order.inspectorId === desk.id);

  return (
    <DetailFrame backHref="/team" backLabel="Team" kicker={desk.code} title={desk.role} badge={<StatusBadge value={desk.status} />}>
      <FactGrid
        items={[
          { label: "Discipline", value: desk.discipline },
          { label: "Base", value: desk.base },
          { label: "Open jobs", value: String(orders.filter((order) => order.status !== "Completed" && order.status !== "Cancelled").length) },
          { label: "Jobs on the desk", value: String(orders.length) },
        ]}
      />
      <Panel title="Assigned jobs">
        <RecordLinks items={orders.map((order) => ({ href: `/orders/${order.id}`, label: `${order.number} · ${order.title}` }))} empty="No jobs are assigned to this desk." />
      </Panel>
    </DetailFrame>
  );
}

export function TeamForm() {
  const { addDesk } = usePortal();
  const router = useRouter();
  const [form, setForm] = useState<DeskInput>({
    role: "",
    discipline: "Inspection",
    base: "",
    status: "Available",
  });
  const [error, setError] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!form.role.trim() || !form.base.trim()) {
      setError("Role and base are required.");
      return;
    }
    const id = addDesk(form);
    router.push(`/team/${id}`);
  }

  return (
    <div className="grid gap-5">
      <PageHeader title="Add desk" description="Create a desk code and role. Do not enter a personal name." />
      <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-line bg-card p-5 sm:grid-cols-2">
        <FormError>{error}</FormError>
        <TextField label="Role" value={form.role} onChange={(value) => setForm({ ...form, role: value })} required />
        <TextField label="Base" value={form.base} onChange={(value) => setForm({ ...form, base: value })} required />
        <SelectField label="Discipline" value={form.discipline} onChange={(value) => setForm({ ...form, discipline: value as DeskInput["discipline"] })} options={SERVICE_TYPES.map((item) => ({ value: item, label: item }))} />
        <SelectField label="Status" value={form.status} onChange={(value) => setForm({ ...form, status: value as DeskInput["status"] })} options={DESK_STATUSES.map((item) => ({ value: item, label: item }))} />
        <FormActions cancelHref="/team" submitLabel="Save desk" />
      </form>
    </div>
  );
}
