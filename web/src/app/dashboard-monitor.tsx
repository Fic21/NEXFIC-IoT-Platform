
"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Battery,
  Clock3,
  Cpu,
  Gauge,
  Radio,
  RefreshCw,
  Thermometer,
  Wifi,
  WifiOff,
  Zap,
  Droplets,
  Server,
  Signal,
} from "lucide-react";

type Device = {
  id: string;
  name: string;
  location: string;
  type: string;
  status: "online" | "offline";
  ip: string;
  lastSeen: string;
  temperature: number;
  humidity: number;
  voltage: number;
  current: number;
  power: number;
  uptime: string;
};

const initialDevices: Device[] = [
  {
    id: "NFX-ESP32-001",
    name: "Environmental Sensor",
    location: "Production Area A",
    type: "ESP32 + DHT22",
    status: "online",
    ip: "192.168.1.101",
    lastSeen: "Baru saja",
    temperature: 28.6,
    humidity: 68.2,
    voltage: 3.3,
    current: 0.12,
    power: 0.40,
    uptime: "12 hari 08 jam",
  },
  {
    id: "NFX-PLC-002",
    name: "Power Monitoring",
    location: "Main Electrical Panel",
    type: "CIRCUTOR C6",
    status: "online",
    ip: "192.168.1.108",
    lastSeen: "Baru saja",
    temperature: 32.1,
    humidity: 54.0,
    voltage: 402.3,
    current: 18.4,
    power: 8.25,
    uptime: "32 hari 14 jam",
  },
  {
    id: "NFX-ESP32-003",
    name: "Water Level Monitor",
    location: "Water Tank",
    type: "ESP32 + Ultrasonic",
    status: "online",
    ip: "192.168.1.103",
    lastSeen: "Baru saja",
    temperature: 29.4,
    humidity: 61.5,
    voltage: 5.0,
    current: 0.18,
    power: 0.90,
    uptime: "5 hari 02 jam",
  },
  {
    id: "NFX-ESP32-004",
    name: "Motor Temperature",
    location: "Machine Room",
    type: "ESP32 + DS18B20",
    status: "offline",
    ip: "192.168.1.104",
    lastSeen: "18 menit lalu",
    temperature: 0,
    humidity: 0,
    voltage: 0,
    current: 0,
    power: 0,
    uptime: "Tidak tersedia",
  },
];

function StatusBadge({ online }: { online: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
        online
          ? "bg-emerald-50 text-emerald-700"
          : "bg-red-50 text-red-600"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          online ? "bg-emerald-500" : "bg-red-500"
        }`}
      />
      {online ? "ONLINE" : "OFFLINE"}
    </span>
  );
}

function Metric({
  label,
  value,
  unit,
  icon: Icon,
}: {
  label: string;
  value: string;
  unit: string;
  icon: React.ElementType;
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
      <div className="flex items-center gap-2 text-slate-500">
        <Icon size={16} />
        <span className="text-xs">{label}</span>
      </div>
      <div className="mt-3 flex items-baseline gap-1">
        <span className="text-2xl font-bold text-slate-900">{value}</span>
        <span className="text-xs text-slate-500">{unit}</span>
      </div>
    </div>
  );
}

export default function DashboardMonitor() {
  const [devices, setDevices] = useState(initialDevices);
  const [selectedId, setSelectedId] = useState(initialDevices[0].id);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setLastUpdate(new Date());
    const timer = setInterval(() => {
      setDevices((current) =>
        current.map((device) => {
          if (device.status === "offline") return device;

          return {
            ...device,
            temperature: Number(
              (device.temperature + (Math.random() - 0.5) * 0.4).toFixed(1)
            ),
            humidity: Number(
              Math.min(
                100,
                Math.max(0, device.humidity + (Math.random() - 0.5) * 0.8)
              ).toFixed(1)
            ),
            voltage:
              device.type === "CIRCUTOR C6"
                ? Number((device.voltage + (Math.random() - 0.5) * 0.8).toFixed(1))
                : device.voltage,
            current:
              device.type === "CIRCUTOR C6"
                ? Number((device.current + (Math.random() - 0.5) * 0.2).toFixed(2))
                : device.current,
            power:
              device.type === "CIRCUTOR C6"
                ? Number((device.power + (Math.random() - 0.5) * 0.1).toFixed(2))
                : device.power,
            lastSeen: "Baru saja",
          };
        })
      );
      setLastUpdate(new Date());
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  const onlineCount = devices.filter((d) => d.status === "online").length;
  const offlineCount = devices.length - onlineCount;
  const selectedDevice =
    devices.find((d) => d.id === selectedId) ?? devices[0];

  function refreshData() {
    setRefreshing(true);
    setLastUpdate(new Date());
    setTimeout(() => setRefreshing(false), 600);
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-bold tracking-[0.18em] text-indigo-600">
            DEVICE MONITORING
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">
            Device Overview
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Monitor status dan data perangkat IoT Anda.
          </p>
        </div>

        <button
          onClick={refreshData}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm hover:bg-slate-50"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          Refresh data
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex justify-between">
            <span className="text-sm text-slate-500">Total devices</span>
            <Cpu className="text-indigo-600" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold">{devices.length}</p>
          <p className="mt-1 text-xs text-slate-400">Registered devices</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex justify-between">
            <span className="text-sm text-slate-500">Online</span>
            <Wifi className="text-emerald-600" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold text-emerald-600">{onlineCount}</p>
          <p className="mt-1 text-xs text-slate-400">Connected devices</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex justify-between">
            <span className="text-sm text-slate-500">Offline</span>
            <WifiOff className="text-red-500" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold text-red-500">{offlineCount}</p>
          <p className="mt-1 text-xs text-slate-400">Disconnected devices</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex justify-between">
            <span className="text-sm text-slate-500">Last update</span>
            <Clock3 className="text-blue-600" size={21} />
          </div>
          <p className="mt-3 text-xl font-bold">
            {lastUpdate
    ? lastUpdate.toLocaleTimeString("id-ID")
    : "--:--:--"}
          </p>
          <p className="mt-1 text-xs text-slate-400">Simulation interval: 5 seconds</p>
        </div>
      </div>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-slate-900">Connected devices</h3>
            <p className="mt-1 text-xs text-slate-500">
              Pilih perangkat untuk melihat data terakhir.
            </p>
          </div>
          <span className="text-xs text-slate-400">{devices.length} devices</span>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {devices.map((device) => {
            const active = selectedId === device.id;

            return (
              <button
                key={device.id}
                onClick={() => setSelectedId(device.id)}
                className={`rounded-xl border bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                  active
                    ? "border-indigo-500 ring-2 ring-indigo-100"
                    : "border-slate-200"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
                    <Cpu size={21} />
                  </div>
                  <StatusBadge online={device.status === "online"} />
                </div>

                <h4 className="mt-4 font-semibold text-slate-900">
                  {device.name}
                </h4>
                <p className="mt-1 text-xs text-slate-500">{device.id}</p>

                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Location</span>
                    <span className="font-medium text-slate-600">{device.location}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Last seen</span>
                    <span className="font-medium text-slate-600">{device.lastSeen}</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs font-semibold text-indigo-600">
                  View device data
                  <Signal size={15} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {selectedDevice && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold tracking-wider text-indigo-600">
                DEVICE DETAIL
              </p>
              <h3 className="mt-1 text-lg font-bold text-slate-900">
                {selectedDevice.name}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {selectedDevice.id} · {selectedDevice.location}
              </p>
            </div>
            <StatusBadge online={selectedDevice.status === "online"} />
          </div>

          <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
            <Metric
              label="Temperature"
              value={selectedDevice.temperature.toFixed(1)}
              unit="°C"
              icon={Thermometer}
            />
            <Metric
              label="Humidity"
              value={selectedDevice.humidity.toFixed(1)}
              unit="%"
              icon={Droplets}
            />
            <Metric
              label="Voltage"
              value={selectedDevice.voltage.toFixed(1)}
              unit="V"
              icon={Battery}
            />
            <Metric
              label="Current"
              value={selectedDevice.current.toFixed(2)}
              unit="A"
              icon={Zap}
            />
          </div>

          <div className="grid gap-6 border-t border-slate-100 p-6 lg:grid-cols-2">
            <div>
              <h4 className="mb-4 text-sm font-semibold text-slate-800">
                Device configuration
              </h4>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Device type</dt>
                  <dd className="font-medium text-slate-800">{selectedDevice.type}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">IP address</dt>
                  <dd className="font-medium text-slate-800">{selectedDevice.ip}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Uptime</dt>
                  <dd className="font-medium text-slate-800">{selectedDevice.uptime}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Communication</dt>
                  <dd className="font-medium text-slate-800">Wi-Fi / TCP-IP</dd>
                </div>
              </dl>
            </div>

            <div>
              <h4 className="mb-4 text-sm font-semibold text-slate-800">
                Latest measurements
              </h4>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Active power</dt>
                  <dd className="font-semibold text-slate-800">
                    {selectedDevice.power.toFixed(2)} kW
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Last communication</dt>
                  <dd className="font-semibold text-slate-800">
                    {selectedDevice.lastSeen}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Data source</dt>
                  <dd className="font-semibold text-amber-600">Dummy simulation</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Update interval</dt>
                  <dd className="font-semibold text-slate-800">5 seconds</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>
      )}

      <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
        <Server size={17} />
        Data saat ini merupakan simulasi lokal, bukan data aktual dari perangkat atau PostgreSQL.
      </div>
    </div>
  );
}
