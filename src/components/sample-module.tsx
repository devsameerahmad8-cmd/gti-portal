"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { CountHeading, Pagination, SearchPanel, usePagedRows } from "@/components/list-chrome";
import { PageHeader } from "@/components/page-header";
import { cx, includesQuery } from "@/lib/format";

export type SampleColumn<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
};

export function SampleEmpty({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-card px-6 py-14 text-center shadow-sm">
      <p className="text-sm font-medium text-navy">{title}</p>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted">{body}</p>
      <p className="mt-4 text-xs text-muted">Sample workspace — no live client records</p>
    </div>
  );
}

export function SampleCards({
  items,
}: {
  items: { label: string; value: string; hint?: string }[];
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-2xl border border-line bg-card p-4 shadow-sm">
          <p className="text-sm text-muted">{item.label}</p>
          <p className="mt-3 text-2xl font-medium tabular-nums tracking-tight text-navy">{item.value}</p>
          {item.hint ? <p className="mt-2 text-xs text-muted">{item.hint}</p> : null}
        </div>
      ))}
    </div>
  );
}

export function SampleTablePage<T>({
  title,
  description,
  action,
  rows,
  rowKey,
  columns,
  searchKeys,
  searchPlaceholder = "Search sample records",
  emptyTitle = "No sample records on this page",
  emptyBody = "This GTI sample view has nothing to show for the current filters.",
  href,
  filters,
  pageSize = 8,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  rows: T[];
  rowKey: (row: T) => string;
  columns: SampleColumn<T>[];
  searchKeys: (row: T) => string[];
  searchPlaceholder?: string;
  emptyTitle?: string;
  emptyBody?: string;
  href?: (row: T) => string;
  filters?: ReactNode;
  pageSize?: number;
}) {
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const filtered = useMemo(
    () => rows.filter((row) => includesQuery(search, searchKeys(row))),
    [rows, search, searchKeys],
  );
  const paged = usePagedRows(filtered, pageSize);

  return (
    <div className="mx-auto grid max-w-[1440px] gap-5">
      <PageHeader title={title} description={description} action={action} />
      <SearchPanel
        value={draft}
        onChange={setDraft}
        onSubmit={() => setSearch(draft)}
        placeholder={searchPlaceholder}
      >
        {filters}
      </SearchPanel>
      <CountHeading count={filtered.length} label="shown" />
      {filtered.length === 0 ? (
        <SampleEmpty title={emptyTitle} body={emptyBody} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-[#f7f9fb] text-xs text-muted">
                <tr>
                  {columns.map((column) => (
                    <th key={column.key} scope="col" className={cx("px-4 py-3 font-medium", column.className)}>
                      {column.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paged.rows.map((row) => {
                  const key = rowKey(row);
                  const link = href?.(row);
                  return (
                    <tr key={key} className="border-t border-line">
                      {columns.map((column, index) => (
                        <td key={column.key} className={cx("px-4 py-3 align-middle text-ink", column.className)}>
                          {index === 0 && link ? (
                            <Link href={link} className="font-medium text-navy hover:underline">
                              {column.cell(row)}
                            </Link>
                          ) : (
                            column.cell(row)
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <Pagination page={paged.page} pageCount={paged.pageCount} onPage={paged.setPage} />
    </div>
  );
}

export function SampleFormPage({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto grid max-w-[960px] gap-5">
      <PageHeader title={title} description={description} />
      <div className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6">{children}</div>
    </div>
  );
}

export function SampleNotice({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-[#eadcba] bg-[#fbf6ea] px-4 py-3 text-sm text-[#6d5420]">{children}</p>
  );
}
