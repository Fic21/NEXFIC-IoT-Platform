
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  ShieldCheck,
  ClipboardList,
  ChevronLeft,
  ChevronRight,
  User,
  Clock,
  Filter,
} from "lucide-react";

import DashboardSidebar from "../../dashboard-sidebar";

type AuditUser = {
  id: string;
  name: string;
  email: string;
};

type AuditLog = {
  id: string;
  action: string;
  permissionCode: string;
  actorUserId: string | null;
  targetUserId: string | null;
  createdAt: string;
  actorUser: AuditUser | null;
  targetUser: AuditUser | null;
};

type AuditMeta = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  search: string;
  action: string;
};

const LIMIT = 10;

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [meta, setMeta] = useState<AuditMeta>({
    total: 0,
    page: 1,
    limit: LIMIT,
    totalPages: 0,
    search: "",
    action: "all",
  });

  const [search, setSearch] = useState("");
  const [action, setAction] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLogs = useCallback(async (
    page = 1,
    searchValue = search,
    actionValue = action
  ) => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        search: searchValue,
        action: actionValue,
        page: String(page),
        limit: String(LIMIT),
      });

      const response = await fetch(
        `/api/admin/audit-logs?${params.toString()}`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal mengambil data audit log."
        );
      }

      setLogs(result.data || []);
      setMeta(result.meta);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengambil data."
      );
    } finally {
      setLoading(false);
    }
  }, [search, action]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchLogs(1, search, action);
    }, 300);

    return () => clearTimeout(timeout);
  }, [search, action, fetchLogs]);

  const formatDate = (value: string) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "-";
    }

    return date.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const getActionStyle = (value: string) => {
    switch (value.toLowerCase()) {
      case "grant":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "revoke":
        return "bg-red-50 text-red-700 border-red-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardSidebar />

      <main className="min-h-screen pl-[76px]">
        <div className="mx-auto max-w-[1600px] space-y-6 p-6 lg:p-8">

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <ShieldCheck size={16} />
                Administration
                <span>/</span>
                <span className="text-slate-700">Audit Logs</span>
              </div>

              <h1 className="mt-2 text-2xl font-bold text-slate-900">
                Audit Logs
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Riwayat perubahan permission dan aktivitas administrator.
              </p>
            </div>

            <button
              onClick={() => fetchLogs(meta.page)}
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">
                    Total Audit Logs
                  </p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {meta.total}
                  </p>
                </div>
                <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
                  <ClipboardList size={22} />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">
                    Ditampilkan
                  </p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {logs.length}
                  </p>
                </div>
                <div className="rounded-lg bg-emerald-50 p-3 text-emerald-600">
                  <ShieldCheck size={22} />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">
                    Halaman
                  </p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {meta.totalPages === 0 ? 0 : meta.page}
                    <span className="text-base font-medium text-slate-400">
                      {" "}/ {meta.totalPages}
                    </span>
                  </p>
                </div>
                <div className="rounded-lg bg-violet-50 p-3 text-violet-600">
                  <Clock size={22} />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-200 p-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-semibold text-slate-900">
                  Permission History
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Daftar perubahan hak akses pengguna.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Cari permission, user..."
                    className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-72"
                  />
                </div>

                <div className="relative">
                  <Filter
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <select
                    value={action}
                    onChange={(event) => setAction(event.target.value)}
                    className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-40"
                  >
                    <option value="all">Semua Aksi</option>
                    <option value="grant">Grant</option>
                    <option value="revoke">Revoke</option>
                  </select>
                </div>
              </div>
            </div>

            {error && (
              <div className="m-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left">
                <thead className="bg-slate-50">
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-4">Waktu</th>
                    <th className="px-5 py-4">Aksi</th>
                    <th className="px-5 py-4">Permission</th>
                    <th className="px-5 py-4">Actor</th>
                    <th className="px-5 py-4">Target User</th>
                    <th className="px-5 py-4">Audit ID</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-sm text-slate-500">
                        Memuat data audit logs...
                      </td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center">
                        <ClipboardList className="mx-auto mb-3 text-slate-300" size={32} />
                        <p className="text-sm font-medium text-slate-700">
                          Tidak ada audit log
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Data akan muncul ketika ada perubahan permission.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => (
                      <tr
                        key={log.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                          <div className="flex items-center gap-2">
                            <Clock size={15} className="text-slate-400" />
                            {formatDate(log.createdAt)}
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span className={`inline-flex rounded-md border px-2.5 py-1 text-xs font-semibold uppercase ${getActionStyle(log.action)}`}>
                            {log.action}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700">
                            {log.permissionCode}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <div className="rounded-full bg-blue-50 p-2 text-blue-600">
                              <User size={15} />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-slate-800">
                                {log.actorUser?.name || "Unknown"}
                              </p>
                              <p className="text-xs text-slate-500">
                                {log.actorUser?.email || "-"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <div className="rounded-full bg-violet-50 p-2 text-violet-600">
                              <User size={15} />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-slate-800">
                                {log.targetUser?.name || "Unknown"}
                              </p>
                              <p className="text-xs text-slate-500">
                                {log.targetUser?.email || "-"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            title={log.id}
                            className="font-mono text-xs text-slate-500"
                          >
                            {log.id.slice(0, 8)}...
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">
                Menampilkan{" "}
                <span className="font-semibold text-slate-700">
                  {logs.length}
                </span>{" "}
                dari{" "}
                <span className="font-semibold text-slate-700">
                  {meta.total}
                </span>{" "}
                audit logs
              </p>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => fetchLogs(meta.page - 1)}
                  disabled={loading || meta.page <= 1}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={16} />
                  Sebelumnya
                </button>

                <span className="px-2 text-sm text-slate-600">
                  {meta.totalPages === 0 ? 0 : meta.page} / {meta.totalPages}
                </span>

                <button
                  onClick={() => fetchLogs(meta.page + 1)}
                  disabled={loading || meta.page >= meta.totalPages}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Berikutnya
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
