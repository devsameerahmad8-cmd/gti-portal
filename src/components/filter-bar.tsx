"use client";

export function FilterBar({
  search,
  onSearch,
  searchPlaceholder,
  status,
  statuses,
  onStatus,
  from,
  to,
  onFrom,
  onTo,
  sort,
  sorts,
  onSort,
  countLabel,
  showDates = true,
}: {
  search: string;
  onSearch: (value: string) => void;
  searchPlaceholder: string;
  status: string;
  statuses: string[];
  onStatus: (value: string) => void;
  from: string;
  to: string;
  onFrom: (value: string) => void;
  onTo: (value: string) => void;
  sort: string;
  sorts: { value: string; label: string }[];
  onSort: (value: string) => void;
  countLabel: string;
  showDates?: boolean;
}) {
  return (
    <div className="no-print rounded-2xl border border-line bg-card p-4">
      <div className="grid gap-3 lg:grid-cols-12">
        <label className="grid gap-1 text-xs font-medium text-muted lg:col-span-4">
          Search
          <input
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder={searchPlaceholder}
            className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-ink"
          />
        </label>
        <label className="grid gap-1 text-xs font-medium text-muted lg:col-span-2">
          Status
          <select value={status} onChange={(event) => onStatus(event.target.value)} className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-ink">
            {statuses.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        {showDates ? (
          <>
            <label className="grid gap-1 text-xs font-medium text-muted lg:col-span-2">
              From
              <input type="date" value={from} onChange={(event) => onFrom(event.target.value)} className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-ink" />
            </label>
            <label className="grid gap-1 text-xs font-medium text-muted lg:col-span-2">
              To
              <input type="date" value={to} onChange={(event) => onTo(event.target.value)} className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-ink" />
            </label>
          </>
        ) : null}
        <label className="grid gap-1 text-xs font-medium text-muted lg:col-span-2">
          Sort
          <select value={sort} onChange={(event) => onSort(event.target.value)} className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-ink">
            {sorts.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="mt-3 text-xs text-muted">{countLabel}</p>
    </div>
  );
}
