
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  RefreshCw,
  ArrowLeft,
  Search,
  Lock,
} from "lucide-react";
import DashboardSidebar from "../../dashboard-sidebar";

type Permission = {
  id: string;
  code: string;
  name: string;
  description: string | null;
};

export default function AccessControlPage() {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPermissions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/permissions", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengambil data permission.");
      }

      setPermissions(result.data || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan server."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  const filteredPermissions = permissions.filter((permission) => {
    const keyword = search.toLowerCase();

    return (
      permission.code.toLowerCase().includes(keyword) ||
      permission.name.toLowerCase().includes(keyword) ||
      (permission.description || "").toLowerCase().includes(keyword)
    );
  });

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
                <span className="text-indigo-400">Access Control</span>
              </div>

              <h1 className="flex items-center gap-3 text-2xl font-bold">
                <ShieldCheck className="text-indigo-400" size={28} />
                Access Control
              </h1>

              <p className="mt-2 text-sm text-slate-400">
                Kelola daftar hak akses dan permission platform.
              </p>
            </div>

            <button
              onClick={fetchPermissions}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm transition hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>

          <div className="mb-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <p className="text-sm text-slate-400">Total Permissions</p>
              <p className="mt-2 text-3xl font-bold">
                {permissions.length}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <p className="text-sm text-slate-400">Filtered Results</p>
              <p className="mt-2 text-3xl font-bold">
                {filteredPermissions.length}
              </p>
            </div>
          </div>

          <div className="mb-5 flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 px-4">
            <Search size={18} className="text-slate-500" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari permission..."
              className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-slate-500"
            />
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
              {error}
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
            <div className="border-b border-slate-800 px-5 py-4">
              <h2 className="font-semibold">Permission Registry</h2>
              <p className="mt-1 text-xs text-slate-500">
                Daftar permission yang terdaftar di sistem.
              </p>
            </div>

            {loading ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Memuat permission...
              </div>
            ) : filteredPermissions.length === 0 ? (
              <div className="p-10 text-center">
                <Lock className="mx-auto mb-3 text-slate-600" size={30} />
                <p className="text-sm text-slate-400">
                  Tidak ada permission ditemukan.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-950/70 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Permission</th>
                      <th className="px-5 py-4">Code</th>
                      <th className="px-5 py-4">Description</th>
                      <th className="px-5 py-4">Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-800">
                    {filteredPermissions.map((permission) => (
                      <tr
                        key={permission.id}
                        className="transition hover:bg-slate-800/40"
                      >
                        <td className="px-5 py-4 font-medium">
                          {permission.name}
                        </td>

                        <td className="px-5 py-4">
                          <code className="rounded-md bg-slate-800 px-2 py-1 text-xs text-indigo-300">
                            {permission.code}
                          </code>
                        </td>

                        <td className="px-5 py-4 text-slate-400">
                          {permission.description || "-"}
                        </td>

                        <td className="px-5 py-4">
                          <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
                            Registered
                          </span>
                        </td>
                      </tr>
                    ))}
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
