"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { cx } from "@/lib/format";

export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-muted">
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="flex items-center gap-2">
          {index > 0 ? <span aria-hidden>/</span> : null}
          {item.href ? (
            <Link href={item.href} className="text-navy hover:underline">
              {item.label}
            </Link>
          ) : (
            <span className="text-ink">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function CountHeading({
  count,
  label,
  action,
}: {
  count: number;
  label: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-base font-medium text-navy">
        <span className="tabular-nums">{count}</span> {label}
      </h2>
      {action}
    </div>
  );
}

export function SearchPanel({
  value,
  onChange,
  onSubmit,
  placeholder,
  children,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid min-w-[220px] flex-1 gap-1 text-xs font-medium text-muted">
          Search
          <input
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") onSubmit?.();
            }}
            placeholder={placeholder}
            className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-ink"
          />
        </label>
        <button
          type="button"
          onClick={() => onSubmit?.()}
          className="h-10 rounded-lg bg-navy px-4 text-sm font-medium text-white"
        >
          Search
        </button>
        {children}
      </div>
    </div>
  );
}

export function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid min-w-[140px] gap-1 text-xs font-medium text-muted">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-ink"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Pagination({
  page,
  pageCount,
  onPage,
}: {
  page: number;
  pageCount: number;
  onPage: (page: number) => void;
}) {
  if (pageCount <= 1) return null;
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-3 shadow-sm">
      <p className="text-sm text-muted">
        Page <span className="tabular-nums text-ink">{page}</span> of{" "}
        <span className="tabular-nums text-ink">{pageCount}</span>
      </p>
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          className="rounded-lg border border-line px-3 py-1.5 text-sm text-navy disabled:opacity-40"
        >
          Newer
        </button>
        {pages.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onPage(item)}
            className={cx(
              "min-w-9 rounded-lg px-2.5 py-1.5 text-sm tabular-nums",
              item === page ? "bg-navy text-white" : "border border-line text-navy hover:bg-[#f7f9fb]",
            )}
          >
            {item}
          </button>
        ))}
        <button
          type="button"
          disabled={page >= pageCount}
          onClick={() => onPage(page + 1)}
          className="rounded-lg border border-line px-3 py-1.5 text-sm text-navy disabled:opacity-40"
        >
          Older
        </button>
      </div>
    </div>
  );
}

export function usePagedRows<T>(rows: T[], pageSize = 6) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const slice = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }, [rows, safePage, pageSize]);

  function setPageSafe(next: number) {
    setPage(Math.min(Math.max(1, next), pageCount));
  }

  return { page: safePage, pageCount, rows: slice, setPage: setPageSafe, pageSize };
}

export function CategoryPills({
  categories,
  active,
  onChange,
}: {
  categories: { id: string; label: string; count?: number }[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {categories.map((category) => (
        <button
          key={category.id}
          type="button"
          onClick={() => onChange(category.id)}
          className={cx(
            "rounded-full px-3 py-1.5 text-sm transition-colors",
            active === category.id ? "bg-navy text-white" : "border border-line bg-card text-ink hover:border-navy/30",
          )}
        >
          {category.label}
          {typeof category.count === "number" ? (
            <span className="ml-2 tabular-nums opacity-70">{category.count}</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

export function SummaryTiles({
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
