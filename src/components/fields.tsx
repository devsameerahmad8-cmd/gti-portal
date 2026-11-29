import type { ReactNode } from "react";
import Link from "next/link";

const control = "h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink";

export function TextField({
  label,
  value,
  onChange,
  type = "text",
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="grid gap-1 text-sm font-medium text-ink">
      {label}
      <input type={type} required={required} value={value} onChange={(event) => onChange(event.target.value)} className={control} />
    </label>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="grid gap-1 text-sm font-medium text-ink">
      {label}
      <input
        type="number"
        min="0"
        step="1"
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={control}
      />
    </label>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  required?: boolean;
}) {
  return (
    <label className="grid gap-1 text-sm font-medium text-ink">
      {label}
      <select required={required} value={value} onChange={(event) => onChange(event.target.value)} className={control}>
        {options.map((option) => (
          <option key={option.value || "blank"} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function AreaField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-1 text-sm font-medium text-ink sm:col-span-2">
      {label}
      <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={4} className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink" />
    </label>
  );
}

export function FormActions({ cancelHref, submitLabel }: { cancelHref: string; submitLabel: string }) {
  return (
    <div className="flex flex-wrap gap-3 sm:col-span-2">
      <button type="submit" className="h-10 rounded-lg bg-navy px-4 text-sm font-medium text-white">
        {submitLabel}
      </button>
      <Link href={cancelHref} className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-sm text-ink">
        Cancel
      </Link>
    </div>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-900 sm:col-span-2">
      {children}
    </p>
  );
}
