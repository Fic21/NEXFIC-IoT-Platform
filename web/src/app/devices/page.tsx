"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Cpu,
  Plus,
  Search,
  SlidersHorizontal,
  Wifi,
  WifiOff,
  MoreHorizontal,
  Activity,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  CircleAlert,
  Loader2,
  Eye,
  Pencil,
  Trash2,
  X,
  Save,
  MapPin,
  Factory,
  Tag,
  CalendarDays,
  Network,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";
import DashboardSidebar from "../dashboard-sidebar";

type Device = {
  id: string;
  deviceKey: string;
  name: string;
  deviceType: string;
  manufacturer?: string | null;
  model?: string | null;
  location?: string | null;
  description?: string | null;
  status: string;
  protocol?: string | null;
  connectionStatus?: string | null;
  connectionId?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

type ConnectionTestResult = {
  success: boolean;
  message: string;
  status?: string;
  error?: string;
};

type EditForm = {
  name: string;
  deviceKey: string;
  deviceType: string;
  manufacturer: string;
  model: string;
  location: string;
  description: string;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseDevices(payload: unknown): Device[] {
  let rows: unknown;

  if (Array.isArray(payload)) {
    rows = payload;
  } else if (isObject(payload)) {
    const data = payload.data;

    if (Array.isArray(data)) {
      rows = data;
    } else if (Array.isArray(payload.devices)) {
      rows = payload.devices;
    } else if (isObject(data) && Array.isArray(data.devices)) {
      rows = data.devices;
    }
  }

  if (!Array.isArray(rows)) return [];

  return rows
    .filter(
      (item): item is Record<string, unknown> =>
        isObject(item) &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        typeof item.deviceKey === "string",
    )
    .map((item) => ({
      id: item.id as string,
      deviceKey: item.deviceKey as string,
      name: item.name as string,
      deviceType:
        typeof item.deviceType === "string" ? item.deviceType : "Unknown",
      manufacturer:
        typeof item.manufacturer === "string" ? item.manufacturer : null,
      model: typeof item.model === "string" ? item.model : null,
      location: typeof item.location === "string" ? item.location : null,
      description:
        typeof item.description === "string" ? item.description : null,
      status: typeof item.status === "string" ? item.status : "unknown",
      protocol:
        typeof item.protocol === "string" ? item.protocol : null,
      connectionStatus:
        typeof item.connectionStatus === "string"
          ? item.connectionStatus
          : null,
      connectionId:
        typeof item.connectionId === "string" ? item.connectionId : null,
      createdAt:
        typeof item.createdAt === "string" ? item.createdAt : undefined,
      updatedAt:
        typeof item.updatedAt === "string" ? item.updatedAt : undefined,
    }));
}

function isOnline(status: string) {
  return ["online", "connected"].includes(status.toLowerCase());
}

function formatProtocol(protocol?: string | null): string {
  if (!protocol) return "Belum dikonfigurasi";

  const normalized = protocol.toLowerCase().replace(/[\s-]/g, "_");

  const labels: Record<string, string> = {
    rest: "REST API",
    rest_api: "REST API",
    http: "HTTP",
    http_push: "HTTP Push",
    mqtt: "MQTT",
    modbus: "Modbus",
    modbus_tcp: "Modbus TCP",
    modbus_rtu: "Modbus RTU",
  };

  return labels[normalized] ?? protocol.toUpperCase();
}

function formatStatus(status?: string | null): string {
  if (!status) return "Unknown";

  const normalized = status.toLowerCase();

  if (normalized === "online" || normalized === "connected") {
    return "Online";
  }

  if (
    normalized === "offline" ||
    normalized === "disconnected" ||
    normalized === "error" ||
    normalized === "failed"
  ) {
    return "Offline";
  }

  return "Unknown";
}

function formatDate(value?: string) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function emptyEditForm(): EditForm {
  return {
    name: "",
    deviceKey: "",
    deviceType: "",
    manufacturer: "",
    model: "",
    location: "",
    description: "",
  };
}

export default function DevicesPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [testingDeviceId, setTestingDeviceId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<
    Record<string, ConnectionTestResult>
  >({});

  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [viewingDevice, setViewingDevice] = useState<Device | null>(null);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const [editForm, setEditForm] = useState<EditForm>(emptyEditForm());
  const [saving, setSaving] = useState(false);
  const [deletingDeviceId, setDeletingDeviceId] = useState<string | null>(null);

  async function loadDevices(showRefresh = false) {
    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await fetch("/api/admin/devices", {
        method: "GET",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });

      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          isObject(payload) && typeof payload.message === "string"
            ? payload.message
            : `Gagal mengambil data perangkat. HTTP ${response.status}`;

        throw new Error(message);
      }

      setDevices(parseDevices(payload));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengambil data perangkat.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  // Membaca status terkini dari database.
  // Tidak melakukan HTTP test ke perangkat dan tidak mengubah status worker.
  async function testConnection(device: Device) {
    if (testingDeviceId) return;

    setTestingDeviceId(device.id);

    setTestResults((current) => ({
      ...current,
      [device.id]: {
        success: false,
        message: "Sedang membaca status koneksi...",
        status: "checking",
      },
    }));

    try {
      const response = await fetch("/api/admin/devices", {
        method: "GET",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });

      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          isObject(payload) && typeof payload.message === "string"
            ? payload.message
            : `Gagal membaca status perangkat. HTTP ${response.status}`;

        throw new Error(message);
      }

      const updatedDevices = parseDevices(payload);

      setDevices(updatedDevices);

      const updatedDevice = updatedDevices.find(
        (item) => item.id === device.id,
      );

      if (!updatedDevice) {
        throw new Error("Perangkat tidak ditemukan dalam data terbaru.");
      }

      const currentStatus = formatStatus(updatedDevice.status);

      setTestResults((current) => ({
        ...current,
        [device.id]: {
          success: true,
          status: currentStatus.toLowerCase(),
          message: `Status koneksi saat ini: ${currentStatus}.`,
        },
      }));
    } catch (err) {
      setTestResults((current) => ({
        ...current,
        [device.id]: {
          success: false,
          status: "error",
          message:
            err instanceof Error
              ? err.message
              : "Tidak dapat membaca status koneksi.",
        },
      }));
    } finally {
      setTestingDeviceId(null);
    }
  }

  function openEdit(device: Device) {
    setActiveMenuId(null);
    setEditingDevice(device);
    setEditForm({
      name: device.name,
      deviceKey: device.deviceKey,
      deviceType: device.deviceType,
      manufacturer: device.manufacturer ?? "",
      model: device.model ?? "",
      location: device.location ?? "",
      description: device.description ?? "",
    });
  }

  async function saveDevice(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingDevice || saving) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/admin/devices/${encodeURIComponent(editingDevice.id)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(editForm),
        },
      );

      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          isObject(payload) && typeof payload.message === "string"
            ? payload.message
            : `Gagal memperbarui perangkat. HTTP ${response.status}`;

        throw new Error(message);
      }

      setEditingDevice(null);
      setNotice("Informasi perangkat berhasil diperbarui.");
      await loadDevices(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memperbarui perangkat.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteDevice(device: Device) {
    setActiveMenuId(null);

    const confirmed = window.confirm(
      `Hapus perangkat "${device.name}"?\n\nPenghapusan ini bersifat permanen. Data terkait yang memiliki aturan cascade di database juga dapat ikut terhapus.`,
    );

    if (!confirmed || deletingDeviceId) return;

    setDeletingDeviceId(device.id);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/admin/devices/${encodeURIComponent(device.id)}`,
        {
          method: "DELETE",
          headers: { Accept: "application/json" },
        },
      );

      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          isObject(payload) && typeof payload.message === "string"
            ? payload.message
            : `Gagal menghapus perangkat. HTTP ${response.status}`;

        throw new Error(message);
      }

      setNotice(`Perangkat "${device.name}" berhasil dihapus.`);

      setTestResults((current) => {
        const next = { ...current };
        delete next[device.id];
        return next;
      });

      await loadDevices(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menghapus perangkat.",
      );
    } finally {
      setDeletingDeviceId(null);
    }
  }

  useEffect(() => {
    void loadDevices();
  }, []);

  const onlineCount = devices.filter((device) =>
    isOnline(device.status),
  ).length;

  const offlineCount = devices.length - onlineCount;

  const filteredDevices = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return devices.filter((device) => {
      const searchableFields = [
        device.name,
        device.deviceKey,
        device.deviceType,
        device.manufacturer ?? "",
        device.model ?? "",
        device.location ?? "",
        device.description ?? "",
        formatProtocol(device.protocol),
      ];

      const matchesSearch =
        !keyword ||
        searchableFields.some((field) => field.toLowerCase().includes(keyword));

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "online" && isOnline(device.status)) ||
        (statusFilter === "offline" && !isOnline(device.status));

      return matchesSearch && matchesStatus;
    });
  }, [devices, search, statusFilter]);

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardSidebar />

      <main className="min-h-screen pl-[76px]">
        <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 md:px-8">
          <div>
            <p className="text-xs font-medium text-slate-400">
              NEXFIC / WORKSPACE
            </p>
            <h1 className="mt-1 text-lg font-bold text-slate-900">Devices</h1>
          </div>

          <Link
            href="/"
            className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft size={16} />
            Dashboard
          </Link>
        </header>

        <div className="mx-auto max-w-[1600px] space-y-7 p-5 md:p-8">
          <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-sm font-medium text-indigo-600">
                DEVICE MANAGEMENT
              </p>
              <h2 className="mt-2 text-2xl font-bold text-slate-900 md:text-3xl">
                Device Inventory
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Register, organize, and manage your IoT devices.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void loadDevices(true)}
                disabled={refreshing || loading}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={17}
                  className={refreshing ? "animate-spin" : ""}
                />
                Refresh
              </button>

              <Link
                href="/devices/new"
                className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                <Plus size={18} />
                Add Device
              </Link>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-3">
            <StatCard
              title="Total Devices"
              value={loading ? "—" : devices.length.toString()}
              description="Registered devices"
              icon={Cpu}
            />
            <StatCard
              title="Online"
              value={loading ? "—" : onlineCount.toString()}
              description="Connected devices"
              icon={Wifi}
            />
            <StatCard
              title="Offline"
              value={loading ? "—" : offlineCount.toString()}
              description="Disconnected or unknown"
              icon={WifiOff}
            />
          </section>

          {(error || notice) && (
            <div
              className={`flex items-start gap-3 rounded-xl border p-4 ${
                error
                  ? "border-rose-200 bg-rose-50"
                  : "border-emerald-200 bg-emerald-50"
              }`}
            >
              {error ? (
                <AlertCircle className="mt-0.5 text-rose-600" size={19} />
              ) : (
                <CheckCircle2
                  className="mt-0.5 text-emerald-600"
                  size={19}
                />
              )}

              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-semibold ${
                    error ? "text-rose-800" : "text-emerald-800"
                  }`}
                >
                  {error ? "Terjadi kesalahan" : "Berhasil"}
                </p>
                <p
                  className={`mt-1 break-words text-sm ${
                    error ? "text-rose-700" : "text-emerald-700"
                  }`}
                >
                  {error || notice}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setError("");
                  setNotice("");
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/70"
                aria-label="Tutup notifikasi"
              >
                <X size={16} />
              </button>
            </div>
          )}

          <section className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-4 rounded-t-2xl border-b border-slate-100 p-5 md:flex-row md:items-center">
              <div>
                <h3 className="font-bold text-slate-900">
                  Registered Devices
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Device inventory retrieved from the database.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2">
                  <Search size={16} className="text-slate-400" />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search devices..."
                    className="w-full text-sm outline-none sm:w-56"
                  />
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2">
                  <SlidersHorizontal size={16} className="text-slate-400" />
                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className="bg-transparent text-sm text-slate-600 outline-none"
                  >
                    <option value="all">All Status</option>
                    <option value="online">Online</option>
                    <option value="offline">Offline</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1300px] text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-4">Device</th>
                    <th className="px-5 py-4">Device ID</th>
                    <th className="px-5 py-4">Manufacturer / Model</th>
                    <th className="px-5 py-4">Connection Model</th>
                    <th className="px-5 py-4">Location</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Connection Status</th>
                    <th className="px-5 py-4 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-5 py-14 text-center text-sm text-slate-400"
                      >
                        <RefreshCw
                          size={20}
                          className="mx-auto mb-3 animate-spin"
                        />
                        Loading devices...
                      </td>
                    </tr>
                  ) : filteredDevices.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-14 text-center">
                        <Cpu
                          size={28}
                          className="mx-auto mb-3 text-slate-300"
                        />
                        <p className="text-sm font-semibold text-slate-600">
                          {devices.length === 0
                            ? "No devices registered"
                            : "No matching devices"}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {devices.length === 0
                            ? "Add your first IoT device to get started."
                            : "Try changing your search or filter."}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredDevices.map((device) => {
                      const result = testResults[device.id];
                      const isTesting = testingDeviceId === device.id;

                      return (
                        <tr
                          key={device.id}
                          className="transition hover:bg-slate-50/70"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
                                <Cpu size={19} />
                              </div>

                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-800">
                                  {device.name}
                                </p>

                                <p className="mt-1 text-xs text-slate-400">
                                  {device.deviceType}
                                </p>

                                <Link
                                  href={`/devices/${encodeURIComponent(device.id)}/dashboard`}
                                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                                >
                                  <Activity size={13} />
                                  Open Dashboard
                                </Link>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4 font-mono text-xs text-slate-500">
                            {device.deviceKey}
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-600">
                            <p className="font-medium">
                              {device.manufacturer || "—"}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {device.model || "Model tidak diisi"}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <div className="inline-flex items-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700">
                              <Network size={14} />
                              {formatProtocol(device.protocol)}
                            </div>
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-600">
                            <div className="flex items-center gap-2">
                              <MapPin
                                size={14}
                                className="shrink-0 text-slate-400"
                              />
                              <span>{device.location || "—"}</span>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <StatusBadge status={device.status} />
                          </td>

                          <td className="px-5 py-4">
                            <div className="space-y-2">
                              <button
                                type="button"
                                onClick={() => void testConnection(device)}
                                disabled={Boolean(testingDeviceId)}
                                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {isTesting ? (
                                  <Loader2
                                    size={14}
                                    className="animate-spin"
                                  />
                                ) : (
                                  <RefreshCw size={14} />
                                )}

                                {isTesting
                                  ? "Checking..."
                                  : result
                                    ? "Refresh Status"
                                    : "Check Status"}
                              </button>

                              {result && (
                                <div className="max-w-[250px]">
                                  <div
                                    className={`flex items-center gap-1.5 text-xs font-semibold ${
                                      isTesting
                                        ? "text-blue-700"
                                        : result.success &&
                                            result.status === "online"
                                          ? "text-emerald-700"
                                          : result.success
                                            ? "text-amber-700"
                                            : "text-rose-700"
                                    }`}
                                  >
                                    {isTesting ? (
                                      <Loader2
                                        size={13}
                                        className="animate-spin"
                                      />
                                    ) : result.success &&
                                      result.status === "online" ? (
                                      <CheckCircle2 size={13} />
                                    ) : result.success ? (
                                      <CircleAlert size={13} />
                                    ) : (
                                      <CircleAlert size={13} />
                                    )}

                                    {isTesting
                                      ? "Reading connection status"
                                      : result.success
                                        ? `Device ${result.status === "online" ? "connected" : result.status === "offline" ? "disconnected" : "status unknown"}`
                                        : "Status unavailable"}
                                  </div>

                                  {!isTesting && (
                                    <p className="mt-1 break-words text-xs text-slate-500">
                                      {result.message}
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                          </td>

                          <td className="px-5 py-4 text-right">
                            <div className="relative inline-block text-left">
                              <button
                                type="button"
                                aria-label={`More actions for ${device.name}`}
                                aria-expanded={activeMenuId === device.id}
                                onClick={() =>
                                  setActiveMenuId((current) =>
                                    current === device.id ? null : device.id,
                                  )
                                }
                                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                              >
                                <MoreHorizontal size={19} />
                              </button>

                              {activeMenuId === device.id && (
                                <div className="absolute right-0 z-30 mt-2 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-left shadow-xl">
                                  <Link
                                    href={`/devices/${encodeURIComponent(device.id)}/dashboard`}
                                    onClick={() => setActiveMenuId(null)}
                                    className="flex w-full items-center gap-3 px-4 py-2.5 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
                                  >
                                    <Activity size={16} />
                                    Device Dashboard
                                  </Link>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveMenuId(null);
                                      setViewingDevice(device);
                                    }}
                                    className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                                  >
                                    <Eye size={16} />
                                    View details
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => openEdit(device)}
                                    className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                                  >
                                    <Pencil size={16} />
                                    Edit device
                                  </button>

                                  <div className="my-1 border-t border-slate-100" />

                                  <button
                                    type="button"
                                    disabled={deletingDeviceId === device.id}
                                    onClick={() => void deleteDevice(device)}
                                    className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                                  >
                                    {deletingDeviceId === device.id ? (
                                      <Loader2
                                        size={16}
                                        className="animate-spin"
                                      />
                                    ) : (
                                      <Trash2 size={16} />
                                    )}
                                    Delete device
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
              <p className="text-xs text-slate-400">
                {loading
                  ? "Loading inventory..."
                  : `Showing ${filteredDevices.length} of ${devices.length} devices`}
              </p>

              <span className="flex items-center gap-1.5 text-xs text-emerald-600">
                <Activity size={14} />
                Database
              </span>
            </div>
          </section>
        </div>
      </main>

      {viewingDevice && (
        <Modal
          title="Device details"
          subtitle="Informasi perangkat yang tersimpan di database."
          onClose={() => setViewingDevice(null)}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <DetailItem
              label="Device Name"
              value={viewingDevice.name}
              icon={Cpu}
            />

            <DetailItem
              label="Device ID"
              value={viewingDevice.deviceKey}
              icon={Tag}
            />

            <DetailItem
              label="Device Type"
              value={viewingDevice.deviceType}
              icon={Cpu}
            />

            <DetailItem
              label="Connection Model"
              value={formatProtocol(viewingDevice.protocol)}
              icon={Network}
            />

            <DetailItem
              label="Status"
              value={formatStatus(viewingDevice.status)}
              icon={Activity}
            />

            <DetailItem
              label="Connection Status"
              value={viewingDevice.connectionStatus}
              icon={Wifi}
            />

            <DetailItem
              label="Manufacturer"
              value={viewingDevice.manufacturer}
              icon={Factory}
            />

            <DetailItem
              label="Model"
              value={viewingDevice.model}
              icon={Tag}
            />

            <DetailItem
              label="Location"
              value={viewingDevice.location}
              icon={MapPin}
            />

            <DetailItem
              label="Created At"
              value={formatDate(viewingDevice.createdAt)}
              icon={CalendarDays}
            />

            <div className="sm:col-span-2">
              <DetailItem
                label="Description"
                value={viewingDevice.description}
                icon={Activity}
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Link
              href={`/devices/${encodeURIComponent(viewingDevice.id)}/dashboard`}
              onClick={() => setViewingDevice(null)}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 px-4 py-2.5 text-sm font-semibold text-indigo-600 hover:bg-indigo-50"
            >
              <Activity size={15} />
              Open Dashboard
            </Link>

            <button
              type="button"
              onClick={() => {
                const device = viewingDevice;
                setViewingDevice(null);
                openEdit(device);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Pencil size={15} />
              Edit device
            </button>
          </div>
        </Modal>
      )}

      {editingDevice && (
        <Modal
          title="Edit device"
          subtitle={`Perbarui informasi ${editingDevice.name}.`}
          onClose={() => {
            if (!saving) setEditingDevice(null);
          }}
          wide
        >
          <form onSubmit={saveDevice} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Device Name" required>
                <input
                  required
                  maxLength={120}
                  value={editForm.name}
                  onChange={(event) =>
                    setEditForm((form) => ({
                      ...form,
                      name: event.target.value,
                    }))
                  }
                  className={inputClass}
                  placeholder="Contoh: CIRCUTOR C6"
                />
              </FormField>

              <FormField label="Device ID" required>
                <input
                  required
                  maxLength={100}
                  value={editForm.deviceKey}
                  onChange={(event) =>
                    setEditForm((form) => ({
                      ...form,
                      deviceKey: event.target.value,
                    }))
                  }
                  className={inputClass}
                  placeholder="Contoh: CIRCUTOR-001"
                />
              </FormField>

              <FormField label="Device Type" required>
                <input
                  required
                  maxLength={80}
                  value={editForm.deviceType}
                  onChange={(event) =>
                    setEditForm((form) => ({
                      ...form,
                      deviceType: event.target.value,
                    }))
                  }
                  className={inputClass}
                  placeholder="Contoh: Power Meter"
                />
              </FormField>

              <FormField label="Manufacturer">
                <input
                  maxLength={120}
                  value={editForm.manufacturer}
                  onChange={(event) =>
                    setEditForm((form) => ({
                      ...form,
                      manufacturer: event.target.value,
                    }))
                  }
                  className={inputClass}
                  placeholder="Contoh: CIRCUTOR"
                />
              </FormField>

              <FormField label="Model">
                <input
                  maxLength={120}
                  value={editForm.model}
                  onChange={(event) =>
                    setEditForm((form) => ({
                      ...form,
                      model: event.target.value,
                    }))
                  }
                  className={inputClass}
                  placeholder="Contoh: C6"
                />
              </FormField>

              <FormField label="Location">
                <input
                  maxLength={255}
                  value={editForm.location}
                  onChange={(event) =>
                    setEditForm((form) => ({
                      ...form,
                      location: event.target.value,
                    }))
                  }
                  className={inputClass}
                  placeholder="Contoh: Electrical Room"
                />
              </FormField>

              <div className="sm:col-span-2">
                <FormField label="Description">
                  <textarea
                    rows={3}
                    value={editForm.description}
                    onChange={(event) =>
                      setEditForm((form) => ({
                        ...form,
                        description: event.target.value,
                      }))
                    }
                    className={inputClass}
                    placeholder="Keterangan perangkat..."
                  />
                </FormField>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditingDevice(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";

function FormField({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-slate-600">
        {label}
        {required && <span className="ml-1 text-rose-500">*</span>}
      </span>
      {children}
    </label>
  );
}

function Modal({
  title,
  subtitle,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={`my-auto w-full ${
          wide ? "max-w-2xl" : "max-w-xl"
        } rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6`}
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">{title}</h3>
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {children}
      </section>
    </div>
  );
}

function DetailItem({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value?: string | null;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
        <Icon size={14} />
        {label}
      </div>

      <p className="mt-2 break-words text-sm font-semibold text-slate-800">
        {value || "—"}
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const online = isOnline(status);

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
        online
          ? "bg-emerald-50 text-emerald-700"
          : "bg-rose-50 text-rose-700"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          online ? "bg-emerald-500" : "bg-rose-500"
        }`}
      />
      {status}
    </span>
  );
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-3xl font-bold text-slate-900">{value}</p>
          <p className="mt-2 text-xs text-slate-400">{description}</p>
        </div>

        <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}