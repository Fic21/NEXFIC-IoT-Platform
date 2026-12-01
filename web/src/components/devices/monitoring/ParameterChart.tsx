
"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { HistoryPoint } from "@/lib/monitoring/types";
import { formatChartTime } from "@/lib/monitoring/formatters";

type Props = {
  points: HistoryPoint[];
  loading: boolean;
  parameterName: string;
  unit: string | null;
};

export default function ParameterChart({
  points,
  loading,
  parameterName,
  unit,
}: Props) {
  const chartData = points.map((point) => ({
    ...point,
    timestamp: new Date(point.recordedAt).getTime(),
    timeLabel: formatChartTime(point.recordedAt),
  }));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-slate-900">
            {parameterName || "Parameter History"}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Historical telemetry
            {unit ? ` · ${unit}` : ""}
          </p>
        </div>

        <span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600">
          {points.length} data points
        </span>
      </div>

      <div className="h-[320px] w-full">
        {loading ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            Loading history...
          </div>
        ) : points.length === 0 ? (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-400">
            Belum ada data histori untuk parameter ini.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 10, right: 15, left: 0, bottom: 5 }}
            >
              <CartesianGrid
                stroke="#e2e8f0"
                strokeDasharray="4 4"
                vertical={false}
              />

              <XAxis
                dataKey="timestamp"
                type="number"
                scale="time"
                domain={["dataMin", "dataMax"]}
                tickFormatter={(value) =>
                  formatChartTime(new Date(value).toISOString())
                }
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
                minTickGap={35}
              />

              <YAxis
                width={65}
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
                domain={["auto", "auto"]}
              />

              <Tooltip
                labelFormatter={(value) =>
                  formatChartTime(new Date(Number(value)).toISOString())
                }
                formatter={(value) => [
                  `${Number(value).toLocaleString("id-ID")}${unit ? ` ${unit}` : ""}`,
                  parameterName,
                ]}
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  fontSize: 12,
                }}
              />

              <Line
                type="monotone"
                dataKey="value"
                name={parameterName}
                stroke="#4f46e5"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 5 }}
                connectNulls={false}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
