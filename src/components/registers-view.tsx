"use client";

import { useParams } from "next/navigation";
import { useMemo } from "react";
import { DataTable } from "@/components/data-table";
import { FilterBar } from "@/components/filter-bar";
import { DetailFrame, FactGrid, MissingRecord, PageHeader, Panel } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { useListFilters } from "@/components/use-list-filters";
import { formatDate, inDateRange, includesQuery } from "@/lib/format";
import { usePortal } from "@/lib/store";
import { REGISTER_CATEGORIES, REGISTER_STATUSES, type RegisterStatus } from "@/lib/types";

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
      <PageHeader title="Registers" description="Sample equipment and instrument register. Dates are the next due check." />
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
  const { data, updateRegisterStatus } = usePortal();
  const item = data.registers.find((entry) => entry.id === params.id);
  if (!item) return <MissingRecord href="/registers" label="Back to registers" />;

  return (
    <DetailFrame backHref="/registers" backLabel="Registers" kicker={item.code} title={item.asset} badge={<StatusBadge value={item.status} />}>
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
