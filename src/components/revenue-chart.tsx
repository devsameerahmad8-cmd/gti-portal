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
  const width = 720;
  const height = 264;
  const baseline = 206;
  const chartHeight = 150;
  const slot = width / Math.max(points.length, 1);

  return (
    <section
      className="h-full rounded-2xl border border-line bg-card p-5 shadow-sm"
      aria-labelledby="revenue-overview-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="revenue-overview-heading" className="text-base font-medium text-navy">
            Revenue overview
          </h2>
          <p className="mt-1 text-sm text-muted">Billed amounts from issued invoices, excluding drafts</p>
        </div>
        <div className="flex rounded-lg border border-line bg-[#f7f9fb] p-1" role="group" aria-label="Chart range">
          {ranges.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={range === item}
              onClick={() => setRange(item)}
              className={
                item === range
                  ? "rounded-md bg-navy px-3 py-1.5 text-xs font-medium text-white"
                  : "rounded-md px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-white hover:text-ink"
              }
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mt-4 h-64 w-full sm:h-72"
        role="img"
        aria-label={`${range} billed amounts`}
      >
        {[0, 0.5, 1].map((step) => {
          const y = baseline - chartHeight * step;
          return <line key={step} x1="0" y1={y} x2={width} y2={y} stroke="#E1E6EC" />;
        })}
        {points.map((point, index) => {
          const barHeight = point.amount === 0 ? 2 : Math.max((point.amount / max) * chartHeight, 4);
          const barWidth = Math.min(32, Math.max(slot * 0.56, 8));
          const x = index * slot + (slot - barWidth) / 2;
          const y = baseline - barHeight;
          const current = index === points.length - 1;
          return (
            <g key={`${point.label}-${index}`}>
              <rect x={x} y={y} width={barWidth} height={barHeight} rx="2" fill={current ? "#0F2A44" : "#C9D2DC"}>
                <title>{`${point.label}: ${formatSar(point.amount)}`}</title>
              </rect>
              <text x={x + barWidth / 2} y="236" textAnchor="middle" fontSize="11" fill="#5C6B7A">
                {point.label}
              </text>
            </g>
          );
        })}
      </svg>
    </section>
  );
}
