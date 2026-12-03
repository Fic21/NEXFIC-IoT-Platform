"use client";

import { Activity, CheckCircle2, CircleAlert } from "lucide-react";
import type { MonitoringParameter } from "@/lib/monitoring/types";
import {
  formatDateTime,
  formatParameterValue,
  getParameterValue,
} from "@/lib/monitoring/formatters";

type Props = {
  parameter: MonitoringParameter;
  selected: boolean;
  onClick: () => void;
};

export default function ParameterCard({
  parameter,
  selected,
  onClick,
}: Props) {
  const value = getParameterValue(parameter.state);
  const quality = parameter.state?.quality ?? "unknown";

  const goodQuality = ["good", "valid", "ok"].includes(
    quality.toLowerCase(),
  );

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-full min-h-[142px] w-full min-w-0 flex-col overflow-hidden rounded-xl border bg-white p-3 text-left shadow-sm transition hover:shadow-md sm:p-3.5 ${
        selected
          ? "border-indigo-500 ring-2 ring-indigo-100"
          : "border-slate-200 hover:border-indigo-200"
      }`}
    >
      {/* Header */}
      <div className="flex min-w-0 items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-slate-700">
            {parameter.name}
          </p>

          <p className="mt-1 truncate font-mono text-[10px] text-slate-400">
            {parameter.code}
          </p>
        </div>

        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <Activity size={15} />
        </div>
      </div>

      {/* Value */}
      <div className="mt-4 flex min-w-0 flex-1 items-baseline gap-1.5">
        <span className="min-w-0 truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          {formatParameterValue(value)}
        </span>

        {parameter.unit && (
          <span className="shrink-0 truncate text-xs text-slate-500">
            {parameter.unit}
          </span>
        )}
      </div>

      {/* Footer */}
      <div className="mt-3 flex min-w-0 items-center justify-between gap-1.5 border-t border-slate-100 pt-2">
        <span
          className={`flex min-w-0 shrink-0 items-center gap-1 text-[10px] ${
            goodQuality ? "text-emerald-600" : "text-amber-600"
          }`}
        >
          {goodQuality ? (
            <CheckCircle2 size={12} className="shrink-0" />
          ) : (
            <CircleAlert size={12} className="shrink-0" />
          )}

          <span className="truncate">{quality}</span>
        </span>

        <span className="min-w-0 truncate text-right text-[9px] text-slate-400">
          {formatDateTime(parameter.state?.recordedAt)}
        </span>
      </div>
    </button>
  );
}