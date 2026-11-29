"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { cx } from "@/lib/format";
import { usePortal } from "@/lib/store";

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
};

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  href,
  empty,
  caption,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  href?: (row: T) => string;
  empty: string;
  caption: string;
}) {
  const router = useRouter();
  const { settings } = usePortal();
  const pad = settings.compactTables ? "px-3 py-2" : "px-4 py-3.5";

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-card px-6 py-14 text-center">
        <p className="text-sm text-muted">{empty}</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-card">
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-[#f7f9fb] text-xs uppercase tracking-[0.14em] text-muted">
            <tr>
              {columns.map((column) => (
                <th key={column.key} scope="col" className={cx("px-4 py-3 font-medium", column.className)}>
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const destination = href?.(row);
              return (
                <tr
                  key={rowKey(row)}
                  tabIndex={destination ? 0 : undefined}
                  className={cx("border-t border-line", destination && "cursor-pointer hover:bg-[#f4f7fa]")}
                  onClick={destination ? () => router.push(destination) : undefined}
                  onKeyDown={
                    destination
                      ? (event) => {
                          if (event.key === "Enter") router.push(destination);
                        }
                      : undefined
                  }
                >
                  {columns.map((column) => (
                    <td key={column.key} className={cx(pad, "align-middle text-ink", column.className)}>
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-line md:hidden">
        {rows.map((row) => {
          const destination = href?.(row);
          const content = (
            <span className="grid gap-2">
              {columns.map((column) => (
                <span key={column.key} className="flex items-start justify-between gap-4">
                  <span className="text-xs uppercase tracking-[0.12em] text-muted">{column.header}</span>
                  <span className="text-right text-sm text-ink">{column.cell(row)}</span>
                </span>
              ))}
            </span>
          );
          return (
            <li key={rowKey(row)}>
              {destination ? (
                <button type="button" onClick={() => router.push(destination)} className="w-full px-4 py-4 text-left">
                  {content}
                </button>
              ) : (
                <div className="px-4 py-4">{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
