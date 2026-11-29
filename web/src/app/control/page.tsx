
"use client";

import { useState } from "react";
import DashboardSidebar from "../dashboard-sidebar";
import {
  Cpu,
  Power,
  SlidersHorizontal,
  ToggleLeft,
  ToggleRight,
  Gauge,
  Settings2,
  Wifi,
  WifiOff,
  RefreshCw,
  Send,
  Activity,
  CheckCircle2,
  Clock3,
  Zap,
} from "lucide-react";

type ControlType = "switch" | "slider" | "number" | "button";

type ControlConfig = {
  id: string;
  name: string;
  description: string;
  type: ControlType;
  value: boolean | number;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  commandLabel?: string;
};

type Device = {
  id: string;
  name: string;
  type: string;
  location: string;
  status: "Online" | "Offline";
  controls: ControlConfig[];
};

const initialDevices: Device[] = [
  {
    id: "DEV-001",
    name: "Environmental Controller",
    type: "Environment",
    location: "Area Produksi",
    status: "Online",
    controls: [
      {
        id: "relay_fan",
        name: "Exhaust Fan",
        description: "Mengaktifkan atau menonaktifkan exhaust fan",
        type: "switch",
        value: true,
      },
      {
        id: "target_temperature",
        name: "Temperature Setpoint",
        description: "Target temperatur ruangan",
        type: "slider",
        value: 25,
        min: 15,
        max: 40,
        step: 0.5,
        unit: "°C",
      },
      {
        id: "humidity_limit",
        name: "Humidity Limit",
        description: "Batas kelembapan yang diizinkan",
        type: "number",
        value: 70,
        min: 0,
        max: 100,
        step: 1,
        unit: "%",
      },
    ],
  },
  {
    id: "DEV-002",
    name: "CIRCUTOR Power Monitor",
    type: "Power Meter",
    location: "Panel Utama",
    status: "Online",
    controls: [
      {
        id: "capacitor_bank",
        name: "Capacitor Bank",
        description: "Simulasi perintah aktivasi capacitor bank",
        type: "switch",
        value: false,
      },
      {
        id: "power_limit",
        name: "Power Limit",
        description: "Batas daya aktif",
        type: "slider",
        value: 75,
        min: 0,
        max: 100,
        step: 1,
        unit: "%",
      },
      {
        id: "reset_energy",
        name: "Reset Energy Counter",
        description: "Menjalankan perintah reset penghitung energi",
        type: "button",
        value: false,
        commandLabel: "Reset Counter",
      },
    ],
  },
  {
    id: "DEV-003",
    name: "Water Tank Controller",
    type: "Water Controller",
    location: "Water Tank",
    status: "Online",
    controls: [
      {
        id: "pump",
        name: "Water Pump",
        description: "Mengontrol pompa air",
        type: "switch",
        value: false,
      },
      {
        id: "water_target",
        name: "Water Level Target",
        description: "Target ketinggian air",
        type: "slider",
        value: 80,
        min: 0,
        max: 100,
        step: 1,
        unit: "%",
      },
      {
        id: "pump_runtime",
        name: "Pump Runtime",
        description: "Durasi operasi pompa",
        type: "number",
        value: 30,
        min: 1,
        max: 120,
        step: 1,
        unit: "min",
      },
    ],
  },
  {
    id: "DEV-004",
    name: "Motor Controller",
    type: "Motor Control",
    location: "Motor Pump 01",
    status: "Offline",
    controls: [
      {
        id: "motor",
        name: "Motor Power",
        description: "Mengaktifkan atau menonaktifkan motor",
        type: "switch",
        value: false,
      },
      {
        id: "motor_speed",
        name: "Motor Speed",
        description: "Kecepatan motor",
        type: "slider",
        value: 0,
        min: 0,
        max: 100,
        step: 1,
        unit: "%",
      },
    ],
  },
];

export default function ControlPage() {
  const [devices, setDevices] = useState<Device[]>(initialDevices);
  const [selectedId, setSelectedId] = useState(initialDevices[0].id);
  const [lastCommand, setLastCommand] = useState<string | null>(null);
  const [commandStatus, setCommandStatus] = useState<
    "idle" | "success" | "error"
  >("idle");

  const selectedDevice =
    devices.find((device) => device.id === selectedId) ?? devices[0];

  function updateControl(controlId: string, value: boolean | number) {
    setDevices((current) =>
      current.map((device) =>
        device.id !== selectedId
          ? device
          : {
              ...device,
              controls: device.controls.map((control) =>
                control.id === controlId
                  ? { ...control, value }
                  : control
              ),
            }
      )
    );

    const control = selectedDevice.controls.find(
      (item) => item.id === controlId
    );

    setLastCommand(control?.name ?? controlId);
    setCommandStatus("success");
  }

  function executeCommand(control: ControlConfig) {
    setLastCommand(control.name);
    setCommandStatus("success");
  }

  function renderControl(control: ControlConfig) {
    const disabled = selectedDevice.status !== "Online";

    return (
      <div
        key={control.id}
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              {control.name}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {control.description}
            </p>
          </div>

          <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            {control.type}
          </span>
        </div>

        <div className="mt-5">
          {control.type === "switch" && (
            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                updateControl(control.id, !(control.value as boolean))
              }
              className={`flex w-full items-center justify-between rounded-lg border p-3 transition ${
                disabled
                  ? "cursor-not-allowed border-slate-200 bg-slate-100 opacity-50"
                  : control.value
                    ? "border-emerald-200 bg-emerald-50"
                    : "border-slate-200 bg-slate-50 hover:bg-slate-100"
              }`}
            >
              <span className="text-sm font-semibold text-slate-700">
                {control.value ? "ON" : "OFF"}
              </span>

              {control.value ? (
                <ToggleRight
                  size={30}
                  className="text-emerald-600"
                />
              ) : (
                <ToggleLeft
                  size={30}
                  className="text-slate-400"
                />
              )}
            </button>
          )}

          {control.type === "slider" && (
            <div>
              <div className="mb-3 flex items-baseline justify-between">
                <span className="text-xs text-slate-500">
                  Current setting
                </span>
                <span className="text-xl font-bold text-slate-900">
                  {control.value}
                  <span className="ml-1 text-sm font-normal text-slate-500">
                    {control.unit}
                  </span>
                </span>
              </div>

              <input
                type="range"
                disabled={disabled}
                min={control.min ?? 0}
                max={control.max ?? 100}
                step={control.step ?? 1}
                value={control.value as number}
                onChange={(event) =>
                  updateControl(control.id, Number(event.target.value))
                }
                className="w-full accent-indigo-600 disabled:opacity-40"
              />

              <div className="mt-2 flex justify-between text-[11px] text-slate-400">
                <span>
                  {control.min ?? 0} {control.unit}
                </span>
                <span>
                  {control.max ?? 100} {control.unit}
                </span>
              </div>
            </div>
          )}

          {control.type === "number" && (
            <div>
              <label className="mb-2 block text-xs font-medium text-slate-500">
                Set value
              </label>

              <div className="flex items-center gap-3">
                <input
                  type="number"
                  disabled={disabled}
                  min={control.min}
                  max={control.max}
                  step={control.step ?? 1}
                  value={control.value as number}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (value === "") return;
                    updateControl(control.id, Number(value));
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-indigo-500 disabled:bg-slate-100"
                />

                <span className="min-w-10 text-sm text-slate-500">
                  {control.unit}
                </span>
              </div>

              <p className="mt-2 text-[11px] text-slate-400">
                Range: {control.min ?? 0} – {control.max ?? 100} {control.unit}
              </p>
            </div>
          )}

          {control.type === "button" && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => executeCommand(control)}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Send size={15} />
              {control.commandLabel ?? "Execute Command"}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardSidebar />

      <main className="min-h-screen pl-[76px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-6 backdrop-blur">
          <div>
            <h1 className="text-lg font-bold text-slate-900">Device Control</h1>
            <p className="text-xs text-slate-500">
              Manage device actuators and control parameters
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600">
            <Settings2 size={15} />
            Dynamic Configuration
          </div>
        </header>

        <div className="space-y-7 p-6">
          <section className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Total Devices
                </span>
                <Cpu size={18} className="text-indigo-500" />
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {devices.length}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Online Devices
                </span>
                <Wifi size={18} className="text-emerald-500" />
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {devices.filter((device) => device.status === "Online").length}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Configured Controls
                </span>
                <SlidersHorizontal size={18} className="text-violet-500" />
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {devices.reduce(
                  (total, device) => total + device.controls.length,
                  0
                )}
              </p>
            </div>
          </section>

          <section>
            <div className="mb-4">
              <h2 className="text-base font-bold text-slate-900">
                Select Device
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Select a device to access its configured controls
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {devices.map((device) => {
                const active = selectedId === device.id;

                return (
                  <button
                    key={device.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(device.id);
                      setCommandStatus("idle");
                    }}
                    className={`rounded-xl border p-4 text-left transition ${
                      active
                        ? "border-indigo-500 bg-indigo-50/60 ring-1 ring-indigo-500"
                        : "border-slate-200 bg-white hover:border-indigo-300"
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
                        className={`flex items-center gap-1 text-[10px] font-semibold ${
                          device.status === "Online"
                            ? "text-emerald-600"
                            : "text-slate-400"
                        }`}
                      >
                        {device.status === "Online" ? (
                          <Wifi size={12} />
                        ) : (
                          <WifiOff size={12} />
                        )}
                        {device.status}
                      </span>
                    </div>

                    <h3 className="mt-4 truncate text-sm font-bold text-slate-900">
                      {device.name}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      {device.id} · {device.location}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3">
                      <span className="text-xs text-slate-500">
                        {device.controls.length} Controls
                      </span>
                      <span className="text-xs font-semibold text-indigo-600">
                        {device.type}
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
                  <Gauge size={22} />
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

              <span
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                  selectedDevice.status === "Online"
                    ? "bg-emerald-50 text-emerald-600"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {selectedDevice.status}
              </span>
            </div>

            <div className="p-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">
                    Configured Controls
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Controls are generated from device configuration
                  </p>
                </div>

                <span className="text-xs text-slate-400">
                  {selectedDevice.controls.length} parameters
                </span>
              </div>

              {selectedDevice.controls.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center">
                  <SlidersHorizontal
                    size={30}
                    className="mx-auto text-slate-300"
                  />
                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    No controls configured
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Configure control parameters for this device first
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                  {selectedDevice.controls.map(renderControl)}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-5 py-3">
              <span className="flex items-center gap-1.5 text-xs text-slate-500">
                <Activity size={13} />
                Control interface
              </span>

              {commandStatus === "success" && lastCommand && (
                <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                  <CheckCircle2 size={14} />
                  {lastCommand} updated (simulation)
                </span>
              )}

              {selectedDevice.status === "Offline" && (
                <span className="flex items-center gap-1.5 text-xs text-rose-500">
                  <WifiOff size={13} />
                  Device unavailable
                </span>
              )}
            </div>
          </section>

          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <Zap size={18} className="mt-0.5 shrink-0 text-amber-600" />
            <div>
              <p className="text-xs font-bold text-amber-800">
                Simulation Mode
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-700">
                Perubahan kontrol saat ini hanya tersimpan di state browser.
                Belum mengirim perintah ke perangkat fisik atau API. Integrasi
                komunikasi perangkat akan dibuat pada tahap berikutnya.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
