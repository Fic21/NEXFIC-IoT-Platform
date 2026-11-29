
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Users,
  Cpu,
  Wifi,
  WifiOff,
  ShieldCheck,
  RefreshCw,
  Clock,
  UserCog,
  Monitor,
  History,
  AlertCircle,
} from "lucide-react";

import DashboardSidebar from "../dashboard-sidebar";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
};

type Device = {
  id: string;
  name: string;
  deviceKey: string;
  deviceType: string;
  status: string;
  ownerUserId: string | null;
  createdAt: string;
};

type ActivityLog = {
  id: string;
  userId: string | null;
  action: string;
  description: string | null;
  ipAddress: string | null;
  createdAt: string;
};

type PermissionAudit = {
  id: string;
  actorUserId: string | null;
  targetUserId: string | null;
  permissionCode: string;
  action: string;
  createdAt: string;
};

type OverviewData = {
  overview: {
    totalUsers: number;
    totalDevices: number;
    onlineDevices: number;
    offlineDevices: number;
    otherDeviceStatuses: number;
    activitiesLast24Hours: number;
    totalActivities: number;
    totalPermissionChanges: number;
  };
  users: {
    total: number;
    byRole: Record<string, number>;
    recent: User[];
  };
  devices: {
    total: number;
    online: number;
    offline: number;
    recent: Device[];
  };
  activities: {
    total: number;
    last24Hours: number;
    recent: ActivityLog[];
  };
  permissionAudits: {
    total: number;
    recent: PermissionAudit[];
  };
  generatedAt: string;
};

type ApiResponse = {
  success?: boolean;
  data?: OverviewData;
  message?: string;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  iconColor,
  iconBackground,
}: {
  title: string;
  value: number;
  description: string;
  icon: React.ElementType;
  iconColor: string;
  iconBackground: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {value.toLocaleString("id-ID")}
          </h3>
          <p className="mt-2 text-xs text-slate-500">{description}</p>
        </div>

        <div className={`rounded-xl p-3 ${iconBackground}`}>
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
      </div>
    </div>
  );
}

function SectionHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mb-5">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  );
}

export default function AdminPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadOverview = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await fetch("/api/admin/overview", {
        method: "GET",
        cache: "no-store",
      });

      const result: ApiResponse = await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message || "Gagal mengambil data administrator."
        );
      }

      setData(result.data);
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
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardSidebar />

      <main className="min-h-screen pl-[76px]">
        <div className="mx-auto max-w-[1600px] p-5 md:p-8">
          {/* Header */}
          <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
                <ShieldCheck className="h-4 w-4" />
                <span>System Administration</span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                Admin Dashboard
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Monitoring pengguna, perangkat, aktivitas, dan keamanan
                platform NEXFIC.
              </p>
            </div>

            <button
              onClick={() => loadOverview(true)}
              disabled={loading || refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${
                  refreshing ? "animate-spin" : ""
                }`}
              />
              Refresh Data
            </button>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
              <button
                onClick={() => loadOverview(true)}
                className="ml-auto font-semibold underline"
              >
                Coba lagi
              </button>
            </div>
          )}

          {/* Loading */}
          {loading && !data ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
              <RefreshCw className="mx-auto h-7 w-7 animate-spin text-blue-600" />
              <p className="mt-4 text-sm text-slate-500">
                Memuat data administrator...
              </p>
            </div>
          ) : data ? (
            <>
              {/* Statistics */}
              <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Total Users"
                  value={data.overview.totalUsers}
                  description="Seluruh akun terdaftar"
                  icon={Users}
                  iconColor="text-blue-600"
                  iconBackground="bg-blue-50"
                />

                <StatCard
                  title="Total Devices"
                  value={data.overview.totalDevices}
                  description="Perangkat terdaftar"
                  icon={Cpu}
                  iconColor="text-violet-600"
                  iconBackground="bg-violet-50"
                />

                <StatCard
                  title="Online Devices"
                  value={data.overview.onlineDevices}
                  description="Perangkat berstatus online"
                  icon={Wifi}
                  iconColor="text-emerald-600"
                  iconBackground="bg-emerald-50"
                />

                <StatCard
                  title="Offline Devices"
                  value={data.overview.offlineDevices}
                  description="Perangkat berstatus offline"
                  icon={WifiOff}
                  iconColor="text-red-600"
                  iconBackground="bg-red-50"
                />

                <StatCard
                  title="Activities (24h)"
                  value={data.overview.activitiesLast24Hours}
                  description="Aktivitas dalam 24 jam terakhir"
                  icon={Activity}
                  iconColor="text-amber-600"
                  iconBackground="bg-amber-50"
                />

                <StatCard
                  title="Total Activities"
                  value={data.overview.totalActivities}
                  description="Seluruh aktivitas tercatat"
                  icon={History}
                  iconColor="text-cyan-600"
                  iconBackground="bg-cyan-50"
                />

                <StatCard
                  title="Permission Changes"
                  value={data.overview.totalPermissionChanges}
                  description="Riwayat perubahan akses"
                  icon={ShieldCheck}
                  iconColor="text-indigo-600"
                  iconBackground="bg-indigo-50"
                />

                <StatCard
                  title="Other Device Status"
                  value={data.overview.otherDeviceStatuses}
                  description="Status selain online dan offline"
                  icon={Monitor}
                  iconColor="text-slate-600"
                  iconBackground="bg-slate-100"
                />
              </div>

              {/* Users and Devices */}
              <div className="mb-8 grid grid-cols-1 gap-6 xl:grid-cols-2">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <SectionHeader
                    title="Recent Users"
                    description="Lima akun terbaru yang terdaftar."
                  />

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 text-xs text-slate-500">
                          <th className="pb-3 font-medium">User</th>
                          <th className="pb-3 font-medium">Role</th>
                          <th className="pb-3 font-medium">Registered</th>
                        </tr>
                      </thead>

                      <tbody>
                        {data.users.recent.map((user) => (
                          <tr
                            key={user.id}
                            className="border-b border-slate-50 last:border-0"
                          >
                            <td className="py-4 pr-3">
                              <p className="font-medium text-slate-800">
                                {user.name}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {user.email}
                              </p>
                            </td>

                            <td className="py-4 pr-3">
                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                                  user.role === "admin"
                                    ? "bg-violet-50 text-violet-700"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {user.role}
                              </span>
                            </td>

                            <td className="whitespace-nowrap py-4 text-xs text-slate-500">
                              {formatDate(user.createdAt)}
                            </td>
                          </tr>
                        ))}

                        {data.users.recent.length === 0 && (
                          <tr>
                            <td
                              colSpan={3}
                              className="py-8 text-center text-slate-400"
                            >
                              Belum ada pengguna.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <SectionHeader
                    title="Recent Devices"
                    description="Lima perangkat terbaru yang ditambahkan."
                  />

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 text-xs text-slate-500">
                          <th className="pb-3 font-medium">Device</th>
                          <th className="pb-3 font-medium">Type</th>
                          <th className="pb-3 font-medium">Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {data.devices.recent.map((device) => (
                          <tr
                            key={device.id}
                            className="border-b border-slate-50 last:border-0"
                          >
                            <td className="py-4 pr-3">
                              <p className="font-medium text-slate-800">
                                {device.name}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {device.deviceKey}
                              </p>
                            </td>

                            <td className="py-4 pr-3 text-xs text-slate-600">
                              {device.deviceType}
                            </td>

                            <td className="py-4">
                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                                  device.status.toLowerCase() === "online"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : device.status.toLowerCase() === "offline"
                                      ? "bg-red-50 text-red-700"
                                      : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {device.status}
                              </span>
                            </td>
                          </tr>
                        ))}

                        {data.devices.recent.length === 0 && (
                          <tr>
                            <td
                              colSpan={3}
                              className="py-8 text-center text-slate-400"
                            >
                              Belum ada perangkat terdaftar.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>

              {/* Activity and Audit */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <SectionHeader
                    title="User Activity"
                    description="Aktivitas terbaru pengguna platform."
                  />

                  <div className="space-y-4">
                    {data.activities.recent.map((activity) => (
                      <div
                        key={activity.id}
                        className="flex gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0"
                      >
                        <div className="rounded-lg bg-blue-50 p-2">
                          <Activity className="h-4 w-4 text-blue-600" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-800">
                            {activity.action}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {activity.description || "Tidak ada deskripsi"}
                          </p>
                          <p className="mt-2 text-xs text-slate-400">
                            {formatDate(activity.createdAt)}
                            {activity.ipAddress
                              ? ` · ${activity.ipAddress}`
                              : ""}
                          </p>
                        </div>
                      </div>
                    ))}

                    {data.activities.recent.length === 0 && (
                      <div className="py-8 text-center">
                        <Activity className="mx-auto h-8 w-8 text-slate-300" />
                        <p className="mt-3 text-sm text-slate-500">
                          Belum ada aktivitas tercatat.
                        </p>
                      </div>
                    )}
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <SectionHeader
                    title="Permission Audit Logs"
                    description="Riwayat perubahan hak akses pengguna."
                  />

                  <div className="space-y-4">
                    {data.permissionAudits.recent.map((audit) => (
                      <div
                        key={audit.id}
                        className="flex gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0"
                      >
                        <div className="rounded-lg bg-violet-50 p-2">
                          <UserCog className="h-4 w-4 text-violet-600" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-800">
                            {audit.action}
                          </p>
                          <p className="mt-1 break-all text-xs text-slate-500">
                            {audit.permissionCode}
                          </p>
                          <p className="mt-2 text-xs text-slate-400">
                            {formatDate(audit.createdAt)}
                          </p>
                        </div>
                      </div>
                    ))}

                    {data.permissionAudits.recent.length === 0 && (
                      <div className="py-8 text-center">
                        <ShieldCheck className="mx-auto h-8 w-8 text-slate-300" />
                        <p className="mt-3 text-sm text-slate-500">
                          Belum ada perubahan permission.
                        </p>
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* Footer */}
              <div className="mt-6 flex flex-col gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
                <span>NEXFIC Platform · Administration</span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  Data diperbarui: {formatDate(data.generatedAt)}
                </span>
              </div>
            </>
          ) : (
            !error && (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                Data Admin Dashboard belum tersedia.
              </div>
            )
          )}
        </div>
      </main>
    </div>
  );
}
