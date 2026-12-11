
"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  Activity,
  Cpu,
  RefreshCw,
  Wifi,
} from "lucide-react";

import DashboardSidebar from "../../../dashboard-sidebar";

import MonitoringHeader from "@/components/devices/monitoring/MonitoringHeader";
import MonitoringStatus from "@/components/devices/monitoring/MonitoringStatus";
import ParameterGrid from "@/components/devices/monitoring/ParameterGrid";
import ParameterChart from "@/components/devices/monitoring/ParameterChart";
import HistoryFilter from "@/components/devices/monitoring/HistoryFilter";

import { useDeviceMonitoring } from "@/hooks/useDeviceMonitoring";
import RestPushApiKey from "@/components/devices/RestPushApiKey";

export default function DeviceDashboardPage() {
  const params = useParams<{ deviceId: string }>();
  const deviceId = params.deviceId;
  const [connectionTestLoading, setConnectionTestLoading] = useState(false);
  const [connectionTestMessage, setConnectionTestMessage] = useState("");
  const [connectionTestError, setConnectionTestError] = useState(false);

  const {
    device,
    parameters,
    endpoints,
    connection,
    selectedParameterId,
    setSelectedParameterId,
    history,
    loading,
    historyLoading,
    error,
    lastRefresh,
    pollingIntervalMs,
    refresh,
    loadHistory,
  } = useDeviceMonitoring(deviceId);

  async function handleTestConnection() {
    setConnectionTestLoading(true);
    setConnectionTestMessage("");
    setConnectionTestError(false);

    try {
      const response = await fetch(
        `/api/rest-pull/devices/${encodeURIComponent(deviceId)}/test-connection`,
        { method: "POST", headers: { "Content-Type": "application/json" } },
      );

      const result = await response.json();

      if (!response.ok || result.success !== true) {
        throw new Error(result.message || `Pengujian gagal (HTTP ${response.status}).`);
      }

      setConnectionTestMessage(result.message || "Koneksi perangkat berhasil.");
      await refresh();
    } catch (error) {
      setConnectionTestError(true);
      setConnectionTestMessage(
        error instanceof Error ? error.message : "Pengujian koneksi gagal.",
      );
      await refresh();
    } finally {
      setConnectionTestLoading(false);
    }
  }

  const selectedParameter = parameters.find(
    (parameter) => parameter.id === selectedParameterId,
  );

  const endpointGroups = useMemo(() => {
    const assignedIds = new Set<string>();

    const groups = endpoints.map((endpoint) => {
      const endpointParameters = parameters.filter((parameter) =>
        endpoint.parameterIds.includes(parameter.id),
      );

      endpointParameters.forEach((parameter) =>
        assignedIds.add(parameter.id),
      );

      return {
        ...endpoint,
        parameters: endpointParameters,
      };
    });

    const unassigned = parameters.filter(
      (parameter) => !assignedIds.has(parameter.id),
    );

    if (unassigned.length > 0) {
      groups.push({
        connectionId: "unassigned",
        endpointId: "unassigned",
        name: "Other Parameters",
        method: "-",
        path: "Belum terhubung ke endpoint",
        pollingIntervalMs: 0,
        parameterIds: unassigned.map((parameter) => parameter.id),
        parameters: unassigned,
      });
    }

    return groups;
  }, [endpoints, parameters]);

  const formatInterval = (interval: number) => {
    if (!interval || interval <= 0) return "-";

    if (interval >= 1000) {
      const seconds = interval / 1000;
      return `${seconds % 1 === 0 ? seconds : seconds.toFixed(1)} detik`;
    }

    return `${interval} ms`;
  };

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
              className="mt-5 inline-flex rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Back to Devices
            </a>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f7fa] text-slate-800">
      <DashboardSidebar />

      <main className="min-h-screen pl-[76px]">
        {/* Monitoring Header */}
        <div className="w-full px-6 pt-7 md:px-9 md:pt-9 xl:px-12 2xl:px-14">
          <div className="mx-auto w-full max-w-[1800px]">
            <MonitoringHeader
              name={device.name}
              deviceKey={device.deviceKey}
              deviceType={device.deviceType}
              onRefresh={() => void refresh()}
            />
          </div>
        </div>

        {/* Dashboard Content */}
        <div className="mx-auto w-full max-w-[1800px] space-y-8 px-6 py-7 md:px-9 md:py-9 xl:px-12 2xl:px-14">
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

          {/* Connection Status */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
            <MonitoringStatus
              status={connection?.status ?? device.status}
              lastConnectedAt={connection?.lastConnectedAt}
              lastAttemptAt={connection?.lastAttemptAt}
              lastError={connection?.lastError}
              lastRefresh={lastRefresh}
            />

            {connection?.protocol === "rest" && (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={connectionTestLoading}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw
                    size={15}
                    className={connectionTestLoading ? "animate-spin" : ""}
                  />
                  {connectionTestLoading ? "Menguji koneksi..." : "Uji Koneksi"}
                </button>

                {connectionTestMessage && (
                  <p className={`text-sm ${connectionTestError ? "text-red-600" : "text-emerald-600"}`}>
                    {connectionTestMessage}
                  </p>
                )}
              </div>
            )}

            {connection?.protocol === "http_push" && (
  <RestPushApiKey deviceId={device.id} />
)}
          </section>

          {/* Live Parameters */}
          <section className="space-y-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <div className="flex items-center gap-2">
                  <Activity size={19} className="text-indigo-600" />

                  <h3 className="text-lg font-bold text-slate-900">
                    Live Parameters
                  </h3>
                </div>

                <p className="mt-1 text-sm text-slate-500">
                  Monitoring data dikelompokkan berdasarkan endpoint sumber.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Auto refresh
                </span>

                <span className="flex items-center gap-1.5">
                  <RefreshCw size={13} />
                  {formatInterval(pollingIntervalMs)}
                </span>
              </div>
            </div>

            {parameters.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <Activity size={30} className="mx-auto text-slate-300" />

                <p className="mt-3 font-semibold text-slate-700">
                  Belum ada parameter aktif
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  Tambahkan dan aktifkan parameter pada konfigurasi perangkat.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {endpointGroups.map((group) => (
                  <section
                    key={group.endpointId}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                  >
                    <div className="flex flex-col justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-4 md:flex-row md:items-center md:px-6">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-600">
                          <Wifi size={19} />
                        </div>

                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-800">
                            {group.name}
                          </h4>

                          <p className="mt-1 break-all text-xs text-slate-500">
                            {group.method !== "-" && (
                              <span className="mr-2 rounded bg-indigo-50 px-1.5 py-0.5 font-bold text-indigo-700">
                                {group.method}
                              </span>
                            )}

                            {group.path}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pl-[52px] md:pl-0">
                        <span className="text-xs text-slate-500">
                          Polling:{" "}
                          <strong className="text-slate-700">
                            {formatInterval(group.pollingIntervalMs)}
                          </strong>
                        </span>

                        <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">
                          {group.parameters.length} parameter
                        </span>
                      </div>
                    </div>

                    <div className="p-4 md:p-6">
                      {group.parameters.length > 0 ? (
                        <ParameterGrid
                          parameters={group.parameters}
                          selectedParameterId={selectedParameterId}
                          onSelect={setSelectedParameterId}
                        />
                      ) : (
                        <p className="py-5 text-center text-sm text-slate-400">
                          Belum ada parameter yang dipetakan ke endpoint ini.
                        </p>
                      )}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </section>

          {/* Parameter History */}
          <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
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
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50/70 px-4 py-3">
                  <Activity size={16} className="text-indigo-600" />

                  <span className="text-sm text-slate-600">
                    Menampilkan histori:
                  </span>

                  <span className="text-sm font-semibold text-indigo-700">
                    {selectedParameter.name}
                  </span>

                  {selectedParameter.unit && (
                    <span className="text-xs text-slate-500">
                      ({selectedParameter.unit})
                    </span>
                  )}
                </div>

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
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">
                Pilih parameter untuk menampilkan grafik histori.
              </div>
            )}
          </section>

          <footer className="border-t border-slate-200 py-5 text-xs text-slate-400">
            NEXFIC Monitoring · Device ID: {device.id}
          </footer>
        </div>
      </main>
    </div>
  );
}
