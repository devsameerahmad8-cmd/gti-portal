import { cx } from "@/lib/format";

const tones: Record<string, string> = {
  Waiting: "bg-amber-50 text-amber-950 ring-amber-200",
  Pending: "bg-amber-50 text-amber-950 ring-amber-200",
  New: "bg-amber-50 text-amber-950 ring-amber-200",
  Due: "bg-amber-50 text-amber-950 ring-amber-200",
  Approved: "bg-sky-50 text-sky-950 ring-sky-200",
  Scheduled: "bg-sky-50 text-sky-950 ring-sky-200",
  Sent: "bg-sky-50 text-sky-950 ring-sky-200",
  Issued: "bg-emerald-50 text-emerald-950 ring-emerald-200",
  Paid: "bg-emerald-50 text-emerald-950 ring-emerald-200",
  Completed: "bg-emerald-50 text-emerald-950 ring-emerald-200",
  Received: "bg-emerald-50 text-emerald-950 ring-emerald-200",
  Active: "bg-emerald-50 text-emerald-950 ring-emerald-200",
  Available: "bg-emerald-50 text-emerald-950 ring-emerald-200",
  "In service": "bg-emerald-50 text-emerald-950 ring-emerald-200",
  Accepted: "bg-emerald-50 text-emerald-950 ring-emerald-200",
  Satisfactory: "bg-emerald-50 text-emerald-950 ring-emerald-200",
  "In progress": "bg-[#e7eef5] text-navy ring-[#c9d6e5]",
  "On assignment": "bg-[#e7eef5] text-navy ring-[#c9d6e5]",
  Overdue: "bg-rose-50 text-rose-950 ring-rose-200",
  Failed: "bg-rose-50 text-rose-950 ring-rose-200",
  Declined: "bg-rose-50 text-rose-950 ring-rose-200",
  Rejected: "bg-rose-50 text-rose-950 ring-rose-200",
  Void: "bg-rose-50 text-rose-950 ring-rose-200",
  Reorder: "bg-rose-50 text-rose-950 ring-rose-200",
  Unsatisfactory: "bg-rose-50 text-rose-950 ring-rose-200",
  "Out of service": "bg-rose-50 text-rose-950 ring-rose-200",
  Quarantine: "bg-rose-50 text-rose-950 ring-rose-200",
  Draft: "bg-slate-100 text-slate-700 ring-slate-200",
  "On hold": "bg-slate-100 text-slate-700 ring-slate-200",
  Expired: "bg-slate-100 text-slate-700 ring-slate-200",
  Cancelled: "bg-slate-100 text-slate-700 ring-slate-200",
  "Off duty": "bg-slate-100 text-slate-700 ring-slate-200",
};

export function StatusBadge({ value }: { value: string }) {
  return (
    <span className={cx("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset", tones[value] ?? "bg-slate-100 text-slate-700 ring-slate-200")}>
      {value}
    </span>
  );
}
