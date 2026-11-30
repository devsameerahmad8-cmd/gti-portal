"use client";

import { formatSar, lineItemsNet, vatSar } from "@/lib/format";
import type { LineItem } from "@/lib/types";

const field = "h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink";

export function vatBreakdown(items: LineItem[]) {
  const net = lineItemsNet(items);
  const vat = vatSar(net);
  return { net, vat, total: net + vat };
}

export function LineItemsEditor({
  items,
  onChange,
}: {
  items: LineItem[];
  onChange: (items: LineItem[]) => void;
}) {
  const { net, vat, total } = vatBreakdown(items);

  function update(id: string, patch: Partial<LineItem>) {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  return (
    <div className="grid gap-3 sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-navy">Line items (VAT 15%)</h3>
        <button
          type="button"
          className="h-9 rounded-lg border border-line px-3 text-sm text-navy"
          onClick={() =>
            onChange([...items, { id: crypto.randomUUID(), description: "", quantity: 1, unitPriceSar: 0 }])
          }
        >
          Add line
        </button>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted">
          No line items — enter a single amount below, or add lines and the total is worked out with 15% VAT.
        </p>
      ) : (
        <div className="grid gap-2">
          {items.map((item) => (
            <div key={item.id} className="grid gap-2 rounded-xl border border-line bg-[#fbfcfd] p-3 sm:grid-cols-[1fr_90px_130px_110px_auto]">
              <input
                value={item.description}
                onChange={(event) => update(item.id, { description: event.target.value })}
                placeholder="Description"
                className={field}
              />
              <input
                type="number"
                min="1"
                value={item.quantity}
                onChange={(event) => update(item.id, { quantity: Math.max(1, Number(event.target.value) || 1) })}
                className={field}
                aria-label="Quantity"
              />
              <input
                type="number"
                min="0"
                value={item.unitPriceSar}
                onChange={(event) => update(item.id, { unitPriceSar: Math.max(0, Number(event.target.value) || 0) })}
                className={field}
                aria-label="Unit price SAR"
              />
              <p className="flex h-10 items-center text-sm tabular-nums">{formatSar(item.quantity * item.unitPriceSar)}</p>
              <button
                type="button"
                className="h-10 rounded-lg border border-line px-3 text-sm text-rose-800"
                onClick={() => onChange(items.filter((entry) => entry.id !== item.id))}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
      {items.length > 0 ? (
        <dl className="grid max-w-sm gap-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Net</dt>
            <dd className="tabular-nums">{formatSar(net)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">VAT 15%</dt>
            <dd className="tabular-nums">{formatSar(vat)}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-1 font-medium text-navy">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatSar(total)}</dd>
          </div>
        </dl>
      ) : null}
    </div>
  );
}

export function VatBreakdownTable({ items, total }: { items: LineItem[]; total: number }) {
  if (items.length === 0) return null;
  const { net, vat } = vatBreakdown(items);
  return (
    <div className="overflow-hidden rounded-xl border border-line">
      <table className="w-full text-left text-sm">
        <thead className="bg-[#f7f9fb] text-xs text-muted">
          <tr>
            <th className="px-4 py-2 font-medium">Description</th>
            <th className="px-4 py-2 font-medium">Qty</th>
            <th className="px-4 py-2 font-medium">Unit price</th>
            <th className="px-4 py-2 font-medium">Line total</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-t border-line">
              <td className="px-4 py-2">{item.description}</td>
              <td className="px-4 py-2 tabular-nums">{item.quantity}</td>
              <td className="px-4 py-2 tabular-nums">{formatSar(item.unitPriceSar)}</td>
              <td className="px-4 py-2 tabular-nums">{formatSar(item.quantity * item.unitPriceSar)}</td>
            </tr>
          ))}
          <tr className="border-t border-line">
            <td colSpan={3} className="px-4 py-2 text-muted">Net</td>
            <td className="px-4 py-2 tabular-nums">{formatSar(net)}</td>
          </tr>
          <tr className="border-t border-line">
            <td colSpan={3} className="px-4 py-2 text-muted">VAT 15%</td>
            <td className="px-4 py-2 tabular-nums">{formatSar(vat)}</td>
          </tr>
          <tr className="border-t border-line font-medium text-navy">
            <td colSpan={3} className="px-4 py-2">Total</td>
            <td className="px-4 py-2 tabular-nums">{formatSar(total)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
