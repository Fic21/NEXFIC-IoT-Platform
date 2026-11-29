
"use client";

import { useMemo, useState } from "react";
import DashboardSidebar from "../dashboard-sidebar";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Info,
  Search,
  ShieldCheck,
  XCircle,
  Check,
  RotateCcw,
} from "lucide-react";

type Severity = "Critical" | "Warning" | "Info";
type AlertStatus = "Active" | "Acknowledged" | "Resolved";

type AlertItem = {
  id: string;
  deviceId: string;
  deviceName: string;
  parameter: string;
  severity: Severity;
  status: AlertStatus;
  message: string;
  value: string;
  threshold: string;
  createdAt: string;
};

const initialAlerts: AlertItem[] = [
  {
    id: "ALT-001",
    deviceId: "DEV-004",
    deviceName: "Motor Controller",
    parameter: "Motor Temperature",
    severity: "Critical",
    status: "Active",
    message: "Motor temperature exceeds the maximum operating limit.",
    value: "92 °C",
    threshold: "80 °C",
    createdAt: "2026-11-29 10:25:32",
  },
  {
    id: "ALT-002",
    deviceId: "DEV-002",
    deviceName: "CIRCUTOR Power Monitor",
    parameter: "Power Factor",
    severity: "Warning",
    status: "Active",
    message: "Power factor is below the configured threshold.",
    value: "0.72",
    threshold: "0.85",
    createdAt: "2026-11-29 10:18:10",
  },
  {
    id: "ALT-003",
    deviceId: "DEV-003",
    deviceName: "Water Tank Controller",
    parameter: "Water Level",
    severity: "Warning",
    status: "Acknowledged",
    message: "Water level is approaching the minimum limit.",
    value: "18%",
    threshold: "20%",
    createdAt: "2026-11-29 09:45:21",
  },
  {
    id: "ALT-004",
    deviceId: "DEV-001",
    deviceName: "Environmental Controller",
    parameter: "Temperature",
    severity: "Info",
    status: "Resolved",
    message: "Temperature returned to the normal operating range.",
    value: "27 °C",
    threshold: "30 °C",
    createdAt: "2026-11-29 08:30:00",
  },
  {
    id: "ALT-005",
    deviceId: "DEV-004",
    deviceName: "Motor Controller",
    parameter: "Vibration",
    severity: "Critical",
    status: "Acknowledged",
    message: "Abnormal motor vibration detected.",
    value: "12.5 mm/s",
    threshold: "7.1 mm/s",
    createdAt: "2026-11-29 08:12:45",
  },
  {
    id: "ALT-006",
    deviceId: "DEV-002",
    deviceName: "CIRCUTOR Power Monitor",
    parameter: "Voltage",
    severity: "Info",
    status: "Resolved",
    message: "Voltage measurement returned to normal.",
    value: "402 V",
    threshold: "380–420 V",
    createdAt: "2026-11-28 22:15:00",
  },
];

function severityStyle(severity: Severity) {
  switch (severity) {
    case "Critical":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "Warning":
      return "bg-amber-50 text-amber-700 border-amber-200";
    default:
      return "bg-blue-50 text-blue-700 border-blue-200";
  }
}

function statusStyle(status: AlertStatus) {
  switch (status) {
    case "Active":
      return "bg-rose-50 text-rose-700";
    case "Acknowledged":
      return "bg-amber-50 text-amber-700";
    default:
      return "bg-emerald-50 text-emerald-700";
  }
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<AlertItem[]>(initialAlerts);
  const [severityFilter, setSeverityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");

  const criticalCount = alerts.filter(
    (alert) => alert.severity === "Critical" && alert.status !== "Resolved"
  ).length;

  const warningCount = alerts.filter(
    (alert) => alert.severity === "Warning" && alert.status !== "Resolved"
  ).length;

  const activeCount = alerts.filter(
    (alert) => alert.status === "Active"
  ).length;

  const resolvedCount = alerts.filter(
    (alert) => alert.status === "Resolved"
  ).length;

  const filteredAlerts = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return alerts.filter((alert) => {
      const matchesSeverity =
        severityFilter === "All" || alert.severity === severityFilter;

      const matchesStatus =
        statusFilter === "All" || alert.status === statusFilter;

      const matchesSearch =
        !keyword ||
        alert.id.toLowerCase().includes(keyword) ||
        alert.deviceName.toLowerCase().includes(keyword) ||
        alert.deviceId.toLowerCase().includes(keyword) ||
        alert.parameter.toLowerCase().includes(keyword) ||
        alert.message.toLowerCase().includes(keyword);

      return matchesSeverity && matchesStatus && matchesSearch;
    });
  }, [alerts, severityFilter, statusFilter, search]);

  function acknowledgeAlert(id: string) {
    setAlerts((current) =>
      current.map((alert) =>
        alert.id === id && alert.status === "Active"
          ? { ...alert, status: "Acknowledged" }
          : alert
      )
    );
  }

  function resolveAlert(id: string) {
    setAlerts((current) =>
      current.map((alert) =>
        alert.id === id
          ? { ...alert, status: "Resolved" }
          : alert
      )
    );
  }

  function reactivateAlert(id: string) {
    setAlerts((current) =>
      current.map((alert) =>
        alert.id === id
          ? { ...alert, status: "Active" }
          : alert
      )
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardSidebar />

      <main className="min-h-screen pl-[76px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-6 backdrop-blur">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              Alerts & Notifications
            </h1>
            <p className="text-xs text-slate-500">
              Monitor device events and system notifications
            </p>
          </div>

          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white">
            <Bell size={19} className="text-slate-600" />
          </div>
        </header>

        <div className="space-y-6 p-6">
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Total Alerts</span>
                <Bell size={18} className="text-indigo-500" />
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {alerts.length}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Critical</span>
                <AlertTriangle size={18} className="text-rose-500" />
              </div>
              <p className="mt-3 text-2xl font-bold text-rose-600">
                {criticalCount}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Warnings</span>
                <CircleAlert size={18} className="text-amber-500" />
              </div>
              <p className="mt-3 text-2xl font-bold text-amber-600">
                {warningCount}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Resolved</span>
                <ShieldCheck size={18} className="text-emerald-500" />
              </div>
              <p className="mt-3 text-2xl font-bold text-emerald-600">
                {resolvedCount}
              </p>
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 p-5">
              <div>
                <h2 className="font-bold text-slate-900">
                  Alert Management
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Review and manage device alerts
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                {activeCount} active alerts
              </div>
            </div>

            <div className="grid gap-3 border-b border-slate-200 p-5 md:grid-cols-[1fr_180px_180px]">
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search alerts, devices, parameters..."
                  className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <select
                value={severityFilter}
                onChange={(event) => setSeverityFilter(event.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
              >
                <option value="All">All Severities</option>
                <option value="Critical">Critical</option>
                <option value="Warning">Warning</option>
                <option value="Info">Info</option>
              </select>

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Acknowledged">Acknowledged</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>

            <div className="divide-y divide-slate-100">
              {filteredAlerts.length === 0 ? (
                <div className="py-14 text-center">
                  <Info size={30} className="mx-auto text-slate-300" />
                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    No alerts found
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Try changing your filters or search keyword
                  </p>
                </div>
              ) : (
                filteredAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="p-5 transition hover:bg-slate-50/70"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex min-w-0 items-start gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                            alert.severity === "Critical"
                              ? "bg-rose-50 text-rose-600"
                              : alert.severity === "Warning"
                                ? "bg-amber-50 text-amber-600"
                                : "bg-blue-50 text-blue-600"
                          }`}
                        >
                          {alert.severity === "Critical" ? (
                            <AlertTriangle size={19} />
                          ) : alert.severity === "Warning" ? (
                            <CircleAlert size={19} />
                          ) : (
                            <Info size={19} />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-slate-900">
                              {alert.parameter}
                            </h3>

                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${severityStyle(
                                alert.severity
                              )}`}
                            >
                              {alert.severity}
                            </span>

                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusStyle(
                                alert.status
                              )}`}
                            >
                              {alert.status}
                            </span>
                          </div>

                          <p className="mt-1 text-xs text-slate-600">
                            {alert.message}
                          </p>

                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400">
                            <span>
                              {alert.deviceId} · {alert.deviceName}
                            </span>
                            <span>{alert.id}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {alert.status === "Active" && (
                          <button
                            onClick={() => acknowledgeAlert(alert.id)}
                            className="flex items-center gap-1.5 rounded-lg border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50"
                          >
                            <Check size={14} />
                            Acknowledge
                          </button>
                        )}

                        {alert.status !== "Resolved" && (
                          <button
                            onClick={() => resolveAlert(alert.id)}
                            className="flex items-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                          >
                            <CheckCircle2 size={14} />
                            Resolve
                          </button>
                        )}

                        {alert.status === "Resolved" && (
                          <button
                            onClick={() => reactivateAlert(alert.id)}
                            className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                          >
                            <RotateCcw size={14} />
                            Reactivate
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 px-4 py-3">
                      <div className="flex flex-wrap gap-5 text-xs">
                        <span className="text-slate-500">
                          Current Value:{" "}
                          <strong className="text-slate-800">
                            {alert.value}
                          </strong>
                        </span>

                        <span className="text-slate-500">
                          Threshold:{" "}
                          <strong className="text-slate-800">
                            {alert.threshold}
                          </strong>
                        </span>
                      </div>

                      <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                        <Clock3 size={13} />
                        {alert.createdAt}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-slate-200 px-5 py-3">
              <p className="text-xs text-slate-400">
                Showing {filteredAlerts.length} of {alerts.length} alerts
              </p>
            </div>
          </section>

          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <Info size={18} className="mt-0.5 shrink-0 text-amber-600" />
            <div>
              <p className="text-xs font-bold text-amber-800">
                Simulation Mode
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-700">
                Alert data and status changes are currently stored in browser
                state. Real-time alerts will require device data integration,
                backend processing, and persistent database storage.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
