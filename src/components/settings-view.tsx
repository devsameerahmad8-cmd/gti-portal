"use client";

import { PageHeader } from "@/components/page-header";
import { usePortal } from "@/lib/store";

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-4">
      <div>
        <p className="text-sm font-medium text-ink">{label}</p>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={checked ? "h-7 w-12 rounded-full bg-navy p-1" : "h-7 w-12 rounded-full bg-slate-300 p-1"}
      >
        <span className={checked ? "block h-5 w-5 translate-x-5 rounded-full bg-white" : "block h-5 w-5 rounded-full bg-white"} />
      </button>
    </div>
  );
}

export function SettingsView() {
  const { settings, updateSettings, resetBooks } = usePortal();

  return (
    <div className="grid gap-5">
      <PageHeader title="Settings" description="Display choices for this sample portal. Currency stays in SAR." />
      <section className="divide-y divide-line rounded-2xl border border-line bg-card px-5">
        <div className="py-4">
          <p className="text-sm font-medium">Portal</p>
          <p className="mt-1 text-sm text-muted">GTI Inspection Portal · Manager desk · SAR</p>
        </div>
        <Toggle
          label="Compact tables"
          description="Tighten the row height on list tables."
          checked={settings.compactTables}
          onChange={(value) => updateSettings({ compactTables: value })}
        />
        <Toggle
          label="Sample banner"
          description="Keep the demonstration notice under the header."
          checked={settings.showSampleBanner}
          onChange={(value) => updateSettings({ showSampleBanner: value })}
        />
        <div className="py-4">
          <p className="text-sm font-medium">Reset sample books</p>
          <p className="mt-1 text-sm text-muted">Restore the original demonstration clients, jobs, certificates, quotes, invoices, and payments.</p>
          <button
            type="button"
            className="mt-3 rounded-lg border border-line px-4 py-2 text-sm"
            onClick={() => {
              if (window.confirm("Restore the original sample books?")) resetBooks();
            }}
          >
            Restore sample data
          </button>
        </div>
      </section>
    </div>
  );
}
