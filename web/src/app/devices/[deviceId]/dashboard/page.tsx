
"use client";

import { useParams } from "next/navigation";
import { AlertCircle, Cpu, RefreshCw } from "lucide-react";

import DashboardSidebar from "../../../dashboard-sidebar";

import MonitoringHeader from "@/components/devices/monitoring/MonitoringHeader";
import MonitoringStatus from "@/components/devices/monitoring/MonitoringStatus";
import ParameterGrid from "@/components/devices/monitoring/ParameterGrid";
import ParameterChart from "@/components/devices/monitoring/ParameterChart";
import HistoryFilter from "@/components/devices/monitoring/HistoryFilter";

import { useDeviceMonitoring } from "@/hooks/useDeviceMonitoring";

export default function DeviceDashboardPage() {
  const params = useParams<{ deviceId: string }>();
  const deviceId = params.deviceId;

  const {
    device,
    parameters,
    connection,
    selectedParameterId,
    setSelectedParameterId,
    history,
    loading,
    historyLoading,
    error,
    lastRefresh,
    refresh,
    loadHistory,
  } = useDeviceMonitoring(deviceId);

  const selectedParameter = parameters.find(
    (parameter) => parameter.id === selectedParameterId,
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <DashboardSidebar />

        <main className="flex min-h-screen items-center justify-center pl-[76px]">
          <div className="text-center">
            <RefreshCw
              size={26}
              className="mx-auto animate-spin text-indigo-600"
            />
            <p className="mt-3 text-sm text-slate-500">
              Loading device dashboard...
            </p>
          </div>
        </main>
      </div>
    );
  }

  if (!device) {
    return (
      <div className="min-h-screen bg-slate-50">
        <DashboardSidebar />

        <main className="flex min-h-screen items-center justify-center pl-[76px]">
          <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <Cpu size={32} className="mx-auto text-slate-300" />
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Device not found
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Perangkat tidak ditemukan atau Anda tidak memiliki akses.
            </p>
            {error && (
              <p className="mt-3 text-xs text-rose-600">{error}</p>
            )}
            <a
              href="/devices"
              className="mt-5 inline-flex rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Back to Devices
            </a>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardSidebar />

      <main className="min-h-screen space-y-7 pl-[76px]">
        <MonitoringHeader
          name={device.name}
          deviceKey={device.deviceKey}
          deviceType={device.deviceType}
          onRefresh={() => void refresh()}
        />

        <div className="mx-auto max-w-[1600px] space-y-7 p-5 md:p-8">
          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4">
              <AlertCircle
                size={18}
                className="mt-0.5 shrink-0 text-rose-600"
              />
              <div>
                <p className="text-sm font-semibold text-rose-800">
                  Monitoring notice
                </p>
                <p className="mt-1 text-sm text-rose-700">{error}</p>
              </div>
            </div>
          )}

          <MonitoringStatus
            status={connection?.status ?? device.status}
            lastConnectedAt={connection?.lastConnectedAt}
            lastAttemptAt={connection?.lastAttemptAt}
            lastError={connection?.lastError}
            lastRefresh={lastRefresh}
          />

          <section className="space-y-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Live Parameters
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Nilai parameter diperbarui otomatis setiap 2 detik.
                Pilih kartu untuk melihat histori parameter.
              </p>
            </div>

            <ParameterGrid
              parameters={parameters}
              selectedParameterId={selectedParameterId}
              onSelect={setSelectedParameterId}
            />
          </section>

          <section className="space-y-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Parameter History
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Grafik histori untuk parameter yang sedang dipilih.
              </p>
            </div>

            {selectedParameter ? (
              <>
                <HistoryFilter
                  loading={historyLoading}
                  onApply={(range) => void loadHistory(range)}
                />

                <ParameterChart
                  points={history}
                  loading={historyLoading}
                  parameterName={selectedParameter.name}
                  unit={selectedParameter.unit}
                />
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                Pilih parameter untuk menampilkan grafik histori.
              </div>
            )}
          </section>

          <footer className="border-t border-slate-200 py-4 text-xs text-slate-400">
            NEXFIC Monitoring · Device ID: {device.id}
          </footer>
        </div>
      </main>
    </div>
  );
}
