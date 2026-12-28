"use client";

import { RiLineChartLine } from "@remixicon/react";
import { CartesianGrid, LabelList, Line, LineChart, XAxis, YAxis } from "recharts";

import { EmptyState } from "@/components/shared/empty-state";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatGpa } from "@/lib/format";

/** Warna divalidasi (dataviz validate_palette) — token `--chart-ips` / `--chart-ipk` per tema. */
const config = {
  ips: { label: "IPS", color: "var(--chart-ips)" },
  ipk: { label: "IPK", color: "var(--chart-ipk)" },
} satisfies ChartConfig;

type Point = { label: string; name: string; ips: number | null; ipk: number | null };

/** "Semester Ganjil 2024/2025" → "Ganjil 24/25" untuk label sumbu X. */
function shortPeriod(name: string): string {
  const m = /(Ganjil|Genap|Pendek)\D*(\d{2})(\d{2})\s*\/\s*(\d{2})(\d{2})/i.exec(name);
  return m ? `${m[1]} ${m[3]}/${m[5]}` : name;
}

/**
 * FR-KHS-04: tren IPS & IPK per semester. Satu sumbu yang dimulai dari 3,00 (atau lebih rendah bila
 * perlu) agar perbedaan terbaca; label nilai di tiap titik (≤ 6 semester) atau titik terakhir saja; tabel alternatif.
 */
export function GpaTrendChart({ points }: { points: Point[] }) {
  if (points.length === 0) {
    return <EmptyState size="compact" icon={RiLineChartLine} title="Belum ada nilai final" />;
  }
  const last = points.length - 1;
  const labelAll = points.length <= 6;
  const data = points.map((p, i) => ({
    ...p,
    tick: `${p.label} · ${shortPeriod(p.name)}`,
    ipsLabel: (labelAll || i === last) && p.ips != null ? formatGpa(p.ips) : "",
    ipkLabel: (labelAll || i === last) && p.ipk != null ? formatGpa(p.ipk) : "",
  }));
  const values = points.flatMap((p) => [p.ips, p.ipk]).filter((v): v is number => v != null);
  const floor = Math.min(3, Math.floor(Math.min(...values, 4) * 2) / 2);
  const step = 4 - floor <= 1 ? 0.25 : 0.5;
  const ticks = Array.from({ length: Math.round((4 - floor) / step) + 1 }, (_, i) => floor + i * step);

  return (
    <figure className="space-y-3">
      <ChartContainer config={config} className="aspect-auto h-64 w-full">
        <LineChart data={data} margin={{ top: 20, right: 28, left: 0, bottom: 0 }} accessibilityLayer>
          <CartesianGrid vertical={false} strokeDasharray="0" className="stroke-border/60" />
          <XAxis
            dataKey="tick"
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            padding={{ left: 32, right: 32 }}
            interval="preserveStartEnd"
          />
          <YAxis
            domain={[floor, 4]}
            ticks={ticks}
            tickFormatter={(v: number) => formatGpa(v)}
            tickLine={false}
            axisLine={false}
            width={36}
            allowDataOverflow
          />
          <ChartTooltip
            cursor={{ strokeDasharray: "3 3" }}
            content={
              <ChartTooltipContent
                labelFormatter={(_, payload) => payload?.[0]?.payload?.name ?? ""}
                formatter={(value, name) => (
                  <div className="flex w-full justify-between gap-4">
                    <span className="text-muted-foreground">
                      {config[name as keyof typeof config]?.label}
                    </span>
                    <span className="font-mono font-medium tabular-nums">{formatGpa(Number(value))}</span>
                  </div>
                )}
              />
            }
          />
          <ChartLegend align="left" content={<ChartLegendContent className="justify-start" />} />
          <Line
            dataKey="ips"
            type="monotone"
            stroke="var(--color-ips)"
            strokeWidth={2}
            dot={{ r: 4, strokeWidth: 2, fill: "var(--color-card)" }}
            activeDot={{ r: 6 }}
            connectNulls
            isAnimationActive={false}
          >
            <LabelList
              dataKey="ipsLabel"
              position="top"
              offset={10}
              className="fill-foreground text-[11px] font-bold"
            />
          </Line>
          {/* Encoding kedua selain warna: garis putus-putus */}
          <Line
            dataKey="ipk"
            type="monotone"
            stroke="var(--color-ipk)"
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={{ r: 4, strokeWidth: 2, fill: "var(--color-card)" }}
            activeDot={{ r: 6 }}
            connectNulls
            isAnimationActive={false}
          >
            <LabelList
              dataKey="ipkLabel"
              position="bottom"
              offset={10}
              className="fill-foreground text-[11px] font-bold"
            />
          </Line>
        </LineChart>
      </ChartContainer>
      <details className="text-[13px]">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
          Lihat sebagai tabel
        </summary>
        <table className="mt-2 w-full max-w-md">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th scope="col" className="py-1 font-medium">
                Semester
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                IPS
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                IPK
              </th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.label} className="border-t border-border">
                <td className="py-1">{p.name}</td>
                <td className="py-1 text-right tabular-nums">{formatGpa(p.ips)}</td>
                <td className="py-1 text-right tabular-nums">{formatGpa(p.ipk)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
