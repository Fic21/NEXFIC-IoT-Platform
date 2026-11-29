
import Link from "next/link";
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
} from "lucide-react";

import DashboardSidebar from "../dashboard-sidebar";

const devices = [
  {
    id: "DEV-001",
    name: "CIRCUTOR Power Monitor",
    type: "Power Meter",
    protocol: "HTTP API",
    location: "Main Electrical Panel",
    status: "Online",
  },
  {
    id: "DEV-002",
    name: "Environmental Sensor",
    type: "Temperature / Humidity",
    protocol: "MQTT",
    location: "Production Area",
    status: "Offline",
  },
  {
    id: "DEV-003",
    name: "Water Level Sensor",
    type: "Level Sensor",
    protocol: "Modbus TCP",
    location: "Water Tank",
    status: "Online",
  },
  {
    id: "DEV-004",
    name: "Motor Temperature Sensor",
    type: "Temperature Sensor",
    protocol: "MQTT",
    location: "Motor Room",
    status: "Online",
  },
];

export default function DevicesPage() {
  const onlineCount = devices.filter(
    (device) => device.status === "Online"
  ).length;

  const offlineCount = devices.length - onlineCount;

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardSidebar />

      <main className="min-h-screen pl-[76px]">
        <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 md:px-8">
          <div>
            <p className="text-xs font-medium text-slate-400">
              NEXFIC / WORKSPACE
            </p>
            <h1 className="mt-1 text-lg font-bold text-slate-900">
              Devices
            </h1>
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

            <button
              type="button"
              disabled
              title="Device registration will be implemented later"
              className="flex cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-indigo-400 px-4 py-3 text-sm font-semibold text-white opacity-70"
            >
              <Plus size={18} />
              Add Device
            </button>
          </section>

          <section className="grid gap-4 sm:grid-cols-3">
            <StatCard
              title="Total Devices"
              value={devices.length.toString()}
              description="Registered devices"
              icon={Cpu}
            />
            <StatCard
              title="Online"
              value={onlineCount.toString()}
              description="Currently simulated online"
              icon={Wifi}
            />
            <StatCard
              title="Offline"
              value={offlineCount.toString()}
              description="Currently simulated offline"
              icon={WifiOff}
            />
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 md:flex-row md:items-center">
              <div>
                <h3 className="font-bold text-slate-900">
                  Registered Devices
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Device inventory and connection information.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2">
                  <Search size={16} className="text-slate-400" />
                  <input
                    type="search"
                    placeholder="Search devices..."
                    className="w-full text-sm outline-none sm:w-48"
                  />
                </div>

                <button
                  type="button"
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                >
                  <SlidersHorizontal size={16} />
                  Filter
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-4">Device</th>
                    <th className="px-5 py-4">Device ID</th>
                    <th className="px-5 py-4">Protocol</th>
                    <th className="px-5 py-4">Location</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {devices.map((device) => (
                    <tr
                      key={device.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
                            <Cpu size={19} />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-800">
                              {device.name}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {device.type}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 font-mono text-xs text-slate-500">
                        {device.id}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {device.protocol}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {device.location}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                            device.status === "Online"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              device.status === "Online"
                                ? "bg-emerald-500"
                                : "bg-rose-500"
                            }`}
                          />
                          {device.status}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          aria-label={`More actions for ${device.name}`}
                          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <MoreHorizontal size={19} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
              <p className="text-xs text-slate-400">
                Showing {devices.length} simulated devices
              </p>
              <span className="flex items-center gap-1.5 text-xs text-amber-600">
                <Activity size={14} />
                Demo data
              </span>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

import type { LucideIcon } from "lucide-react";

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
