"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/client";

export type Bar = {
  key: string;
  /** Short axis label; empty to skip the tick */
  label: string;
  value: number;
  /** Tooltip / table row heading */
  title: string;
  /** Formatted value shown first in the tooltip */
  display: string;
  /** Secondary tooltip lines */
  detail?: string[];
};

type BarChartProps = {
  bars: Bar[];
  unit: "money" | "count";
  ariaLabel: string;
  height?: number;
  /** Bar whose value is printed above it (defaults to the tallest) */
  labelKey?: string;
};

const BAR_COLOR = "#c98207"; // validated against the cream surface (dataviz validate_palette: all pass)
const MAX_BAR = 24;
const GAP = 2;

/** Rounded 4px data-end, square at the baseline. */
const barPath = (x: number, y: number, width: number, height: number) => {
  const r = Math.min(4, width / 2, height);
  return `M${x},${y + height}V${y + r}Q${x},${y} ${x + r},${y}H${x + width - r}Q${x + width},${y} ${x + width},${y + r}V${y + height}Z`;
};

const niceMax = (value: number) => {
  if (value <= 0) return 1;
  const exponent = 10 ** Math.floor(Math.log10(value));
  const fraction = value / exponent;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * exponent;
};

/**
 * Single-series column chart: thin columns, hairline grid, one direct label,
 * a per-column tooltip on hover and keyboard focus, and a table view.
 */
export const BarChart = ({ bars, unit, ariaLabel, height = 220, labelKey }: BarChartProps) => {
  const { locale, t } = useI18n();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const tableId = useId();

  useEffect(() => {
    const element = wrapRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const compact = new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en", { notation: "compact", maximumFractionDigits: 1 });
  const tick = (value: number) => (unit === "money" ? compact.format(value / 100) : compact.format(value));

  const axisWidth = 44;
  const top = 22;
  const bottom = 24;
  const plotWidth = Math.max(0, width - axisWidth);
  const plotHeight = height - top - bottom;
  const max = niceMax(Math.max(...bars.map((bar) => bar.value), 0));
  const ticks = [0, max / 2, max];
  const slot = bars.length ? plotWidth / bars.length : 0;
  const barWidth = Math.max(2, Math.min(MAX_BAR, slot - GAP * 2, slot * 0.62));
  const y = (value: number) => top + plotHeight - (value / max) * plotHeight;
  const labelIndex = labelKey ? bars.findIndex((bar) => bar.key === labelKey) : bars.reduce((best, bar, index) => (bar.value > (bars[best]?.value ?? -1) ? index : best), 0);
  const rtl = locale === "ar";
  const xOf = (index: number) => (rtl ? axisWidth + plotWidth - (index + 1) * slot : axisWidth + index * slot) + (slot - barWidth) / 2;
  const activeBar = active === null ? null : bars[active];

  return (
    <div>
      <div ref={wrapRef} className="relative" style={{ height }}>
        {width > 0 && (
          <svg width={width} height={height} role="img" aria-label={ariaLabel} aria-describedby={tableId} className="overflow-visible">
            {ticks.map((value) => (
              <g key={value}>
                <line x1={axisWidth} x2={width} y1={y(value)} y2={y(value)} stroke="#e2d7c5" strokeWidth={1} />
                <text x={rtl ? width : 0} y={y(value) + 4} textAnchor={rtl ? "end" : "start"} className="fill-stone text-[11px] tabular">
                  {tick(value)}
                </text>
              </g>
            ))}
            {bars.map((bar, index) => {
              const x = xOf(index);
              const barHeight = Math.max(bar.value > 0 ? 1 : 0, (bar.value / max) * plotHeight);
              return (
                <g key={bar.key}>
                  {bar.value > 0 && (
                    <path d={barPath(x, top + plotHeight - barHeight, barWidth, barHeight)} fill={BAR_COLOR} opacity={active === null || active === index ? 1 : 0.45} className="transition-opacity" />
                  )}
                  {bar.label && (
                    <text x={x + barWidth / 2} y={height - 6} textAnchor="middle" className="fill-stone text-[11px]">
                      {bar.label}
                    </text>
                  )}
                  {index === labelIndex && bar.value > 0 && (
                    <text x={x + barWidth / 2} y={top + plotHeight - barHeight - 6} textAnchor="middle" className="fill-ink text-[11px] font-semibold tabular">
                      {tick(bar.value)}
                    </text>
                  )}
                  {/* Hit target: the whole slot, taller than the mark. */}
                  <rect
                    x={rtl ? axisWidth + plotWidth - (index + 1) * slot : axisWidth + index * slot}
                    y={top}
                    width={slot}
                    height={plotHeight}
                    fill="transparent"
                    tabIndex={0}
                    role="button"
                    aria-label={`${bar.title}: ${bar.display}`}
                    onPointerEnter={() => setActive(index)}
                    onPointerLeave={() => setActive(null)}
                    onFocus={() => setActive(index)}
                    onBlur={() => setActive(null)}
                    className="outline-none"
                  />
                </g>
              );
            })}
          </svg>
        )}
        {activeBar && active !== null && (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-10 min-w-32 -translate-x-1/2 rounded-xl bg-ink px-3 py-2 text-cream shadow-lg"
            style={{ left: xOf(active) + barWidth / 2, top: Math.max(0, y(activeBar.value) - 64) }}
          >
            <p className="text-sm font-semibold tabular">{activeBar.display}</p>
            <p className="text-xs text-cream/70">{activeBar.title}</p>
            {activeBar.detail?.map((line) => (
              <p key={line} className="text-xs text-cream/70">
                {line}
              </p>
            ))}
          </div>
        )}
      </div>
      <details className="mt-2 text-xs text-stone">
        <summary className="w-fit cursor-pointer rounded-md px-1 hover:text-ink">{t("common.showTable")}</summary>
        <table id={tableId} className="mt-2 w-full text-start">
          <tbody>
            {bars.map((bar) => (
              <tr key={bar.key} className="border-t border-line">
                <th scope="row" className="py-1 text-start font-normal">{bar.title}</th>
                <td className="py-1 text-end tabular text-ink">{bar.display}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
};
