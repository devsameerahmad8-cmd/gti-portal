"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function useListFilters(defaultSort = "date-desc") {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const search = params.get("q") ?? "";
  const status = params.get("status") ?? "All";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const sort = params.get("sort") ?? defaultSort;

  function update(key: string, value: string, clearValues: string[]) {
    const next = new URLSearchParams(params.toString());
    if (clearValues.includes(value)) next.delete(key);
    else next.set(key, value);
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return {
    search,
    setSearch: (value: string) => update("q", value, [""]),
    status,
    setStatus: (value: string) => update("status", value, ["All"]),
    from,
    setFrom: (value: string) => update("from", value, [""]),
    to,
    setTo: (value: string) => update("to", value, [""]),
    sort,
    setSort: (value: string) => update("sort", value, [defaultSort]),
  };
}
