
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Clock3,
  UserRound,
  Globe,
  Filter,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";

import DashboardSidebar from "../../dashboard-sidebar";

type ActivityItem = {
  id: string;
  userId: string | null;
  userName: string;
  userEmail: string | null;
  action: string;
  description: string | null;
  ipAddress: string | null;
  createdAt: string;
};

type ApiResponse = {
  success?: boolean;
  data?: ActivityItem[];
  message?: string;
  meta?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

const PAGE_SIZE = 20;

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function actionStyle(action: string) {
  const value = action.toLowerCase();

  if (value.includes("login")) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }

  if (value.includes("logout")) {
    return "border-slate-200 bg-slate-100 text-slate-600";
  }

  if (
    value.includes("delete") ||
    value.includes("revoke") ||
    value.includes("fail")
  ) {
    return "border-red-200 bg-red-50 text-red-700";
  }

  if (
    value.includes("create") ||
    value.includes("grant") ||
    value.includes("register")
  ) {
    return "border-blue-200 bg-blue-50 text-blue-700";
  }

  if (value.includes("update") || value.includes("edit")) {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  return "border-violet-200 bg-violet-50 text-violet-700";
}

export default function ActivityMonitoringPage() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadActivities = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const params = new URLSearchParams({
          search,
          action,
          page: String(page),
          limit: String(PAGE_SIZE),
        });

        const response = await fetch(
          `/api/admin/activities?${params.toString()}`,
          {
            method: "GET",
            cache: "no-store",
          }
        );

        const result: ApiResponse = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Gagal mengambil data aktivitas."
          );
        }

        setActivities(result.data || []);
        setTotal(result.meta?.total || 0);
        setTotalPages(result.meta?.totalPages || 0);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat mengambil data."
        );
        setActivities([]);
        setTotal(0);
        setTotalPages(0);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, action, page]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      loadActivities();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadActivities]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <DashboardSidebar />

      <main className="min-h-screen pl-[76px]">
        <div className="mx-auto max-w-[1600px] p-5 md:p-8">

          {/* Header */}
          <div className="mb-7">
            <Link
              href="/admin"
              className="mb-5 inline-flex items-center gap-2 text-sm text-slate-500 transition hover:text-blue-600"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Admin Dashboard
            </Link>

            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
                  <Activity className="h-4 w-4" />
                  Administration / Activity Monitoring
                </div>

                <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                  Activity Monitoring
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                  Pantau dan telusuri riwayat aktivitas pengguna NEXFIC.
                </p>
              </div>

              <button
                onClick={() => loadActivities(true)}
                disabled={loading || refreshing}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${
                    refreshing ? "animate-spin" : ""
                  }`}
                />
                Refresh
              </button>
            </div>
          </div>

          {/* Statistics */}
          <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">
                    Total Aktivitas
                  </p>
                  <h2 className="mt-2 text-3xl font-bold text-slate-900">
                    {total.toLocaleString("id-ID")}
                  </h2>
                  <p className="mt-2 text-xs text-slate-500">
                    Sesuai pencarian dan filter aktif.
                  </p>
                </div>

                <div className="rounded-xl bg-blue-50 p-3">
                  <Activity className="h-5 w-5 text-blue-600" />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">
                    Aktivitas Ditampilkan
                  </p>
                  <h2 className="mt-2 text-3xl font-bold text-slate-900">
                    {activities.length}
                  </h2>
                  <p className="mt-2 text-xs text-slate-500">
                    Maksimal {PAGE_SIZE} catatan per halaman.
                  </p>
                </div>

                <div className="rounded-xl bg-violet-50 p-3">
                  <Clock3 className="h-5 w-5 text-violet-600" />
                </div>
              </div>
            </div>
          </div>

          {/* Search and Filter */}
          <div className="mb-5 flex flex-col gap-3 sm:flex-row">
            <div className="flex min-w-[220px] flex-1 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 shadow-sm">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />

              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Cari nama, email, aktivitas, deskripsi, atau IP..."
                className="h-12 w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
            </div>

            <div className="relative">
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <select
                value={action}
                onChange={(event) => {
                  setAction(event.target.value);
                  setPage(1);
                }}
                className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-10 pr-10 text-sm text-slate-700 shadow-sm outline-none focus:border-blue-400 sm:w-56"
              >
                <option value="all">Semua Aktivitas</option>
                <option value="login">Login</option>
                <option value="logout">Logout</option>
                <option value="register">Register</option>
                <option value="create">Create</option>
                <option value="update">Update</option>
                <option value="delete">Delete</option>
                <option value="grant">Grant Permission</option>
                <option value="revoke">Revoke Permission</option>
              </select>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">
                  Gagal memuat aktivitas
                </p>
                <p className="mt-1">{error}</p>
              </div>
            </div>
          )}

          {/* Activity Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="font-semibold text-slate-900">
                Riwayat Aktivitas
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Daftar aktivitas pengguna terbaru.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">
                      Pengguna
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Aktivitas
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Deskripsi
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      IP Address
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Waktu
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-12 text-center text-slate-500"
                      >
                        <RefreshCw className="mx-auto mb-3 h-5 w-5 animate-spin" />
                        Memuat data aktivitas...
                      </td>
                    </tr>
                  ) : activities.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-12 text-center text-slate-500"
                      >
                        <Activity className="mx-auto mb-3 h-7 w-7 text-slate-300" />
                        Belum ada aktivitas yang ditemukan.
                      </td>
                    </tr>
                  ) : (
                    activities.map((item) => (
                      <tr
                        key={item.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                              <UserRound className="h-4 w-4" />
                            </div>

                            <div>
                              <p className="font-medium text-slate-800">
                                {item.userName}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {item.userEmail || "Email tidak tersedia"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-medium ${actionStyle(item.action)}`}
                          >
                            {item.action}
                          </span>
                        </td>

                        <td className="max-w-xs px-5 py-4 text-slate-600">
                          <p className="line-clamp-2">
                            {item.description || "-"}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-2">
                            <Globe className="h-4 w-4 text-slate-400" />
                            {item.ipAddress || "-"}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                          {formatDate(item.createdAt)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                Halaman {page} dari {Math.max(totalPages, 1)}
                {" · "}
                {total.toLocaleString("id-ID")} aktivitas
              </p>

              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    setPage((current) => Math.max(1, current - 1))
                  }
                  disabled={page <= 1 || loading}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Sebelumnya
                </button>

                <button
                  onClick={() =>
                    setPage((current) =>
                      Math.min(Math.max(totalPages, 1), current + 1)
                    )
                  }
                  disabled={
                    page >= totalPages || loading || totalPages === 0
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Berikutnya
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
