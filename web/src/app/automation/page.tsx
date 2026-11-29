
"use client";

import { useState } from "react";
import DashboardSidebar from "../dashboard-sidebar";
import {
  Plus,
  Workflow,
  Play,
  Pause,
  Clock3,
  Activity,
  Zap,
  Thermometer,
  Droplets,
  Power,
  CalendarClock,
  CheckCircle2,
  XCircle,
  History,
  Settings2,
  Trash2,
  X,
  Save,
  ChevronDown,
} from "lucide-react";

type TriggerType = "device" | "schedule";
type ConditionOperator = ">" | "<" | ">=" | "<=" | "=" | "!=";
type ActionType = "switch" | "setpoint" | "command";

type AutomationRule = {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  triggerType: TriggerType;
  device: string;
  parameter: string;
  operator: ConditionOperator;
  threshold: number;
  unit: string;
  actionType: ActionType;
  actionDevice: string;
  actionParameter: string;
  actionValue: string;
  schedule: string;
  lastExecuted: string;
  executions: number;
  status: "Success" | "Failed" | "Never";
};

type HistoryItem = {
  id: string;
  ruleName: string;
  time: string;
  result: "Success" | "Failed";
  message: string;
};

const initialRules: AutomationRule[] = [
  {
    id: "AUTO-001",
    name: "High Temperature Protection",
    description: "Aktifkan exhaust fan saat temperatur terlalu tinggi",
    enabled: true,
    triggerType: "device",
    device: "DEV-001",
    parameter: "Temperature",
    operator: ">",
    threshold: 30,
    unit: "°C",
    actionType: "switch",
    actionDevice: "DEV-001",
    actionParameter: "Exhaust Fan",
    actionValue: "ON",
    schedule: "",
    lastExecuted: "10:25:32",
    executions: 24,
    status: "Success",
  },
  {
    id: "AUTO-002",
    name: "Low Water Level",
    description: "Aktifkan pompa saat level air berada di bawah batas",
    enabled: true,
    triggerType: "device",
    device: "DEV-003",
    parameter: "Water Level",
    operator: "<",
    threshold: 20,
    unit: "%",
    actionType: "switch",
    actionDevice: "DEV-003",
    actionParameter: "Water Pump",
    actionValue: "ON",
    schedule: "",
    lastExecuted: "09:14:08",
    executions: 12,
    status: "Success",
  },
  {
    id: "AUTO-003",
    name: "Night Shutdown",
    description: "Matikan peralatan sesuai jadwal malam",
    enabled: false,
    triggerType: "schedule",
    device: "",
    parameter: "",
    operator: ">",
    threshold: 0,
    unit: "",
    actionType: "switch",
    actionDevice: "DEV-001",
    actionParameter: "Exhaust Fan",
    actionValue: "OFF",
    schedule: "22:00",
    lastExecuted: "Yesterday, 22:00",
    executions: 8,
    status: "Success",
  },
];

const initialHistory: HistoryItem[] = [
  {
    id: "LOG-001",
    ruleName: "High Temperature Protection",
    time: "10:25:32",
    result: "Success",
    message: "Exhaust Fan switched ON",
  },
  {
    id: "LOG-002",
    ruleName: "Low Water Level",
    time: "09:14:08",
    result: "Success",
    message: "Water Pump switched ON",
  },
  {
    id: "LOG-003",
    ruleName: "High Temperature Protection",
    time: "08:45:21",
    result: "Success",
    message: "Condition evaluated",
  },
  {
    id: "LOG-004",
    ruleName: "Night Shutdown",
    time: "Yesterday, 22:00",
    result: "Failed",
    message: "Device unavailable",
  },
];

const devices = [
  { id: "DEV-001", name: "Environmental Controller" },
  { id: "DEV-002", name: "CIRCUTOR Power Monitor" },
  { id: "DEV-003", name: "Water Tank Controller" },
  { id: "DEV-004", name: "Motor Controller" },
];

const parameters: Record<string, string[]> = {
  "DEV-001": ["Temperature", "Humidity", "Air Quality", "Pressure"],
  "DEV-002": ["Voltage", "Current", "Active Power", "Frequency", "Power Factor"],
  "DEV-003": ["Water Level", "Distance", "Temperature"],
  "DEV-004": ["Temperature", "Vibration"],
};

const actionsByDevice: Record<string, string[]> = {
  "DEV-001": ["Exhaust Fan", "Temperature Setpoint", "Humidity Limit"],
  "DEV-002": ["Capacitor Bank", "Power Limit", "Reset Energy Counter"],
  "DEV-003": ["Water Pump", "Water Level Target", "Pump Runtime"],
  "DEV-004": ["Motor Power", "Motor Speed"],
};

const operators: ConditionOperator[] = [">", "<", ">=", "<=", "=", "!="];

const emptyRule: AutomationRule = {
  id: "",
  name: "",
  description: "",
  enabled: true,
  triggerType: "device",
  device: "DEV-001",
  parameter: "Temperature",
  operator: ">",
  threshold: 30,
  unit: "°C",
  actionType: "switch",
  actionDevice: "DEV-001",
  actionParameter: "Exhaust Fan",
  actionValue: "ON",
  schedule: "22:00",
  lastExecuted: "-",
  executions: 0,
  status: "Never",
};

export default function AutomationPage() {
  const [rules, setRules] = useState<AutomationRule[]>(initialRules);
  const [history, setHistory] = useState<HistoryItem[]>(initialHistory);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AutomationRule>(emptyRule);
  const [activeTab, setActiveTab] = useState<"rules" | "history">("rules");

  const enabledCount = rules.filter((rule) => rule.enabled).length;

  function updateForm<K extends keyof AutomationRule>(
    key: K,
    value: AutomationRule[K]
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function openCreateForm() {
    setEditingId(null);
    setForm({ ...emptyRule });
    setShowForm(true);
  }

  function openEditForm(rule: AutomationRule) {
    setEditingId(rule.id);
    setForm({ ...rule });
    setShowForm(true);
  }

  function saveRule() {
    if (!form.name.trim()) {
      alert("Masukkan nama automation terlebih dahulu.");
      return;
    }

    if (form.triggerType === "device" && !form.parameter) {
      alert("Pilih parameter trigger.");
      return;
    }

    if (!form.actionParameter) {
      alert("Pilih parameter action.");
      return;
    }

    if (editingId) {
      setRules((current) =>
        current.map((rule) =>
          rule.id === editingId ? { ...form, id: editingId } : rule
        )
      );
    } else {
      const newRule: AutomationRule = {
        ...form,
        id: `AUTO-${String(Date.now()).slice(-6)}`,
      };
      setRules((current) => [newRule, ...current]);
    }

    setShowForm(false);
  }

  function toggleRule(id: string) {
    setRules((current) =>
      current.map((rule) =>
        rule.id === id ? { ...rule, enabled: !rule.enabled } : rule
      )
    );
  }

  function deleteRule(id: string) {
    if (!window.confirm("Hapus automation ini?")) return;
    setRules((current) => current.filter((rule) => rule.id !== id));
  }

  function runRule(rule: AutomationRule) {
    const now = new Date().toLocaleTimeString("id-ID");
    const updatedRule = {
      ...rule,
      lastExecuted: now,
      executions: rule.executions + 1,
      status: "Success" as const,
    };

    setRules((current) =>
      current.map((item) => (item.id === rule.id ? updatedRule : item))
    );

    setHistory((current) => [
      {
        id: `LOG-${Date.now()}`,
        ruleName: rule.name,
        time: now,
        result: "Success",
        message: "Simulation executed successfully",
      },
      ...current,
    ]);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardSidebar />

      <main className="min-h-screen pl-[76px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-6 backdrop-blur">
          <div>
            <h1 className="text-lg font-bold text-slate-900">Automation</h1>
            <p className="text-xs text-slate-500">
              Configure rules and automated device actions
            </p>
          </div>

          <button
            onClick={openCreateForm}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus size={16} />
            Create Rule
          </button>
        </header>

        <div className="space-y-6 p-6">
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Total Rules</span>
                <Workflow size={18} className="text-indigo-500" />
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {rules.length}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Active Rules</span>
                <Play size={18} className="text-emerald-500" />
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {enabledCount}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Total Executions</span>
                <Activity size={18} className="text-violet-500" />
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {rules.reduce((total, rule) => total + rule.executions, 0)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Execution Logs</span>
                <History size={18} className="text-orange-500" />
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {history.length}
              </p>
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
              <div>
                <h2 className="font-bold text-slate-900">
                  Automation Management
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Manage your device automation rules
                </p>
              </div>

              <div className="flex rounded-lg bg-slate-100 p-1">
                <button
                  onClick={() => setActiveTab("rules")}
                  className={`rounded-md px-4 py-2 text-xs font-semibold ${
                    activeTab === "rules"
                      ? "bg-white text-indigo-600 shadow-sm"
                      : "text-slate-500"
                  }`}
                >
                  Rules
                </button>
                <button
                  onClick={() => setActiveTab("history")}
                  className={`rounded-md px-4 py-2 text-xs font-semibold ${
                    activeTab === "history"
                      ? "bg-white text-indigo-600 shadow-sm"
                      : "text-slate-500"
                  }`}
                >
                  Execution History
                </button>
              </div>
            </div>

            {activeTab === "rules" ? (
              <div className="divide-y divide-slate-100">
                {rules.length === 0 ? (
                  <div className="py-14 text-center">
                    <Workflow
                      size={32}
                      className="mx-auto text-slate-300"
                    />
                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      No automation rules
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Create your first automation rule
                    </p>
                  </div>
                ) : (
                  rules.map((rule) => (
                    <div
                      key={rule.id}
                      className="p-5 transition hover:bg-slate-50/70"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex min-w-0 items-start gap-3">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                              rule.enabled
                                ? "bg-indigo-50 text-indigo-600"
                                : "bg-slate-100 text-slate-400"
                            }`}
                          >
                            <Workflow size={20} />
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-bold text-slate-900">
                                {rule.name}
                              </h3>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  rule.enabled
                                    ? "bg-emerald-50 text-emerald-600"
                                    : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                {rule.enabled ? "Enabled" : "Disabled"}
                              </span>
                            </div>

                            <p className="mt-1 text-xs text-slate-500">
                              {rule.description}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {rule.id}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => runRule(rule)}
                            disabled={!rule.enabled}
                            title="Run simulation"
                            className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-40"
                          >
                            <Play size={15} />
                          </button>
                          <button
                            onClick={() => openEditForm(rule)}
                            title="Edit rule"
                            className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100"
                          >
                            <Settings2 size={15} />
                          </button>
                          <button
                            onClick={() => deleteRule(rule.id)}
                            title="Delete rule"
                            className="rounded-lg border border-slate-200 p-2 text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 size={15} />
                          </button>
                          <button
                            onClick={() => toggleRule(rule.id)}
                            title={rule.enabled ? "Disable" : "Enable"}
                            className={`rounded-lg p-2 ${
                              rule.enabled
                                ? "bg-emerald-50 text-emerald-600"
                                : "bg-slate-100 text-slate-400"
                            }`}
                          >
                            {rule.enabled ? (
                              <Play size={15} />
                            ) : (
                              <Pause size={15} />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="mt-5 grid gap-3 md:grid-cols-[1fr_auto_1fr]">
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                            {rule.triggerType === "schedule" ? (
                              <CalendarClock size={14} />
                            ) : (
                              <Thermometer size={14} />
                            )}
                            TRIGGER
                          </div>
                          <p className="mt-2 text-sm font-semibold text-slate-800">
                            {rule.triggerType === "schedule"
                              ? `Schedule at ${rule.schedule}`
                              : `${rule.device} · ${rule.parameter}`}
                          </p>
                          {rule.triggerType === "device" && (
                            <p className="mt-1 text-xs text-slate-500">
                              Value {rule.operator} {rule.threshold}{" "}
                              {rule.unit}
                            </p>
                          )}
                        </div>

                        <div className="hidden items-center justify-center md:flex">
                          <Zap size={18} className="text-indigo-400" />
                        </div>

                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                            <Power size={14} />
                            ACTION
                          </div>
                          <p className="mt-2 text-sm font-semibold text-slate-800">
                            {rule.actionDevice} · {rule.actionParameter}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Value: {rule.actionValue}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <Clock3 size={13} />
                          Last execution: {rule.lastExecuted}
                        </span>
                        <span>{rule.executions} executions</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-5"
                  >
                    <div className="flex items-center gap-3">
                      {item.result === "Success" ? (
                        <CheckCircle2
                          size={19}
                          className="text-emerald-500"
                        />
                      ) : (
                        <XCircle size={19} className="text-rose-500" />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {item.ruleName}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.message}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-xs font-medium text-slate-600">
                        {item.time}
                      </p>
                      <p
                        className={`mt-1 text-[10px] font-semibold ${
                          item.result === "Success"
                            ? "text-emerald-600"
                            : "text-rose-500"
                        }`}
                      >
                        {item.result}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <Zap size={18} className="mt-0.5 shrink-0 text-amber-600" />
            <div>
              <p className="text-xs font-bold text-amber-800">
                Simulation Mode
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-700">
                Automation rules, manual execution, and history are currently
                simulated in browser state. Rules do not yet run automatically
                and no command is sent to physical devices.
              </p>
            </div>
          </div>
        </div>
      </main>

      {showForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 p-5">
              <div>
                <h2 className="font-bold text-slate-900">
                  {editingId ? "Edit Automation Rule" : "Create Automation Rule"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Configure trigger, condition, and action
                </p>
              </div>

              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="max-h-[70vh] space-y-5 overflow-y-auto p-5">
              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-600">
                  Rule Name
                </label>
                <input
                  value={form.name}
                  onChange={(event) => updateForm("name", event.target.value)}
                  placeholder="Example: High Temperature Protection"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-600">
                  Description
                </label>
                <input
                  value={form.description}
                  onChange={(event) =>
                    updateForm("description", event.target.value)
                  }
                  placeholder="Describe what this rule does"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <div className="mb-4 flex items-center gap-2">
                  <Activity size={17} className="text-indigo-600" />
                  <h3 className="text-sm font-bold text-slate-800">
                    Trigger Configuration
                  </h3>
                </div>

                <label className="mb-2 block text-xs font-medium text-slate-500">
                  Trigger Type
                </label>
                <select
                  value={form.triggerType}
                  onChange={(event) =>
                    updateForm(
                      "triggerType",
                      event.target.value as TriggerType
                    )
                  }
                  className="mb-4 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                >
                  <option value="device">Device Parameter</option>
                  <option value="schedule">Time Schedule</option>
                </select>

                {form.triggerType === "device" ? (
                  <>
                    <label className="mb-2 block text-xs font-medium text-slate-500">
                      Source Device
                    </label>
                    <select
                      value={form.device}
                      onChange={(event) => {
                        const deviceId = event.target.value;
                        updateForm("device", deviceId);
                        updateForm("parameter", parameters[deviceId][0]);
                      }}
                      className="mb-4 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                    >
                      {devices.map((device) => (
                        <option key={device.id} value={device.id}>
                          {device.id} - {device.name}
                        </option>
                      ))}
                    </select>

                    <label className="mb-2 block text-xs font-medium text-slate-500">
                      Parameter
                    </label>
                    <select
                      value={form.parameter}
                      onChange={(event) =>
                        updateForm("parameter", event.target.value)
                      }
                      className="mb-4 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                    >
                      {(parameters[form.device] ?? []).map((parameter) => (
                        <option key={parameter} value={parameter}>
                          {parameter}
                        </option>
                      ))}
                    </select>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-2 block text-xs font-medium text-slate-500">
                          Operator
                        </label>
                        <select
                          value={form.operator}
                          onChange={(event) =>
                            updateForm(
                              "operator",
                              event.target.value as ConditionOperator
                            )
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                        >
                          {operators.map((operator) => (
                            <option key={operator} value={operator}>
                              {operator}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-2 block text-xs font-medium text-slate-500">
                          Threshold
                        </label>
                        <input
                          type="number"
                          value={form.threshold}
                          onChange={(event) =>
                            updateForm(
                              "threshold",
                              Number(event.target.value)
                            )
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <label className="mb-2 block text-xs font-medium text-slate-500">
                      Execution Time
                    </label>
                    <input
                      type="time"
                      value={form.schedule}
                      onChange={(event) =>
                        updateForm("schedule", event.target.value)
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                    />
                  </>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <div className="mb-4 flex items-center gap-2">
                  <Zap size={17} className="text-orange-500" />
                  <h3 className="text-sm font-bold text-slate-800">
                    Action Configuration
                  </h3>
                </div>

                <label className="mb-2 block text-xs font-medium text-slate-500">
                  Target Device
                </label>
                <select
                  value={form.actionDevice}
                  onChange={(event) => {
                    const deviceId = event.target.value;
                    updateForm("actionDevice", deviceId);
                    updateForm(
                      "actionParameter",
                      actionsByDevice[deviceId][0]
                    );
                  }}
                  className="mb-4 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                >
                  {devices.map((device) => (
                    <option key={device.id} value={device.id}>
                      {device.id} - {device.name}
                    </option>
                  ))}
                </select>

                <label className="mb-2 block text-xs font-medium text-slate-500">
                  Target Parameter
                </label>
                <select
                  value={form.actionParameter}
                  onChange={(event) =>
                    updateForm("actionParameter", event.target.value)
                  }
                  className="mb-4 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                >
                  {(actionsByDevice[form.actionDevice] ?? []).map(
                    (parameter) => (
                      <option key={parameter} value={parameter}>
                        {parameter}
                      </option>
                    )
                  )}
                </select>

                <label className="mb-2 block text-xs font-medium text-slate-500">
                  Action Type
                </label>
                <select
                  value={form.actionType}
                  onChange={(event) =>
                    updateForm(
                      "actionType",
                      event.target.value as ActionType
                    )
                  }
                  className="mb-4 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                >
                  <option value="switch">Switch ON/OFF</option>
                  <option value="setpoint">Set Value</option>
                  <option value="command">Execute Command</option>
                </select>

                <label className="mb-2 block text-xs font-medium text-slate-500">
                  Action Value
                </label>
                {form.actionType === "switch" ? (
                  <select
                    value={form.actionValue}
                    onChange={(event) =>
                      updateForm("actionValue", event.target.value)
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                  >
                    <option value="ON">ON</option>
                    <option value="OFF">OFF</option>
                  </select>
                ) : (
                  <input
                    value={form.actionValue}
                    onChange={(event) =>
                      updateForm("actionValue", event.target.value)
                    }
                    placeholder={
                      form.actionType === "setpoint"
                        ? "Enter target value"
                        : "Enter command"
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
                  />
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 p-5">
              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                onClick={saveRule}
                className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Save size={15} />
                Save Rule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
