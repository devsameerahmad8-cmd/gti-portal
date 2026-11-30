"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { Logo, ShieldMark } from "@/components/logo";
import { cx, formatLong, riyadhTodayIso } from "@/lib/format";
import {
  groupHasActive,
  isNavItemActive,
  navGroups,
  topLinks,
  type NavGroup,
  type NavLink,
} from "@/lib/nav";
import { clearSession, readSession } from "@/lib/session";
import { usePortal } from "@/lib/store";

const FAV_KEY = "gti-portal-favourites";
const COLLAPSE_KEY = "gti-portal-sidebar-collapsed";
const OPEN_GROUPS_KEY = "gti-portal-open-groups";

function readOpenGroups(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(OPEN_GROUPS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    return Object.fromEntries(
      Object.entries(parsed as Record<string, unknown>).filter(([, value]) => typeof value === "boolean"),
    ) as Record<string, boolean>;
  } catch {
    return {};
  }
}

function readFavourites(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(FAV_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function ShellFallback() {
  return (
    <div className="min-h-screen bg-canvas">
      <div className="h-14 bg-navy" />
      <div className="mx-auto grid max-w-6xl gap-4 px-6 py-8">
        <div className="h-10 w-56 animate-pulse rounded-lg bg-white" />
        <div className="h-40 animate-pulse rounded-2xl bg-white" />
      </div>
    </div>
  );
}

function FavouriteButton({
  id,
  label,
  favoured,
  onToggle,
}: {
  id: string;
  label: string;
  favoured: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <button
      type="button"
      aria-label={favoured ? `Remove ${label} from favourites` : `Add ${label} to favourites`}
      aria-pressed={favoured}
      onClick={() => onToggle(id)}
      className={cx(
        "absolute top-1/2 right-1.5 -translate-y-1/2 rounded p-0.5 transition-colors",
        favoured ? "text-sand" : "text-white/0 group-hover/item:text-white/45 hover:!text-sand",
      )}
    >
      <Icon name="star" className="h-3.5 w-3.5" />
    </button>
  );
}

function NavPanel({
  pathname,
  collapsed,
  onNavigate,
}: {
  pathname: string;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const [query, setQuery] = useState("");
  const [favourites, setFavourites] = useState<string[]>(() => readFavourites());
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => readOpenGroups());

  // The group holding the current page opens automatically in resolveExpanded
  // below, unless the manager closed it — no effect needed.
  const needle = query.trim().toLowerCase();

  const filteredTop = useMemo(() => {
    if (!needle) return topLinks;
    return topLinks.filter((item) => item.label.toLowerCase().includes(needle));
  }, [needle]);

  const filteredGroups = useMemo(() => {
    if (!needle) return navGroups;
    return navGroups
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) => item.label.toLowerCase().includes(needle) || group.label.toLowerCase().includes(needle),
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [needle]);

  function resolveExpanded(group: NavGroup, overrides: Record<string, boolean>) {
    if (needle) return true;
    if (Object.prototype.hasOwnProperty.call(overrides, group.id)) return overrides[group.id];
    if (groupHasActive(pathname, group)) return true;
    return group.defaultOpen;
  }

  function groupExpanded(group: NavGroup) {
    return resolveExpanded(group, openGroups);
  }

  function toggleGroup(group: NavGroup) {
    setOpenGroups((current) => {
      const next = { ...current, [group.id]: !resolveExpanded(group, current) };
      try {
        window.localStorage.setItem(OPEN_GROUPS_KEY, JSON.stringify(next));
      } catch {
        // Sidebar state is a nicety; a full store must never break navigation.
      }
      return next;
    });
  }

  function toggleFavourite(id: string) {
    setFavourites((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      window.localStorage.setItem(FAV_KEY, JSON.stringify(next));
      return next;
    });
  }

  function renderLink(link: NavLink, groupItems: NavLink[] = [], nested = false) {
    const current = isNavItemActive(pathname, link.href, groupItems);
    const favoured = favourites.includes(link.id);
    return (
      <div key={link.id} className="group/item relative">
        <Link
          href={link.href}
          title={link.label}
          aria-current={current ? "page" : undefined}
          onClick={onNavigate}
          className={cx(
            "flex items-center rounded-lg text-sm transition-colors",
            collapsed ? "justify-center px-2 py-2" : cx("gap-2.5 border-l-2 py-2 pr-8", nested ? "px-3" : "px-2.5"),
            current ? "border-sand bg-white/10 text-white" : "border-transparent text-white/75 hover:bg-white/5 hover:text-white",
          )}
        >
          <Icon name={link.icon} className="h-4 w-4 shrink-0" />
          {!collapsed ? <span className="min-w-0 flex-1 truncate">{link.label}</span> : null}
        </Link>
        {!collapsed ? (
          <FavouriteButton id={link.id} label={link.label} favoured={favoured} onToggle={toggleFavourite} />
        ) : null}
      </div>
    );
  }

  const noResults = filteredTop.length === 0 && filteredGroups.length === 0;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {!collapsed ? (
        <label className="relative block">
          <span className="sr-only">Search modules</span>
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-white/55" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search"
            className="h-9 w-full rounded-lg border border-white/15 bg-white/10 pr-3 pl-9 text-sm text-white placeholder:text-white/45 outline-none transition-colors focus:border-sand/60 focus:bg-white/15"
          />
        </label>
      ) : (
        <div className="flex justify-center">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white/70" title="Search">
            <Icon name="search" className="h-4 w-4" />
          </span>
        </div>
      )}

      <nav className="mt-5 flex-1 overflow-y-auto" aria-label="Portal">
        <div className="grid gap-1">
          {filteredTop.map((link) => renderLink(link))}

          {filteredGroups.map((group) => {
            const expanded = groupExpanded(group);
            return (
              <div key={group.id} className="mt-2">
                {!collapsed ? (
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => toggleGroup(group)}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm font-medium text-white/80 transition-colors hover:bg-white/5 hover:text-white"
                  >
                    <span className="min-w-0 flex-1 truncate">{group.label}</span>
                    <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] tabular-nums text-white/70">
                      {group.badge}
                    </span>
                    <Icon
                      name="chevron"
                      className={cx("h-4 w-4 shrink-0 transition-transform", expanded ? "rotate-0" : "-rotate-90")}
                    />
                  </button>
                ) : (
                  <p className="px-1 text-center text-[10px] tracking-wide text-white/40" title={group.label}>
                    {group.label.slice(0, 1)}
                  </p>
                )}
                {expanded || collapsed ? (
                  <div className={cx("grid gap-1", !collapsed && "mt-1")}>
                    {group.items.map((link) => renderLink(link, group.items, true))}
                  </div>
                ) : null}
              </div>
            );
          })}

          {noResults ? <p className="px-2 pt-3 text-sm text-white/55">No modules match that search</p> : null}
        </div>
      </nav>
    </div>
  );
}

export function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { settings } = usePortal();
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [today, setToday] = useState(() => formatLong(riyadhTodayIso()));

  useEffect(() => {
    if (!readSession()) {
      router.replace("/login");
      return;
    }
    queueMicrotask(() => {
      setReady(true);
      setToday(formatLong(riyadhTodayIso()));
      setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1");
    });
  }, [router]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function toggleCollapsed() {
    setCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
      return next;
    });
  }

  if (!ready) return <ShellFallback />;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <div className="flex min-h-screen">
        <aside
          className={cx(
            "no-print sticky top-0 hidden h-screen shrink-0 flex-col bg-navy py-5 text-white transition-[width] duration-200 lg:flex",
            collapsed ? "w-[72px] px-3" : "w-64 px-4",
          )}
        >
          {collapsed ? (
            <div className="flex flex-col items-center gap-3">
              <ShieldMark className="h-8 w-8 text-white" />
              <button
                type="button"
                aria-label="Expand sidebar"
                aria-pressed={true}
                onClick={toggleCollapsed}
                className="rounded-md p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              >
                <Icon name="panelLeft" className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <Logo light />
              <button
                type="button"
                aria-label="Collapse sidebar"
                aria-pressed={false}
                onClick={toggleCollapsed}
                className="rounded-md p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              >
                <Icon name="panelLeft" className="h-4 w-4" />
              </button>
            </div>
          )}
          <div className="mt-6 min-h-0 flex-1">
            <NavPanel pathname={pathname} collapsed={collapsed} />
          </div>
          {!collapsed ? (
            <p className="mt-4 rounded-lg bg-white/10 px-3 py-2 text-xs text-white/80">Sample data</p>
          ) : (
            <p className="mt-4 text-center text-[10px] text-white/45">Sample</p>
          )}
        </aside>
        {open ? (
          <div className="no-print fixed inset-0 z-40 lg:hidden">
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-navy/50" onClick={() => setOpen(false)} />
            <div className="relative flex h-full w-72 flex-col bg-navy px-4 py-5 text-white">
              <div className="flex items-center justify-between">
                <Logo light />
                <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="rounded-md p-2">
                  <Icon name="close" />
                </button>
              </div>
              <div className="mt-6 min-h-0 flex-1">
                <NavPanel pathname={pathname} collapsed={false} onNavigate={() => setOpen(false)} />
              </div>
            </div>
          </div>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="topbar sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-card/95 px-4 py-3 backdrop-blur sm:px-6">
            <div className="flex items-center gap-3">
              <button type="button" className="rounded-md p-2 text-navy lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
                <Icon name="menu" />
              </button>
              <p className="text-sm text-muted">{today}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-navy sm:inline">Manager desk</span>
              <button
                type="button"
                className="rounded-lg border border-line px-3 py-1.5 text-sm text-ink"
                onClick={() => {
                  clearSession();
                  router.replace("/login");
                }}
              >
                Sign out
              </button>
            </div>
          </header>
          {settings.showSampleBanner ? (
            <p className="no-print border-b border-[#eadcba] bg-[#fbf6ea] px-4 py-2 text-sm text-[#6d5420] sm:px-6">
              Sample portal. Clients, orders, certificates, and amounts are demonstration records only.
            </p>
          ) : null}
          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
