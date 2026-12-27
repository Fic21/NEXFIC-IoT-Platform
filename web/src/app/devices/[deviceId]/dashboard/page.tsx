
"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  Activity,
  Cpu,
  RefreshCw,
  Wifi,
  GripVertical,
  Lock,
  Unlock,
} from "lucide-react";

import DashboardSidebar from "../../../dashboard-sidebar";

import MonitoringHeader from "@/components/devices/monitoring/MonitoringHeader";
import MonitoringStatus from "@/components/devices/monitoring/MonitoringStatus";
import ParameterGrid from "@/components/devices/monitoring/ParameterGrid";
import ParameterChart from "@/components/devices/monitoring/ParameterChart";
import HistoryFilter from "@/components/devices/monitoring/HistoryFilter";

import { useDeviceMonitoring } from "@/hooks/useDeviceMonitoring";
import RestPushApiKey from "@/components/devices/RestPushApiKey";


function JsonPayloadView({ value }: { value: unknown }) {
  if (value == null) return <span className="text-slate-400">—</span>;

  if (Array.isArray(value)) {
    if (!value.length) return <span className="text-slate-400">Array kosong</span>;
    const objects = value.every(v => v && typeof v === "object" && !Array.isArray(v));

    if (objects) {
      const rows = value as Record<string, unknown>[];
      const columns = [...new Set(rows.flatMap(row => Object.keys(row)))];
      return (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-max text-sm text-left">
            <thead className="bg-slate-50"><tr>
              {columns.map(k => <th key={k} className="px-4 py-3 text-xs font-bold text-slate-500">{k}</th>)}
            </tr></thead>
            <tbody>{rows.map((row, i) => (
              <tr key={i} className="border-t border-slate-100">
                {columns.map(k => <td key={k} className="px-4 py-3">
                  <JsonPayloadView value={row[k]} />
                </td>)}
              </tr>
            ))}</tbody>
          </table>
        </div>
      );
    }

    return <div className="space-y-2">{value.map((v, i) =>
      <div key={i} className="rounded-lg bg-slate-50 p-3"><JsonPayloadView value={v} /></div>
    )}</div>;
  }

  if (typeof value === "object") {
    return <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {Object.entries(value as Record<string, unknown>).map(([key, val]) => {
        const nested = val !== null && typeof val === "object";
        return <section key={key} className={`rounded-xl border border-slate-200 p-3 ${nested ? "md:col-span-2" : ""}`}>
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">{key}</p>
          <JsonPayloadView value={val} />
        </section>;
      })}
    </div>;
  }

  if (typeof value === "boolean") {
    return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${value ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{value ? "True" : "False"}</span>;
  }

  if (typeof value === "number") {
    return <span className="font-semibold tabular-nums">{value.toLocaleString()}</span>;
  }

  const text = String(value);
  const active = ["ON", "ACTIVE", "RUNNING", "TRUE"].includes(text.toUpperCase());
  const inactive = ["OFF", "STOPPED", "INACTIVE", "FALSE"].includes(text.toUpperCase());

  return active || inactive
    ? <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{text}</span>
    : <span className="break-all text-sm font-medium">{text}</span>;
}


function EndpointDisplayView({
  value,
  mode,
  size = "large",
}: {
  value: unknown;
  mode: string;
  size?: string;
}) {
  if (mode === "auto") return <JsonPayloadView value={value} />;

  const entries =
    value && typeof value === "object" && !Array.isArray(value)
      ? Object.entries(value as Record<string, unknown>)
      : Array.isArray(value)
        ? value.map((item, index) => [`Item ${index + 1}`, item] as [string, unknown])
        : [["Value", value] as [string, unknown]];

  if (!entries.length) {
    return <p className="text-sm text-slate-400">Tidak ada data.</p>;
  }

  if (mode === "table") {
    return (
      <div className="divide-y divide-slate-100">
        {entries.map(([key, item]) => (
          <div key={key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] items-center gap-4 py-3">
            <span className="min-w-0 break-words text-xs font-medium text-slate-500">{key}</span>
            <div className="min-w-0 break-words text-right text-sm font-semibold text-slate-800">
              <JsonPayloadView value={item} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const columns =
    size === "small" ? "grid-cols-1" :
    size === "medium" ? "grid-cols-1 sm:grid-cols-2" :
    "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

  return (
    <div className={`grid ${columns} gap-3`}>
      {entries.map(([key, item]) => (
        <div key={key} className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-3">
          <p className="mb-1 truncate text-xs font-medium text-slate-500">{key}</p>
          <div className="break-words text-sm font-semibold text-slate-800">
            <JsonPayloadView value={item} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function DeviceDashboardPage() {
  const params = useParams<{ deviceId: string }>();
  const deviceId = params.deviceId;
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

  const [connectionTestLoading, setConnectionTestLoading] = useState(false);
  const [connectionTestMessage, setConnectionTestMessage] = useState("");
  const [connectionTestError, setConnectionTestError] = useState(false);
  const [endpointOrder, setEndpointOrder] = useState<string[]>([]);
  const [draggedEndpointId, setDraggedEndpointId] = useState<string | null>(null);

  const [isEditMode, setIsEditMode] = useState(false);
  const [layoutLoaded, setLayoutLoaded] = useState(false);
  const [layoutSaveStatus, setLayoutSaveStatus] = useState("saved");
  const [endpointSizes, setEndpointSizes] = useState<Record<string, string>>({});
  const [endpointDisplayModes, setEndpointDisplayModes] = useState<Record<string, string>>({});
  const [categoryOrder, setCategoryOrder] = useState<string[]>(["telemetry", "device_info", "operational", "events"]);
  const [draggedCategoryKey, setDraggedCategoryKey] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLayoutLoaded(false);
    fetch(`/api/devices/${deviceId}/dashboard-layout`, { cache: "no-store" })
      .then(async (r) => {
        const result = await r.json();
        if (!r.ok) throw new Error(result.message || "Gagal memuat layout");
        if (active && Array.isArray(result.data?.layoutConfig?.endpointOrder)) {
          setEndpointOrder(result.data.layoutConfig.endpointOrder);
        }
        if (active) {
          setEndpointSizes(result.data?.layoutConfig?.endpointSizes ?? {});
          setEndpointDisplayModes(result.data?.layoutConfig?.endpointDisplayModes ?? {});
          setCategoryOrder(result.data?.layoutConfig?.categoryOrder ?? ["telemetry", "device_info", "operational", "events"]);
        }
      })
      .catch((e) => console.error("Load dashboard layout:", e))
      .finally(() => { if (active) setLayoutLoaded(true); });
    return () => { active = false; };
  }, [deviceId]);

  useEffect(() => {
    if (!layoutLoaded || !endpoints.length) return;
    setEndpointOrder((current) => {
      const ids = endpoints.map((item) => item.endpointId);
      return [...current.filter((id) => ids.includes(id)), ...ids.filter((id) => !current.includes(id))];
    });
  }, [endpoints, deviceId, layoutLoaded]);

  useEffect(() => {
    if (!layoutLoaded || !endpointOrder.length) return;
    const timer = window.setTimeout(async () => {
      setLayoutSaveStatus("saving");
      try {
        const response = await fetch(`/api/devices/${deviceId}/dashboard-layout`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "Default",
            layoutConfig: { endpointOrder, endpointSizes, endpointDisplayModes, categoryOrder },
          }),
        });
        if (!response.ok) throw new Error("Gagal menyimpan layout");
        setLayoutSaveStatus("saved");
      } catch (error) {
        console.error("Save dashboard layout:", error);
        setLayoutSaveStatus("error");
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [deviceId, endpointOrder, endpointSizes, endpointDisplayModes, categoryOrder, layoutLoaded]);

  const moveEndpoint = (targetId: string) => {
    if (!draggedEndpointId || draggedEndpointId === targetId) return;
    setEndpointOrder((current) => {
      const order = current.length ? [...current] : endpoints.map((item) => item.endpointId);
      const from = order.indexOf(draggedEndpointId);
      const to = order.indexOf(targetId);
      if (from < 0 || to < 0) return order;
      order.splice(from, 1);
      order.splice(to, 0, draggedEndpointId);
      return order;
    });
    setDraggedEndpointId(null);
  };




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
        isRestPush: false,
        parameters: endpointParameters,
      };
    });

    const unassigned = parameters.filter(
      (parameter) => !assignedIds.has(parameter.id),
    );

    const categories = [
      "telemetry",
      "device_info",
      "operational",
      "events",
    ] as const;

    for (const category of categories) {
      const categoryParameters = unassigned.filter(
        (parameter) => parameter.dataCategory === category,
      );

      if (categoryParameters.length === 0) continue;

      groups.push({
        connectionId: "rest-push",
        endpointId: `rest-push-${category}`,
        name: "REST Push Parameters",
        method: "PUSH",
        path: "Nilai parameter dari REST Push",
        pollingIntervalMs: 0,
        parameterIds: categoryParameters.map((parameter) => parameter.id),
        dataCategory: category,
        fieldMappings: [],
        payload: null,
        collectedAt: null,
        events: [],
        parameters: categoryParameters,
        isRestPush: true,
      });
    }

    return groups;
  }, [endpoints, parameters]);

  const readJsonPath = (payload: unknown, path: string): unknown => {
    if (!path) return undefined;
    const keys = path.replace(/^\$\.?/, "").replace(/\[(\d+)\]/g, ".$1").split(".");
    return keys.filter(Boolean).reduce<unknown>((value, key) => {
      if (value === null || typeof value !== "object") return undefined;
      return (value as Record<string, unknown>)[key];
    }, payload);
  };

  const displayValue = (value: unknown): string => {
    if (value === null || value === undefined) return "-";
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
  };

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
              actions={
                <>
                  <MonitoringStatus
                    status={connection?.status ?? device.status}
                    lastConnectedAt={connection?.lastConnectedAt}
                    lastAttemptAt={connection?.lastAttemptAt}
                    lastError={connection?.lastError}
                    lastRefresh={lastRefresh}
                  />
                  {connection?.protocol === "rest" && (
                    <button
                      type="button"
                      onClick={handleTestConnection}
                      disabled={connectionTestLoading}
                      title="Uji koneksi"
                      aria-label="Uji koneksi"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                    >
                      <RefreshCw size={15} className={connectionTestLoading ? "animate-spin" : ""} />
                    </button>
                  )}
                  {connection?.protocol === "http_push" && (
                    <RestPushApiKey deviceId={device.id} />
                  )}
                  <button
                    type="button"
                    onClick={() => { setIsEditMode((value) => !value); setDraggedEndpointId(null); }}
                    title={isEditMode ? "Kunci layout" : "Edit layout"}
                    aria-label={isEditMode ? "Kunci layout" : "Edit layout"}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition ${
                      isEditMode
                        ? "bg-blue-600 text-white hover:bg-blue-700"
                        : "text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                    }`}
                  >
                    {isEditMode ? <Unlock size={16} /> : <Lock size={16} />}
                  </button>
                </>
              }
            />
          </div>
        </div>

        {/* Dashboard Content */}
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-6 py-5 md:px-9 md:py-6 xl:px-12 2xl:px-14">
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

          {/* Dashboard Categories */}
          <section className="space-y-8">
            {([
              { key: "telemetry", title: "Telemetry", description: "Pengukuran dan parameter perangkat." },
              { key: "device_info", title: "Device Information", description: "Identitas dan informasi perangkat." },
              { key: "operational", title: "Operational", description: "Jam operasi dan kondisi operasional." },
              { key: "events", title: "Events", description: "Alarm, peringatan, dan riwayat kejadian." },
            ] as const).slice().sort((a, b) => {
              const ai = categoryOrder.indexOf(a.key);
              const bi = categoryOrder.indexOf(b.key);
              return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
            }).map((category) => {
              const categoryGroups = endpointGroups
                .filter((group) => group.dataCategory === category.key)
                .sort((a, b) => {
                  const ai = endpointOrder.indexOf(a.endpointId);
                  const bi = endpointOrder.indexOf(b.endpointId);
                  return ai < 0 || bi < 0 ? 0 : ai - bi;
                });

              return (
                <section
                  key={category.key}
                  className={`space-y-4 ${draggedCategoryKey === category.key ? "opacity-50" : ""}`}
                  onDragOver={(event) => {
                    if (draggedCategoryKey) event.preventDefault();
                  }}
                  onDrop={(event) => {
                    if (!draggedCategoryKey || draggedCategoryKey === category.key) return;
                    event.preventDefault();
                    setCategoryOrder(current => {
                      const order = [...current];
                      const from = order.indexOf(draggedCategoryKey);
                      const to = order.indexOf(category.key);
                      if (from < 0 || to < 0) return current;
                      order.splice(from, 1);
                      order.splice(to, 0, draggedCategoryKey);
                      return order;
                    });
                    setDraggedCategoryKey(null);
                  }}
                >
                  <div
                    draggable={isEditMode}
                    onDragStart={() => isEditMode && setDraggedCategoryKey(category.key)}
                    onDragEnd={() => setDraggedCategoryKey(null)}
                    className={`flex flex-wrap items-end justify-between gap-2 ${isEditMode ? "cursor-grab" : ""}`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        {isEditMode && <GripVertical size={16} className="text-blue-500" />}
                        <h3 className="text-lg font-bold text-slate-900">{category.title}</h3>
                      </div>
                      <p className="text-sm text-slate-500">{category.description}</p>
                    </div>
                    {category.key === "telemetry" && (
                      <span className="text-xs text-slate-500">
                        Auto refresh · {formatInterval(pollingIntervalMs)}
                      </span>
                    )}
                  </div>

                  {categoryGroups.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-400">
                      Belum ada endpoint kategori ini.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                      {categoryGroups.map((group) => (
                        <div
                          key={group.endpointId}
                          draggable={isEditMode}
                          onDragStart={() => isEditMode && setDraggedEndpointId(group.endpointId)}
                          onDragOver={(event) => {
                            event.preventDefault();
                            const edge = 100;
                            const y = event.clientY;
                            if (y < edge) window.scrollBy(0, -20);
                            else if (window.innerHeight - y < edge) window.scrollBy(0, 20);
                          }}
                          onDrop={() => moveEndpoint(group.endpointId)}
                          onDragEnd={() => setDraggedEndpointId(null)}
                          className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition-all ${
                            endpointSizes[group.endpointId] === "small" ? "lg:col-span-1" :
                            endpointSizes[group.endpointId] === "medium" ? "lg:col-span-2" : "lg:col-span-3"
                          } ${draggedEndpointId === group.endpointId ? "border-blue-400 opacity-50" : "border-slate-200 hover:border-blue-200 hover:shadow-md"}`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-4">
                            <div className="flex items-center gap-3">
                              {isEditMode && <GripVertical size={19} className="shrink-0 cursor-grab text-blue-500" />}
                              <div>
                              <h4 className="font-semibold text-slate-800">{group.name}</h4>
                              <p className="mt-1 break-all text-xs text-slate-500">
                                <span className="mr-2 font-bold">
                                  {group.isRestPush ? "REST Push" : group.method}
                                </span>
                                {group.isRestPush ? "Mapped parameter states" : group.path}
                              </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              {!group.isRestPush && (
                                <span className="text-xs text-slate-500">
                                  Polling: {formatInterval(group.pollingIntervalMs)}
                                </span>
                              )}
                              {isEditMode && category.key === "device_info" && (
                                <select
                                  value={endpointDisplayModes[group.endpointId] || "auto"}
                                  onChange={(e) => setEndpointDisplayModes(current => ({
                                    ...current,
                                    [group.endpointId]: e.target.value
                                  }))}
                                  className="rounded-lg border border-blue-200 bg-white px-2 py-1 text-xs font-medium text-blue-700"
                                  aria-label="Mode tampilan endpoint"
                                >
                                  <option value="auto">Adaptif</option>
                                  <option value="grid">Grid</option>
                                  <option value="table">Tabel</option>
                                </select>
                              )}
                              {isEditMode && (
                                <select
                                  value={endpointSizes[group.endpointId] || "large"}
                                  onChange={(e) => setEndpointSizes((current) => ({
                                    ...current, [group.endpointId]: e.target.value
                                  }))}
                                  className="rounded-lg border border-blue-200 bg-white px-2 py-1 text-xs text-blue-700"
                                  aria-label="Ukuran panel"
                                >
                                  <option value="small">Kecil</option>
                                  <option value="medium">Sedang</option>
                                  <option value="large">Lebar</option>
                                </select>
                              )}
                            </div>
                          </div>

                          <div className="p-4 md:p-5">
                            {category.key === "telemetry" ? (
                              <div className="space-y-6">
                                {group.parameters.length > 0 ? (
                                  <ParameterGrid
                                    parameters={group.parameters}
                                    selectedParameterId={selectedParameterId}
                                    onSelect={setSelectedParameterId}
                                  />
                                ) : (
                                  <p className="py-4 text-center text-sm text-slate-400">
                                    Belum ada parameter Telemetry.
                                  </p>
                                )}

                                {selectedParameter && group.parameters.some(
                                  (parameter) => parameter.id === selectedParameterId
                                ) && (
                                  <section className="space-y-5 rounded-xl border border-blue-100 bg-slate-50/70 p-4 md:p-5">
                                    <div>
                                      <h5 className="font-semibold text-slate-800">Parameter Analytics</h5>
                                      <p className="mt-1 text-xs text-slate-500">
                                        Histori {selectedParameter.name}
                                        {selectedParameter.unit ? ` (${selectedParameter.unit})` : ""}
                                      </p>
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
                                  </section>
                                )}
                              </div>
                            ) : category.key === "events" ? (
                              group.isRestPush ? (
                                <section>
                                  <h5 className="mb-3 text-sm font-bold text-slate-800">
                                    Current Status
                                  </h5>
                                  <ParameterGrid
                                    parameters={group.parameters}
                                    selectedParameterId={selectedParameterId}
                                    onSelect={setSelectedParameterId}
                                  />
                                  <p className="mt-3 text-xs text-slate-500">
                                    Menampilkan nilai status terkini dari parameter REST Push.
                                    Riwayat event tidak tersedia dari pemetaan parameter ini.
                                  </p>
                                </section>
                              ) : (
                              <div className="space-y-5">
                                <section>
                                  <h5 className="mb-3 text-sm font-bold text-slate-800">Alarm Status</h5>
                                  {group.payload !== null ? (
                                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                                      {group.fieldMappings.filter((field) => field.enabled)
                                        .sort((a, b) => a.priority - b.priority)
                                        .map((field) => {
                                          const value = displayValue(readJsonPath(group.payload, field.jsonPath));
                                          const active = ["ON", "ACTIVE", "TRUE", "1"].includes(value.toUpperCase());
                                          return (
                                            <div key={field.fieldKey} className="rounded-lg border border-slate-200 p-3">
                                              <p className="text-xs text-slate-500">{field.fieldName || field.fieldKey}</p>
                                              <span className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-bold ${active ? "bg-red-100 text-red-700" : value.toUpperCase() === "OFF" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-700"}`}>
                                                {value}
                                              </span>
                                            </div>
                                          );
                                        })}
                                    </div>
                                  ) : (
                                    <p className="text-sm text-slate-400">Belum ada status alarm.</p>
                                  )}
                                </section>

                                <section>
                                  <h5 className="mb-3 text-sm font-bold text-slate-800">Event History</h5>
                                  {group.events.length > 0 ? (
                                    <div className="space-y-3">
                                      {group.events.map((event) => (
                                        <div key={event.id} className="rounded-lg border border-slate-200 p-3">
                                          <div className="flex flex-wrap justify-between gap-2">
                                            <span className="font-semibold text-slate-800">{event.eventType || "Event"}</span>
                                            <span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">{event.severity || "Unknown"}</span>
                                          </div>
                                          <p className="mt-1 text-xs text-slate-500">
                                            {event.occurredAt ? new Date(event.occurredAt).toLocaleString() : new Date(event.receivedAt).toLocaleString()}
                                          </p>
                                          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-xs text-slate-600">{displayValue(event.payload)}</pre>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-sm text-slate-400">Belum ada riwayat perubahan alarm.</p>
                                  )}
                                </section>
                              </div>
                              )
                            ) : group.isRestPush ? (
                              <ParameterGrid
                                parameters={group.parameters}
                                selectedParameterId={selectedParameterId}
                                onSelect={setSelectedParameterId}
                              />
                            ) : group.payload !== null ? (
                              <EndpointDisplayView
                                value={group.payload}
                                mode={category.key === "device_info"
                                  ? endpointDisplayModes[group.endpointId] || "auto"
                                  : "auto"}
                                size={endpointSizes[group.endpointId] || "large"}
                              />
                            ) : (
                              <p className="py-4 text-center text-sm text-slate-400">
                                Belum ada data endpoint tersimpan.
                              </p>
                            )}
                            {group.collectedAt && (
                              <p className="mt-3 text-right text-xs text-slate-400">
                                Data diterima: {new Date(group.collectedAt).toLocaleString()}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </section>

          <footer className="border-t border-slate-200 py-5 text-xs text-slate-400">
            NEXFIC Monitoring · Device ID: {device.id}
          </footer>
        </div>
      </main>
    </div>
  );
}
