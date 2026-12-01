
"use client";

import type { MonitoringParameter } from "@/lib/monitoring/types";
import ParameterCard from "./ParameterCard";

type Props = {
  parameters: MonitoringParameter[];
  selectedParameterId: string;
  onSelect: (parameterId: string) => void;
};

export default function ParameterGrid({
  parameters,
  selectedParameterId,
  onSelect,
}: Props) {
  if (parameters.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="font-semibold text-slate-700">
          Belum ada parameter aktif
        </p>
        <p className="mt-2 text-sm text-slate-500">
          Tambahkan dan aktifkan parameter pada konfigurasi perangkat.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {parameters.map((parameter) => (
        <ParameterCard
          key={parameter.id}
          parameter={parameter}
          selected={selectedParameterId === parameter.id}
          onClick={() => onSelect(parameter.id)}
        />
      ))}
    </div>
  );
}
