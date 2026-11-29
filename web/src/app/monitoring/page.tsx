
"use client";

import { useEffect, useState } from "react";
import DashboardSidebar from "../dashboard-sidebar";
import {
  Activity,
  Cpu,
  Zap,
  Thermometer,
  Droplets,
  Gauge,
  Wifi,
  WifiOff,
  RefreshCw,
  Clock3,
  Radio,
  Waves,
  ChartNoAxesCombined,
} from "lucide-react";

type Metric = {
  label: string;
  value: number;
  unit: string;
  icon: typeof Activity;
  color: string;
  decimals?: number;
};

type Device = {
  id: string;
  name: string;
  type: string;
  location: string;
  status: "Online" | "Offline";
  lastSeen: string;
  metrics: Metric[];
};

const initialDevices: Device[] = [
  {
    id: "DEV-001",
    name: "Environmental Sensor",
    type: "Environment",
    location: "Area Produksi",
    status: "Online",
    lastSeen: "Just now",
    metrics: [
      { label: "Temperature", value: 28.5, unit: "°C", icon: Thermometer, color: "orange", decimals: 1 },
      { label: "Humidity", value: 65.2, unit: "%", icon: Droplets, color: "blue", decimals: 1 },
      { label: "Air Quality", value: 42, unit: "AQI", icon: Waves, color: "emerald" },
      { label: "Pressure", value: 1012, unit: "hPa", icon: Gauge, color: "violet" },
    ],
  },
  {
    id: "DEV-002",
    name: "CIRCUTOR Power Monitor",
    type: "Power Meter",
    location: "Panel Utama",
    status: "Online",
    lastSeen: "Just now",
    metrics: [
      { label: "Voltage", value: 403.2, unit: "V", icon: Zap, color: "orange", decimals: 1 },
      { label: "Current", value: 12.4, unit: "A", icon: Activity, color: "blue", decimals: 1 },
      { label: "Active Power", value: 8.6, unit: "kW", icon: Gauge, color: "emerald", decimals: 1 },
      { label: "Frequency", value: 49.9, unit: "Hz", icon: Waves, color: "violet", decimals: 1 },
      { label: "Power Factor", value: 0.96, unit: "cos φ", icon: ChartNoAxesCombined, color: "cyan", decimals: 2 },
      { label: "THD Voltage", value: 0.8, unit: "%", icon: Radio, color: "rose", decimals: 1 },
    ],
  },
  {
    id: "DEV-003",
    name: "Water Level Sensor",
    type: "Water Sensor",
    location: "Water Tank",
    status: "Online",
    lastSeen: "Just now",
    metrics: [
      { label: "Water Level", value: 78.5, unit: "%", icon: Droplets, color: "blue", decimals: 1 },
      { label: "Distance", value: 42, unit: "cm", icon: Gauge, color: "violet" },
      { label: "Temperature", value: 27.2, unit: "°C", icon: Thermometer, color: "orange", decimals: 1 },
    ],
  },
  {
    id: "DEV-004",
    name: "Motor Temperature",
    type: "Temperature Sensor",
    location: "Motor Pump 01",
    status: "Offline",
    lastSeen: "15 minutes ago",
    metrics: [
      { label: "Temperature", value: 0, unit: "°C", icon: Thermometer, color: "orange", decimals: 1 },
      { label: "Vibration", value: 0, unit: "mm/s", icon: Activity, color: "blue", decimals: 1 },
    ],
  },
];

const colorStyles: Record<string, string> = {
  orange: "bg-orange-50 text-orange-600",
  blue: "bg-blue-50 text-blue-600",
  emerald: "bg-emerald-50 text-emerald-600",
  violet: "bg-violet-50 text-violet-600",
  cyan: "bg-cyan-50 text-cyan-600",
  rose: "bg-rose-50 text-rose-600",
};

export default function MonitoringPage() {
  const [mounted, setMounted] = useState(false);
  const [devices, setDevices] = useState<Device[]>(initialDevices);
  const [selectedId, setSelectedId] = useState(initialDevices[0].id);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const selectedDevice =
    devices.find((device) => device.id === selectedId) ?? devices[0];

  useEffect(() => {
    setMounted(true);
    setLastUpdated(new Date());

    const interval = setInterval(() => {
      setDevices((current) =>
        current.map((device) => {
          if (device.status === "Offline") return device;

          return {
            ...device,
            metrics: device.metrics.map((metric) => ({
              ...metric,
              value: Math.max(
                0,
                metric.value + (Math.random() - 0.5) * 0.4
              ),
            })),
          };
        })
      );

      setLastUpdated(new Date());
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  function refreshData() {
    setRefreshing(true);
    setLastUpdated(new Date());

    setTimeout(() => setRefreshing(false), 500);
  }

  if (!mounted) {
    return <div className="min-h-screen bg-slate-50" />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardSidebar />

      <main className="min-h-screen pl-[76px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-6 backdrop-blur">
          <div>
            <h1 className="text-lg font-bold text-slate-900">Monitoring</h1>
            <p className="text-xs text-slate-500">
              Real-time device monitoring
            </p>
          </div>

          <button
            onClick={refreshData}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw
              size={15}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </header>

        <div className="space-y-7 p-6">
          <section>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Available Devices
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Select a device to view its measurements
                </p>
              </div>

              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600">
                {devices.length} Devices
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {devices.map((device) => {
                const active = selectedId === device.id;

                return (
                  <button
                    key={device.id}
                    onClick={() => setSelectedId(device.id)}
                    className={`rounded-xl border p-4 text-left transition-all ${
                      active
                        ? "border-indigo-500 bg-indigo-50/60 shadow-sm ring-1 ring-indigo-500"
                        : "border-slate-200 bg-white hover:border-indigo-300 hover:shadow-sm"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                          active
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <Cpu size={20} />
                      </div>

                      <span
                        className={`flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-semibold ${
                          device.status === "Online"
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {device.status === "Online" ? (
                          <Wifi size={11} />
                        ) : (
                          <WifiOff size={11} />
                        )}
                        {device.status}
                      </span>
                    </div>

                    <h3 className="mt-4 truncate text-sm font-bold text-slate-900">
                      {device.name}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      {device.id}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-200/80 pt-3">
                      <span className="text-xs text-slate-500">
                        {device.location}
                      </span>
                      <span className="text-xs font-medium text-indigo-600">
                        {device.metrics.length} Metrics
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Activity size={22} />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    {selectedDevice.name}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {selectedDevice.id} · {selectedDevice.location}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                    selectedDevice.status === "Online"
                      ? "bg-emerald-50 text-emerald-600"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  {selectedDevice.status}
                </span>

                <span className="text-xs text-slate-400">
                  {selectedDevice.type}
                </span>
              </div>
            </div>

            <div className="p-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">
                    Device Measurements
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Configured parameters for this device
                  </p>
                </div>

                <span className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Clock3 size={13} />
                  Updated{" "}
                  {lastUpdated?.toLocaleTimeString("id-ID") ?? "--:--:--"}
                </span>
              </div>

              {selectedDevice.status === "Offline" ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-14 text-center">
                  <WifiOff size={32} className="text-slate-300" />
                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    Device is offline
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    No current measurements are available
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    Last seen: {selectedDevice.lastSeen}
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {selectedDevice.metrics.map((metric) => {
                    const Icon = metric.icon;

                    return (
                      <div
                        key={metric.label}
                        className="rounded-xl border border-slate-200 p-4 transition hover:shadow-sm"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-slate-500">
                            {metric.label}
                          </span>

                          <div
                            className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                              colorStyles[metric.color]
                            }`}
                          >
                            <Icon size={18} />
                          </div>
                        </div>

                        <div className="mt-4 flex items-baseline gap-2">
                          <span className="text-2xl font-bold tracking-tight text-slate-900">
                            {metric.value.toFixed(metric.decimals ?? 0)}
                          </span>
                          <span className="text-sm text-slate-500">
                            {metric.unit}
                          </span>
                        </div>

                        <div className="mt-3 h-1 overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full w-2/3 rounded-full bg-indigo-500" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
              <span className="text-xs text-slate-500">
                {selectedDevice.metrics.length} configured parameters
              </span>

              <span className="text-xs text-slate-400">
                Demo simulation · 5 second refresh
              </span>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
