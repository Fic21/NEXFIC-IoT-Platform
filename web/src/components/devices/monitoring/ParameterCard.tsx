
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
      className={`min-w-0 rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
        selected
          ? "border-indigo-500 ring-2 ring-indigo-100"
          : "border-slate-200"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-700">
            {parameter.name}
          </p>
          <p className="mt-1 truncate font-mono text-[11px] text-slate-400">
            {parameter.code}
          </p>
        </div>

        <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
          <Activity size={17} />
        </div>
      </div>

      <div className="mt-6 flex items-end gap-2">
        <span className="truncate text-3xl font-bold tracking-tight text-slate-900">
          {formatParameterValue(value)}
        </span>
        {parameter.unit && (
          <span className="mb-1 text-sm text-slate-500">
            {parameter.unit}
          </span>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <span
          className={`inline-flex items-center gap-1.5 text-xs ${
            goodQuality ? "text-emerald-600" : "text-amber-600"
          }`}
        >
          {goodQuality ? (
            <CheckCircle2 size={13} />
          ) : (
            <CircleAlert size={13} />
          )}
          {quality}
        </span>

        <span className="text-right text-[11px] text-slate-400">
          {formatDateTime(parameter.state?.recordedAt)}
        </span>
      </div>
    </button>
  );
}
