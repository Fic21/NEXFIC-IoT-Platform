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
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <p className="font-semibold text-slate-700">
          Belum ada parameter aktif
        </p>

        <p className="mt-1 text-sm text-slate-500">
          Tambahkan dan aktifkan parameter pada konfigurasi perangkat.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Desktop: seluruh parameter dalam satu baris */}
      <div
        className="hidden w-full gap-3 lg:grid"
        style={{
          gridTemplateColumns: `repeat(${parameters.length}, minmax(0, 1fr))`,
        }}
      >
        {parameters.map((parameter) => (
          <div key={parameter.id} className="min-w-0">
            <ParameterCard
              parameter={parameter}
              selected={selectedParameterId === parameter.id}
              onClick={() => onSelect(parameter.id)}
            />
          </div>
        ))}
      </div>

      {/* Mobile dan tablet */}
      <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:hidden">
        {parameters.map((parameter) => (
          <div key={parameter.id} className="min-w-0">
            <ParameterCard
              parameter={parameter}
              selected={selectedParameterId === parameter.id}
              onClick={() => onSelect(parameter.id)}
            />
          </div>
        ))}
      </div>
    </>
  );
}