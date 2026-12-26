"use client";

import { formatMonthLabel } from "@/lib/format";

export function HorizontalBarList({
  title,
  subtitle,
  items,
  barColor = "#0F172A",
}: {
  title: string;
  subtitle: string;
  items: { id: string; name: string; count: number }[];
  barColor?: string;
}) {
  const max = Math.max(1, ...items.map((item) => item.count));

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-[#0F172A]">{title}</h3>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>

      {items.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-400">
          No breakdown data available yet.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const pct = item.count === 0 ? 0 : Math.max(4, (item.count / max) * 100);
            return (
              <div key={item.id} className="space-y-1">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="truncate font-medium text-slate-700">
                    {item.name}
                  </span>
                  <span className="shrink-0 font-semibold text-[#0F172A] tabular-nums">
                    {item.count}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function MonthlyTrendChart({
  items,
}: {
  items: { month: string; count: number }[];
}) {
  const visible = items.slice(-6);
  const max = Math.max(1, ...visible.map((i) => i.count));
  const chartHeight = 148;
  const chartWidth = 420;
  const paddingBottom = 28;
  const paddingTop = 20;
  const usableHeight = chartHeight - paddingBottom - paddingTop;

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-[#0F172A]">Monthly Trend</h3>
        <p className="text-xs text-slate-500">
          Press releases scheduled by month
        </p>
      </div>

      {visible.length === 0 ? (
        <div className="flex h-[168px] items-center justify-center text-xs text-slate-400">
          No monthly trend data yet.
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="h-[168px] w-full min-w-[260px]"
            role="img"
            aria-label="Monthly press release volume bar chart"
          >
            {/* Subtle horizontal baseline grid */}
            {[0, 0.5, 1].map((fraction) => {
              const y = paddingTop + usableHeight * (1 - fraction);
              return (
                <line
                  key={fraction}
                  x1={12}
                  y1={y}
                  x2={chartWidth - 12}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                  strokeDasharray={fraction === 0 ? undefined : "3 3"}
                />
              );
            })}

            {visible.map((item, idx) => {
              const slotWidth = (chartWidth - 24) / visible.length;
              const barWidth = Math.min(44, slotWidth * 0.56);
              const x = 12 + idx * slotWidth + (slotWidth - barWidth) / 2;
              const barHeight =
                item.count === 0 ? 2 : Math.max(8, (item.count / max) * usableHeight);
              const y = paddingTop + usableHeight - barHeight;

              return (
                <g key={item.month}>
                  <rect
                    x={x}
                    y={y}
                    width={barWidth}
                    height={barHeight}
                    rx={4}
                    fill={idx === visible.length - 1 ? "#B45309" : "#0F172A"}
                  />
                  <text
                    x={x + barWidth / 2}
                    y={y - 6}
                    textAnchor="middle"
                    fill="#0F172A"
                    fontSize="11"
                    fontWeight="600"
                    className="tabular-nums"
                  >
                    {item.count}
                  </text>
                  <text
                    x={x + barWidth / 2}
                    y={chartHeight - 8}
                    textAnchor="middle"
                    fill="#64748B"
                    fontSize="10"
                  >
                    {formatMonthLabel(item.month)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}
