"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { RecordLinks } from "@/components/clients-view";
import { DataTable } from "@/components/data-table";
import { FormActions, FormError, SelectField, TextField } from "@/components/fields";
import { FilterBar } from "@/components/filter-bar";
import { DetailFrame, FactGrid, MissingRecord, PageHeader, Panel, PrimaryLink } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { useListFilters } from "@/components/use-list-filters";
import { formatDate, includesQuery, riyadhTodayIso } from "@/lib/format";
import { usePortal } from "@/lib/store";
import { DESK_STATUSES, SERVICE_TYPES, type DeskInput } from "@/lib/types";

export function TeamList() {
  const { data } = usePortal();
  const filters = useListFilters("name-asc");
  const rows = useMemo(() => {
    return data.desks
      .filter((desk) => {
        if (filters.status !== "All" && desk.status !== filters.status) return false;
        return includesQuery(filters.search, [desk.code, desk.personName, desk.phone, desk.iqama, desk.role, desk.discipline, desk.base]);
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
        description="Inspection desks on the roster. Each desk is identified by a code, a role, and the person behind it."
        action={<PrimaryLink href="/team/new">Add desk</PrimaryLink>}
      />
      <FilterBar
        {...filters}
        onSearch={filters.setSearch}
        onStatus={filters.setStatus}
        onFrom={filters.setFrom}
        onTo={filters.setTo}
        onSort={filters.setSort}
        searchPlaceholder="Search desk code, person, role, or base"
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
          { key: "person", header: "Person", cell: (desk) => desk.personName || "—" },
          { key: "phone", header: "Phone", cell: (desk) => desk.phone || "—" },
          { key: "iqama", header: "Iqama", cell: (desk) => desk.iqama || "—" },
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
  const router = useRouter();
  const { data, deleteDesk } = usePortal();
  const desk = data.desks.find((item) => item.id === params.id);
  if (!desk) return <MissingRecord href="/team" label="Back to team" />;
  const orders = data.orders.filter((order) => order.inspectorId === desk.id);

  return (
    <DetailFrame
      backHref="/team"
      backLabel="Team"
      kicker={desk.code}
      title={desk.personName || desk.role}
      badge={<StatusBadge value={desk.status} />}
      actions={
        <span className="flex flex-wrap gap-2">
          <Link href={`/team/${desk.id}/edit`} className="inline-flex h-10 items-center rounded-lg border border-line bg-card px-4 text-sm">Edit desk</Link>
          <button
            type="button"
            className="inline-flex h-10 items-center rounded-lg border border-line bg-card px-4 text-sm text-rose-800"
            onClick={() => {
              deleteDesk(desk.id);
              router.push("/team");
            }}
          >
            Delete desk
          </button>
        </span>
      }
    >
      <FactGrid
        items={[
          { label: "Role", value: desk.role },
          { label: "Discipline", value: desk.discipline },
          { label: "Base", value: desk.base },
          { label: "Person", value: desk.personName || "—" },
          { label: "Phone", value: desk.phone || "—" },
          { label: "Iqama", value: desk.iqama || "—" },
          { label: "Open jobs", value: String(orders.filter((order) => order.status !== "Completed" && order.status !== "Cancelled").length) },
          { label: "Jobs on the desk", value: String(orders.length) },
        ]}
      />
      <Panel title="Qualifications">
        {desk.qualifications.length === 0 ? (
          <p className="text-sm text-muted">No qualifications recorded for this desk.</p>
        ) : (
          <ul className="grid gap-2 text-sm">
            {desk.qualifications.map((qualification) => {
              const days = Math.round((new Date(qualification.expiresOn).getTime() - new Date(riyadhTodayIso()).getTime()) / 86400000);
              return (
                <li key={qualification.id} className="flex flex-wrap items-center gap-2">
                  <span>{qualification.name}</span>
                  <span className="text-muted">expires {formatDate(qualification.expiresOn)}</span>
                  {days < 0 ? (
                    <StatusBadge value="Expired" />
                  ) : days <= 60 ? (
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-950 ring-1 ring-inset ring-amber-200">
                      Expires in {days} days
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <Panel title="Assigned jobs">
        <RecordLinks items={orders.map((order) => ({ href: `/orders/${order.id}`, label: `${order.number} · ${order.title}` }))} empty="No jobs are assigned to this desk." />
      </Panel>
    </DetailFrame>
  );
}

export function TeamEdit() {
  const params = useParams<{ id: string }>();
  return <TeamForm key={params.id} deskId={params.id} />;
}

export function TeamForm({ deskId }: { deskId?: string }) {
  const { data, addDesk, updateDesk } = usePortal();
  const router = useRouter();
  const existing = data.desks.find((desk) => desk.id === deskId);
  const [form, setForm] = useState<DeskInput>(() =>
    existing
      ? {
          role: existing.role,
          discipline: existing.discipline,
          base: existing.base,
          status: existing.status,
          personName: existing.personName,
          phone: existing.phone,
          iqama: existing.iqama,
          qualifications: existing.qualifications,
        }
      : {
          role: "",
          discipline: "Inspection",
          base: "",
          status: "Available",
          personName: "",
          phone: "",
          iqama: "",
          qualifications: [],
        },
  );
  const [error, setError] = useState("");
  const [qualName, setQualName] = useState("");
  const [qualExpires, setQualExpires] = useState("");

  if (deskId && !existing) return <MissingRecord href="/team" label="Back to team" />;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!form.role.trim() || !form.base.trim()) {
      setError("Role and base are required.");
      return;
    }
    if (deskId) {
      updateDesk(deskId, form);
      router.push(`/team/${deskId}`);
      return;
    }
    const id = addDesk(form);
    router.push(`/team/${id}`);
  }

  return (
    <div className="grid gap-5">
      <PageHeader title={deskId ? "Edit desk" : "Add desk"} description="Create a desk code and role, with the person behind the desk." />
      <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-line bg-card p-5 sm:grid-cols-2">
        <FormError>{error}</FormError>
        <TextField label="Role" value={form.role} onChange={(value) => setForm({ ...form, role: value })} required />
        <TextField label="Base" value={form.base} onChange={(value) => setForm({ ...form, base: value })} required />
        <SelectField label="Discipline" value={form.discipline} onChange={(value) => setForm({ ...form, discipline: value as DeskInput["discipline"] })} options={SERVICE_TYPES.map((item) => ({ value: item, label: item }))} />
        <SelectField label="Status" value={form.status} onChange={(value) => setForm({ ...form, status: value as DeskInput["status"] })} options={DESK_STATUSES.map((item) => ({ value: item, label: item }))} />
        <TextField label="Person name" value={form.personName} onChange={(value) => setForm({ ...form, personName: value })} />
        <TextField label="Phone" value={form.phone} onChange={(value) => setForm({ ...form, phone: value })} />
        <TextField label="Iqama" value={form.iqama} onChange={(value) => setForm({ ...form, iqama: value })} />
        <div className="grid gap-2 sm:col-span-2">
          <h3 className="text-sm font-medium text-navy">Qualifications</h3>
          {form.qualifications.map((qualification) => (
            <div key={qualification.id} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium">{qualification.name}</span>
              <span className="text-muted">expires {formatDate(qualification.expiresOn)}</span>
              <button
                type="button"
                className="rounded-lg border border-line px-2 py-1 text-xs text-rose-800"
                onClick={() => setForm({ ...form, qualifications: form.qualifications.filter((item) => item.id !== qualification.id) })}
              >
                Remove
              </button>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <input
              value={qualName}
              onChange={(event) => setQualName(event.target.value)}
              placeholder="Qualification name"
              className="h-10 flex-1 rounded-lg border border-line px-3 text-sm"
            />
            <input
              type="date"
              value={qualExpires}
              onChange={(event) => setQualExpires(event.target.value)}
              className="h-10 rounded-lg border border-line px-3 text-sm"
            />
            <button
              type="button"
              className="h-10 rounded-lg border border-line px-3 text-sm text-navy"
              onClick={() => {
                if (!qualName.trim() || !qualExpires) return;
                setForm({
                  ...form,
                  qualifications: [...form.qualifications, { id: crypto.randomUUID(), name: qualName.trim(), expiresOn: qualExpires }],
                });
                setQualName("");
                setQualExpires("");
              }}
            >
              Add qualification
            </button>
          </div>
        </div>
        <FormActions cancelHref={deskId ? `/team/${deskId}` : "/team"} submitLabel={deskId ? "Save desk" : "Save desk"} />
      </form>
    </div>
  );
}
