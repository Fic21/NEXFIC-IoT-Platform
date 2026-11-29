
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Cpu,
  RefreshCw,
  Search,
  Wifi,
  WifiOff,
  ArrowLeft,
  HardDrive,
} from "lucide-react";
import DashboardSidebar from "../../dashboard-sidebar";

type Device = {
  id: string;
  name: string;
  deviceKey: string;
  deviceType: string;
  description: string | null;
  status: string;
  ownerUserId: string | null;
  createdAt: string;
  updatedAt: string;
};

export default function AdminDevicesPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDevices = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/devices", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengambil data perangkat.");
      }

      setDevices(result.data || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan server."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDevices();
  }, [fetchDevices]);

  const filteredDevices = devices.filter((device) => {
    const keyword = search.toLowerCase();

    const matchesSearch =
      device.name.toLowerCase().includes(keyword) ||
      device.deviceKey.toLowerCase().includes(keyword) ||
      device.deviceType.toLowerCase().includes(keyword);

    const matchesStatus =
      statusFilter === "all" ||
      device.status.toLowerCase() === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const onlineCount = devices.filter(
    (device) => device.status.toLowerCase() === "online"
  ).length;

  const offlineCount = devices.filter(
    (device) => device.status.toLowerCase() === "offline"
  ).length;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <DashboardSidebar />

      <main className="min-h-screen pl-[76px]">
        <div className="mx-auto max-w-7xl p-6 lg:p-10">

          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="mb-3 flex items-center gap-2 text-sm text-slate-500">
                <Link href="/admin" className="hover:text-indigo-400">
                  Admin
                </Link>
                <span>/</span>
                <span className="text-indigo-400">Device Management</span>
              </div>

              <h1 className="flex items-center gap-3 text-2xl font-bold">
                <Cpu size={28} className="text-indigo-400" />
                Device Management
              </h1>

              <p className="mt-2 text-sm text-slate-400">
                Monitoring dan pengelolaan seluruh perangkat IoT.
              </p>
            </div>

            <button
              onClick={fetchDevices}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>

          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">Total Devices</p>
                <HardDrive className="text-indigo-400" size={20} />
              </div>
              <p className="mt-3 text-3xl font-bold">{devices.length}</p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">Online</p>
                <Wifi className="text-emerald-400" size={20} />
              </div>
              <p className="mt-3 text-3xl font-bold text-emerald-400">
                {onlineCount}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">Offline</p>
                <WifiOff className="text-red-400" size={20} />
              </div>
              <p className="mt-3 text-3xl font-bold text-red-400">
                {offlineCount}
              </p>
            </div>
          </div>

          <div className="mb-5 flex flex-wrap gap-3">
            <div className="flex min-w-[220px] flex-1 items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 px-4">
              <Search size={18} className="text-slate-500" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nama, device key, atau tipe..."
                className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-slate-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-900 px-4 text-sm text-slate-300 outline-none"
            >
              <option value="all">Semua Status</option>
              <option value="online">Online</option>
              <option value="offline">Offline</option>
            </select>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
              {error}
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
            <div className="border-b border-slate-800 px-5 py-4">
              <h2 className="font-semibold">Registered Devices</h2>
              <p className="mt-1 text-xs text-slate-500">
                {filteredDevices.length} perangkat ditemukan
              </p>
            </div>

            {loading ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Memuat data perangkat...
              </div>
            ) : filteredDevices.length === 0 ? (
              <div className="p-12 text-center">
                <Cpu className="mx-auto mb-3 text-slate-600" size={34} />
                <p className="text-sm text-slate-400">
                  Belum ada perangkat ditemukan.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-950/70 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Device</th>
                      <th className="px-5 py-4">Device Key</th>
                      <th className="px-5 py-4">Type</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Last Updated</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-800">
                    {filteredDevices.map((device) => {
                      const online =
                        device.status.toLowerCase() === "online";

                      return (
                        <tr
                          key={device.id}
                          className="transition hover:bg-slate-800/40"
                        >
                          <td className="px-5 py-4">
                            <p className="font-medium">{device.name}</p>
                            <p className="mt-1 text-xs text-slate-500">
                              {device.description || "No description"}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <code className="rounded-md bg-slate-800 px-2 py-1 text-xs text-indigo-300">
                              {device.deviceKey}
                            </code>
                          </td>

                          <td className="px-5 py-4 text-slate-400">
                            {device.deviceType}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs ${
                                online
                                  ? "bg-emerald-500/10 text-emerald-400"
                                  : "bg-red-500/10 text-red-400"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  online ? "bg-emerald-400" : "bg-red-400"
                                }`}
                              />
                              {device.status}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-xs text-slate-400">
                            {new Date(device.updatedAt).toLocaleString("id-ID")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
