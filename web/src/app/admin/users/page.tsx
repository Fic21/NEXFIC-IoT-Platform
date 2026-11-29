
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Users,
  Search,
  RefreshCw,
  ShieldCheck,
  User,
  Mail,
  CalendarDays,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";

import DashboardSidebar from "../../dashboard-sidebar";

type UserData = {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
};

type ApiResponse = {
  success?: boolean;
  data?: UserData[];
  message?: string;
  meta?: {
    total: number;
    filtered: number;
  };
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function UserManagementPage() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const loadUsers = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const params = new URLSearchParams();

      if (search.trim()) {
        params.set("search", search.trim());
      }

      if (role !== "all") {
        params.set("role", role);
      }

      const response = await fetch(
        `/api/admin/users?${params.toString()}`,
        { cache: "no-store" }
      );

      const result: ApiResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Gagal mengambil data pengguna."
        );
      }

      setUsers(result.data || []);
      setTotal(result.meta?.total ?? result.data?.length ?? 0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengambil data."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, role]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadUsers]);

  const adminCount = users.filter(
    (user) => user.role.toLowerCase() === "admin"
  ).length;

  const regularCount = users.filter(
    (user) => user.role.toLowerCase() === "user"
  ).length;

  return (
    <div className="min-h-screen bg-slate-50">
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
                  <Users className="h-4 w-4" />
                  Administration / Users
                </div>

                <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                  User Management
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                  Kelola dan pantau seluruh akun pengguna NEXFIC.
                </p>
              </div>

              <button
                onClick={() => loadUsers(true)}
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
          <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Total Users</p>
                  <h2 className="mt-2 text-3xl font-bold text-slate-900">
                    {total}
                  </h2>
                </div>
                <div className="rounded-xl bg-blue-50 p-3">
                  <Users className="h-5 w-5 text-blue-600" />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Administrator</p>
                  <h2 className="mt-2 text-3xl font-bold text-slate-900">
                    {adminCount}
                  </h2>
                </div>
                <div className="rounded-xl bg-violet-50 p-3">
                  <ShieldCheck className="h-5 w-5 text-violet-600" />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Regular Users</p>
                  <h2 className="mt-2 text-3xl font-bold text-slate-900">
                    {regularCount}
                  </h2>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3">
                  <User className="h-5 w-5 text-emerald-600" />
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            {/* Search and Filter */}
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="font-semibold text-slate-900">
                  Registered Users
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Menampilkan {users.length} dari {total} pengguna.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                  <input
                    type="text"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Cari nama atau email..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-400 focus:bg-white sm:w-64"
                  />
                </div>

                <select
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition focus:border-blue-400"
                >
                  <option value="all">Semua Role</option>
                  <option value="admin">Administrator</option>
                  <option value="user">Regular User</option>
                </select>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="m-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{error}</span>
                <button
                  onClick={() => loadUsers(true)}
                  className="ml-auto font-semibold underline"
                >
                  Coba lagi
                </button>
              </div>
            )}

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-semibold">User</th>
                    <th className="px-6 py-4 font-semibold">Email</th>
                    <th className="px-6 py-4 font-semibold">Role</th>
                    <th className="px-6 py-4 font-semibold">Created At</th>
                    <th className="px-6 py-4 text-right font-semibold">
                      Account ID
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-16 text-center">
                        <RefreshCw className="mx-auto h-6 w-6 animate-spin text-blue-600" />
                        <p className="mt-3 text-sm text-slate-500">
                          Memuat pengguna...
                        </p>
                      </td>
                    </tr>
                  ) : users.length > 0 ? (
                    users.map((user) => (
                      <tr
                        key={user.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 font-semibold text-blue-700">
                              {user.name.charAt(0).toUpperCase()}
                            </div>

                            <div>
                              <p className="font-semibold text-slate-800">
                                {user.name}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">
                                Registered account
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-slate-600">
                            <Mail className="h-4 w-4 text-slate-400" />
                            {user.email}
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                              user.role.toLowerCase() === "admin"
                                ? "bg-violet-50 text-violet-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {user.role.toLowerCase() === "admin" ? (
                              <ShieldCheck className="h-3.5 w-3.5" />
                            ) : (
                              <User className="h-3.5 w-3.5" />
                            )}
                            {user.role}
                          </span>
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap text-slate-500">
                          <div className="flex items-center gap-2">
                            <CalendarDays className="h-4 w-4 text-slate-400" />
                            {formatDate(user.createdAt)}
                          </div>
                        </td>

                        <td className="px-6 py-4 text-right">
                          <span
                            className="font-mono text-xs text-slate-400"
                            title={user.id}
                          >
                            {user.id.slice(0, 8)}...
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-6 py-16 text-center">
                        <Users className="mx-auto h-9 w-9 text-slate-300" />
                        <p className="mt-3 font-medium text-slate-600">
                          Pengguna tidak ditemukan.
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Coba ubah kata kunci pencarian atau filter role.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50 px-6 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
              <span>
                Total database: {total} pengguna
              </span>
              <span>
                NEXFIC Administration · User Management
              </span>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
