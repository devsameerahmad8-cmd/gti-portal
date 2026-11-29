"use client";

import { useState } from "react";
import { formatSar } from "@/lib/format";
import { revenueSeries, type ChartRange } from "@/lib/metrics";
import { usePortal } from "@/lib/store";

const ranges: ChartRange[] = ["Daily", "Weekly", "Monthly", "Yearly"];

export function RevenueChart() {
  const { data } = usePortal();
  const [range, setRange] = useState<ChartRange>("Monthly");
  const points = revenueSeries(data, range);
  const max = Math.max(...points.map((point) => point.amount), 1);
  const width = 640;
  const height = 220;
  const slot = width / Math.max(points.length, 1);

  return (
    <section className="rounded-2xl border border-line bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-navy">Billed amount</h2>
          <p className="mt-1 text-xs text-muted">Sample invoices, excluding drafts.</p>
        </div>
        <div className="flex rounded-lg bg-[#f4f7fa] p-1" role="group" aria-label="Chart range">
          {ranges.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={range === item}
              onClick={() => setRange(item)}
              className={item === range ? "rounded-md bg-navy px-3 py-1.5 text-xs font-medium text-white" : "rounded-md px-3 py-1.5 text-xs font-medium text-muted"}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="mt-4 h-56 w-full" role="img" aria-label={`${range} billed amounts`}>
        <line x1="0" y1="180" x2={width} y2="180" stroke="#E1E6EC" />
        {points.map((point, index) => {
          const barHeight = point.amount === 0 ? 2 : (point.amount / max) * 150;
          const barWidth = Math.max(slot * 0.55, 8);
          const x = index * slot + (slot - barWidth) / 2;
          const y = 180 - barHeight;
          const current = index === points.length - 1;
          return (
            <g key={`${point.label}-${index}`}>
              <rect x={x} y={y} width={barWidth} height={barHeight} rx="3" fill={current ? "#C6A15B" : "#0F2A44"}>
                <title>{`${point.label}: ${formatSar(point.amount)}`}</title>
              </rect>
              <text x={x + barWidth / 2} y="202" textAnchor="middle" fontSize="11" fill="#5C6B7A">
                {point.label}
              </text>
            </g>
          );
        })}
      </svg>
    </section>
  );
}
