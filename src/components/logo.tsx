import { cx } from "@/lib/format";

export function ShieldMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cx("h-9 w-9", className)} aria-hidden>
      <path d="M24 3.5 42 11v13.2C42 35.2 33.6 42.4 24 45.5 14.4 42.4 6 35.2 6 24.2V11L24 3.5Z" fill="currentColor" />
      <path d="M24 9.2 36.5 14.6v9.4c0 7.4-5.4 12.6-12.5 15-7.1-2.4-12.5-7.6-12.5-15v-9.4L24 9.2Z" fill="#163656" />
      <path d="M24 16.2 28.2 23.2h-8.4L24 16.2Z" fill="#C6A15B" />
      <path d="M16.5 26.2h15v2.6h-15v-2.6Z" fill="#C6A15B" />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <ShieldMark className={light ? "text-white" : "text-navy"} />
      <span className="min-w-0">
        <span className={cx("block text-sm font-semibold tracking-[0.18em]", light ? "text-white" : "text-navy")}>GTI</span>
        <span className={cx("block text-xs", light ? "text-white/70" : "text-muted")}>Inspection Portal</span>
      </span>
    </span>
  );
}
