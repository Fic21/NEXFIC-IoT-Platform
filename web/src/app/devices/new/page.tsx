
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Wifi,
} from "lucide-react";

type Protocol = "rest" | "http_push" | "mqtt" | "modbus";
type AuthType = "none" | "basic" | "bearer" | "api_key" | "login_session";
type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
type DataType = "string" | "number" | "integer" | "boolean" | "json";

type Endpoint = {
  name: string;
  method: HttpMethod;
  path: string;
  pollingIntervalMs: number;
  enabled: boolean;
  responseFormat: "json" | "text" | "xml";
  responsePath: string;
};

type Parameter = {
  code: string;
  name: string;
  dataType: DataType;
  unit: string;
  description: string;
  endpointName: string;
  externalKey: string;
  jsonPath: string;
  valueTransform: string;
  priority: number;
  isPrimary: boolean;
};

type TestResult = {
  success: boolean;
  message: string;
  error?: string;
  httpStatus?: number;
  endpoint?: string;
};

const stages = [
  "Device Information",
  "Connection Setup",
  "Protocol Configuration",
  "Authentication & Security",
  "Data Mapping",
  "Connection Test",
  "Review & Save",
];

const initialEndpoint: Endpoint = {
  name: "Device Data",
  method: "GET",
  path: "/api/v1/device-measures",
  pollingIntervalMs: 5000,
  enabled: true,
  responseFormat: "json",
  responsePath: "",
};

const initialParameter: Parameter = {
  code: "",
  name: "",
  dataType: "number",
  unit: "",
  description: "",
  endpointName: "Device Data",
  externalKey: "",
  jsonPath: "",
  valueTransform: "",
  priority: 1,
  isPrimary: true,
};

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
  help,
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  help?: string;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-slate-700">
        {label} {required && <span className="text-red-500">*</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
      {help && <span className="block text-xs text-slate-500">{help}</span>}
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  help,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { label: string; value: string }[];
  help?: string;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {help && <span className="block text-xs text-slate-500">{help}</span>}
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  rows = 3,
  help,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  help?: string;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={rows}
        className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
      {help && <span className="block text-xs text-slate-500">{help}</span>}
    </label>
  );
}

export default function NewDevicePage() {
  const router = useRouter();

  const [stage, setStage] = useState(0);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ID diperoleh otomatis dari POST /api/devices.
  const [savedDeviceId, setSavedDeviceId] = useState("");

  const [testResult, setTestResult] = useState<TestResult | null>(null);

  // Protocol selection. REST API Pull keeps the original configuration and payload.
  const [protocol, setProtocol] = useState<Protocol>("rest");
  const [pushConfig, setPushConfig] = useState({
    ingestPath: "/api/v1/ingest",
    transport: "https",
    intervalMs: 5000,
    authMethod: "bearer",
    payloadFormat: "json",
  });
  const [mqttConfig, setMqttConfig] = useState({
    brokerUrl: "mqtt://broker.example.com",
    port: 1883,
    clientId: "nexfic-device",
    topic: "devices/{deviceKey}/telemetry",
    qos: 1,
    keepAliveSeconds: 60,
    cleanSession: true,
    tls: false,
    username: "",
    password: "",
  });
  const [modbusConfig, setModbusConfig] = useState({
    mode: "tcp" as "tcp" | "rtu",
    host: "",
    port: 502,
    unitId: 1,
    baudRate: 9600,
    parity: "none",
    stopBits: 1,
    timeoutMs: 3000,
    byteOrder: "ABCD",
    registerStart: 0,
    registerCount: 10,
    functionCode: "03",
  });

  const [device, setDevice] = useState({
    deviceKey: "",
    name: "",
    deviceType: "energy_meter",
    manufacturer: "",
    model: "",
    location: "",
    description: "",
  });

  const [connection, setConnection] = useState({
    name: "Primary REST Connection",
    baseUrl: "",
    timeoutMs: 10000,
    verifyTls: true,
    authType: "none" as AuthType,
  });

  const [endpoints, setEndpoints] = useState<Endpoint[]>([
    { ...initialEndpoint },
  ]);

  const [auth, setAuth] = useState({
    username: "",
    password: "",
    token: "",
    apiKey: "",
    apiKeyHeader: "X-API-Key",
    loginUrl: "",
    loginMethod: "POST" as "GET" | "POST",
    usernameField: "username",
    passwordField: "password",
    tokenJsonPath: "token",
    tokenHeaderName: "Authorization",
  });

  const [parameters, setParameters] = useState<Parameter[]>([]);

  function updateDevice<K extends keyof typeof device>(
    key: K,
    value: (typeof device)[K],
  ) {
    setDevice((current) => ({ ...current, [key]: value }));
  }

  function updatePush<K extends keyof typeof pushConfig>(key: K, value: (typeof pushConfig)[K]) {
    setPushConfig((current) => ({ ...current, [key]: value }));
  }

  function updateMqtt<K extends keyof typeof mqttConfig>(key: K, value: (typeof mqttConfig)[K]) {
    setMqttConfig((current) => ({ ...current, [key]: value }));
  }

  function updateModbus<K extends keyof typeof modbusConfig>(key: K, value: (typeof modbusConfig)[K]) {
    setModbusConfig((current) => ({ ...current, [key]: value }));
  }

  function updateConnection<K extends keyof typeof connection>(
    key: K,
    value: (typeof connection)[K],
  ) {
    setConnection((current) => ({ ...current, [key]: value }));
  }

  function updateAuth<K extends keyof typeof auth>(
    key: K,
    value: (typeof auth)[K],
  ) {
    setAuth((current) => ({ ...current, [key]: value }));
  }

  function updateEndpoint(
    index: number,
    key: keyof Endpoint,
    value: string | number | boolean,
  ) {
    setEndpoints((current) =>
      current.map((endpoint, endpointIndex) =>
        endpointIndex === index
          ? { ...endpoint, [key]: value }
          : endpoint,
      ),
    );
  }

  function addEndpoint() {
    setEndpoints((current) => [
      ...current,
      {
        ...initialEndpoint,
        name: `Endpoint ${current.length + 1}`,
      },
    ]);
  }

  function removeEndpoint(index: number) {
    setEndpoints((current) =>
      current.length > 1
        ? current.filter((_, endpointIndex) => endpointIndex !== index)
        : current,
    );
  }

  function updateParameter(
    index: number,
    key: keyof Parameter,
    value: string | number | boolean,
  ) {
    setParameters((current) =>
      current.map((parameter, parameterIndex) =>
        parameterIndex === index
          ? { ...parameter, [key]: value }
          : parameter,
      ),
    );
  }

  function addParameter() {
    setParameters((current) => [
      ...current,
      {
        ...initialParameter,
        endpointName: endpoints[0]?.name || "Device Data",
      },
    ]);
  }

  function removeParameter(index: number) {
    setParameters((current) =>
      current.filter((_, parameterIndex) => parameterIndex !== index),
    );
  }

  function validateStage(targetStage = stage): string | null {
    // Non-REST protocols are configuration previews until their backend adapters exist.
    if (protocol !== "rest") {
      if (targetStage === 0) {
        if (!device.deviceKey.trim()) return "Device Key wajib diisi.";
        if (!device.name.trim()) return "Device Name wajib diisi.";
      }
      if (targetStage === 1) {
        if (protocol === "http_push" && (!pushConfig.ingestPath.startsWith("/") || pushConfig.intervalMs < 1000)) return "Periksa ingest path dan interval HTTP Push (minimal 1000 ms).";
        if (protocol === "mqtt") {
          if (!mqttConfig.brokerUrl.trim() || !mqttConfig.clientId.trim() || !mqttConfig.topic.trim()) return "Broker URL, Client ID, dan Topic MQTT wajib diisi.";
          if (mqttConfig.port < 1 || mqttConfig.port > 65535) return "Port MQTT tidak valid.";
        }
        if (protocol === "modbus") {
          if (modbusConfig.mode === "tcp" && !modbusConfig.host.trim()) return "Host/IP Modbus TCP wajib diisi.";
          if (modbusConfig.port < 1 || modbusConfig.port > 65535) return "Port Modbus tidak valid.";
          if (modbusConfig.unitId < 0 || modbusConfig.unitId > 247) return "Unit ID harus 0–247.";
          if (modbusConfig.registerCount < 1 || modbusConfig.registerCount > 125) return "Register count harus 1–125.";
        }
      }
      return null;
    }
    if (targetStage === 0) {
      if (!device.deviceKey.trim()) return "Device Key wajib diisi.";
      if (!device.name.trim()) return "Device Name wajib diisi.";
      if (!device.deviceType.trim()) return "Device Type wajib diisi.";
    }

    if (targetStage === 1) {
      if (!connection.name.trim()) return "Connection Name wajib diisi.";
      if (!connection.baseUrl.trim()) return "Base URL wajib diisi.";

      try {
        const url = new URL(connection.baseUrl);

        if (
          !["http:", "https:"].includes(url.protocol) ||
          url.username ||
          url.password ||
          url.search ||
          url.hash
        ) {
          return "Base URL harus berupa URL HTTP/HTTPS yang valid.";
        }
      } catch {
        return "Format Base URL tidak valid.";
      }

      if (
        !Number.isFinite(connection.timeoutMs) ||
        connection.timeoutMs < 1000 ||
        connection.timeoutMs > 120000
      ) {
        return "Timeout harus antara 1000 sampai 120000 ms.";
      }
    }

    if (targetStage === 2) {
      if (endpoints.length === 0) {
        return "Tambahkan minimal satu endpoint.";
      }

      for (const endpoint of endpoints) {
        if (!endpoint.name.trim()) return "Nama endpoint wajib diisi.";
        if (!endpoint.path.trim()) return "Path endpoint wajib diisi.";

        if (
          !endpoint.path.startsWith("/") ||
          endpoint.path.startsWith("//") ||
          endpoint.path.includes("://")
        ) {
          return `Path endpoint "${endpoint.name}" harus diawali satu tanda / dan tidak boleh berupa URL lengkap.`;
        }

        if (
          !Number.isFinite(endpoint.pollingIntervalMs) ||
          endpoint.pollingIntervalMs < 1000
        ) {
          return "Interval polling minimal 1000 ms.";
        }
      }

      const endpointNames = endpoints.map((endpoint) =>
        endpoint.name.trim().toLowerCase(),
      );

      if (new Set(endpointNames).size !== endpointNames.length) {
        return "Nama setiap endpoint harus unik.";
      }

      if (!endpoints.some((endpoint) => endpoint.enabled)) {
        return "Aktifkan minimal satu endpoint.";
      }
    }

    if (targetStage === 3) {
      if (
        connection.authType === "basic" &&
        (!auth.username.trim() || !auth.password)
      ) {
        return "Username dan password Basic Authentication wajib diisi.";
      }

      if (connection.authType === "bearer" && !auth.token.trim()) {
        return "Bearer token wajib diisi.";
      }

      if (
        connection.authType === "api_key" &&
        (!auth.apiKey.trim() || !auth.apiKeyHeader.trim())
      ) {
        return "API Key dan nama header wajib diisi.";
      }

      if (
        connection.authType === "login_session" &&
        (!auth.loginUrl.trim() ||
          !auth.username.trim() ||
          !auth.password ||
          !auth.usernameField.trim() ||
          !auth.passwordField.trim())
      ) {
        return "Lengkapi URL login, username, password, dan nama field login.";
      }

      if (connection.authType === "login_session") {
        try {
          const base = new URL(connection.baseUrl);
          const login = new URL(auth.loginUrl, `${base.origin}/`);

          if (
            login.origin !== base.origin ||
            !["http:", "https:"].includes(login.protocol)
          ) {
            return "Login URL harus menggunakan origin yang sama dengan Base URL.";
          }
        } catch {
          return "Format Login URL tidak valid.";
        }
      }
    }

    if (targetStage === 4) {
      for (const parameter of parameters) {
        if (!parameter.code.trim()) return "Parameter Code wajib diisi.";
        if (!parameter.name.trim()) return "Parameter Name wajib diisi.";

        if (!parameter.jsonPath.trim()) {
          return `JSON Path untuk "${parameter.name || parameter.code}" wajib diisi.`;
        }

        if (
          !endpoints.some(
            (endpoint) =>
              endpoint.name === parameter.endpointName && endpoint.enabled,
          )
        ) {
          return `Endpoint aktif untuk parameter "${parameter.name}" tidak ditemukan.`;
        }
      }

      const codes = parameters.map((parameter) =>
        parameter.code.trim().toLowerCase(),
      );

      if (new Set(codes).size !== codes.length) {
        return "Setiap Parameter Code harus unik.";
      }
    }

    return null;
  }

  function nextStage() {
    const validation = validateStage();

    if (validation) {
      setError(validation);
      return;
    }

    setError("");
    setSuccess("");
    setStage((current) => Math.min(current + 1, stages.length - 1));
  }

  function previousStage() {
    if (savedDeviceId || saving || testing) return;

    setError("");
    setSuccess("");
    setStage((current) => Math.max(current - 1, 0));
  }

  function buildCredentials(): Record<string, unknown> | undefined {
    switch (connection.authType) {
      case "basic":
        return {
          username: auth.username,
          password: auth.password,
        };

      case "bearer":
        return {
          token: auth.token,
        };

      case "api_key":
        return {
          key: auth.apiKey,
          headerName: auth.apiKeyHeader,
        };

      case "login_session":
        return {
          loginUrl: auth.loginUrl,
          method: auth.loginMethod,
          username: auth.username,
          password: auth.password,
          usernameField: auth.usernameField,
          passwordField: auth.passwordField,
          tokenJsonPath: auth.tokenJsonPath,
          tokenHeaderName: auth.tokenHeaderName,
        };

      default:
        return undefined;
    }
  }

  function buildPayload() {
    return {
      device: {
        deviceKey: device.deviceKey.trim(),
        name: device.name.trim(),
        deviceType: device.deviceType,
        manufacturer: device.manufacturer.trim() || undefined,
        model: device.model.trim() || undefined,
        location: device.location.trim() || undefined,
        description: device.description.trim() || undefined,
      },
      connection: {
        name: connection.name.trim(),
        baseUrl: connection.baseUrl.trim().replace(/\/+$/, ""),
        timeoutMs: Number(connection.timeoutMs),
        verifyTls: connection.verifyTls,
        authType: connection.authType,
        credentials: buildCredentials(),
        endpoints: endpoints.map((endpoint) => ({
          name: endpoint.name.trim(),
          method: endpoint.method,
          path: endpoint.path.trim(),
          pollingIntervalMs: Number(endpoint.pollingIntervalMs),
          enabled: endpoint.enabled,
          responseFormat: endpoint.responseFormat,
          responsePath: endpoint.responsePath.trim() || undefined,
        })),
      },
      parameters: parameters.map((parameter) => ({
        code: parameter.code.trim(),
        name: parameter.name.trim(),
        dataType: parameter.dataType,
        unit: parameter.unit.trim() || undefined,
        description: parameter.description.trim() || undefined,
        endpointName: parameter.endpointName,
        externalKey: parameter.externalKey.trim() || undefined,
        jsonPath: parameter.jsonPath.trim(),
        valueTransform: parameter.valueTransform.trim() || undefined,
        priority: Number(parameter.priority),
        isPrimary: parameter.isPrimary,
      })),
    };
  }

  async function testConnection(deviceId: string) {
    if (protocol !== "rest") {
      setError("Connection test untuk protokol ini belum tersedia di backend.");
      return;
    }
    setTesting(true);
    setError("");
    setSuccess("");
    setTestResult(null);

    try {
      const response = await fetch(
        `/api/devices/${encodeURIComponent(deviceId)}/test-connection`,
        {
          method: "POST",
          cache: "no-store",
        },
      );

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        const message =
          result?.message ||
          `Pengujian koneksi gagal. HTTP ${response.status}`;

        setTestResult({
          success: false,
          message,
          error: result?.error,
        });

        setError(message);
        return;
      }

      setTestResult({
        success: true,
        message: result.message || "Koneksi berhasil.",
        httpStatus: result.data?.httpStatus,
        endpoint: result.data?.endpoint,
      });

      setSuccess("Koneksi perangkat berhasil diuji.");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Gagal menghubungi endpoint pengujian.";

      setTestResult({
        success: false,
        message,
      });

      setError(message);
    } finally {
      setTesting(false);
    }
  }

  async function saveAndTestDevice() {
    if (protocol !== "rest") {
      setError(`${protocol.toUpperCase()} belum didukung oleh API penyimpanan saat ini. Konfigurasi wizard dapat ditinjau, tetapi belum bisa disimpan atau diuji.`);
      return;
    }
    // Jika perangkat sudah tersimpan, cukup ulangi pengujian.
    if (savedDeviceId) {
      await testConnection(savedDeviceId);
      return;
    }

    // Validasi semua tahap konfigurasi.
    for (let index = 0; index <= 4; index++) {
      const validation = validateStage(index);

      if (validation) {
        setStage(index);
        setError(validation);
        return;
      }
    }

    const confirmed = window.confirm(
      "Simpan konfigurasi perangkat ini ke database?\n\n" +
        "Setelah tersimpan, sistem akan langsung menguji koneksi perangkat.",
    );

    if (!confirmed) {
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");
    setTestResult(null);

    try {
      const response = await fetch("/api/devices", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildPayload()),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          result?.error ||
            result?.message ||
            `Gagal menyimpan perangkat. HTTP ${response.status}`,
        );
      }

      const deviceId = result?.data?.deviceId;

      if (typeof deviceId !== "string" || !deviceId) {
        throw new Error(
          "Perangkat mungkin sudah tersimpan, tetapi API tidak memberikan deviceId. Periksa daftar perangkat sebelum mencoba menyimpan ulang.",
        );
      }

      // Simpan ID dari server, bukan meminta pengguna memasukkannya.
      setSavedDeviceId(deviceId);
      setSuccess("Perangkat berhasil disimpan. Menguji koneksi...");
      setStage(6);

      // Pengujian memakai ID yang baru saja diterima.
      await testConnection(deviceId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan perangkat.",
      );
    } finally {
      setSaving(false);
    }
  }

  function finishWizard() {
    if (!savedDeviceId) return;

    router.push("/devices");
    router.refresh();
  }

  const progress = ((stage + 1) / stages.length) * 100;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 md:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/devices"
              className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 transition hover:text-slate-900"
            >
              <ArrowLeft size={16} />
              Back to Devices
            </Link>

            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Add New Device
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Register a device and configure its first connection.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
            <span className="font-medium text-slate-900">
              Step {stage + 1}
            </span>
            <span className="mx-1">/</span>
            {stages.length}
          </div>
        </div>

        <div className="mb-6 h-2 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-blue-600 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="mb-6 grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-7">
          {stages.map((item, index) => {
            const active = index === stage;
            const completed = index < stage;

            return (
              <button
                key={item}
                type="button"
                onClick={() => {
                  if (index < stage && !savedDeviceId && !saving && !testing) {
                    setError("");
                    setStage(index);
                  }
                }}
                disabled={index > stage || Boolean(savedDeviceId)}
                className={`flex min-h-16 items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                  active
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : completed
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-white text-slate-400"
                } ${
                  index < stage && !savedDeviceId
                    ? "cursor-pointer"
                    : "cursor-default"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    active
                      ? "bg-blue-600 text-white"
                      : completed
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {completed ? <Check size={14} /> : index + 1}
                </span>
                <span className="font-medium leading-tight">{item}</span>
              </button>
            );
          })}
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-5 md:px-8">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">
              Step {stage + 1} of {stages.length}
            </p>

            <h2 className="mt-1 text-xl font-semibold text-slate-900">
              {stages[stage]}
            </h2>
          </div>

          <div className="space-y-6 px-5 py-6 md:px-8">
            {stage === 0 && (
              <div className="grid gap-5 md:grid-cols-2">
                <Field
                  label="Device Key"
                  value={device.deviceKey}
                  onChange={(value) => updateDevice("deviceKey", value)}
                  placeholder="e.g. CIRCUTOR-C6-001"
                  required
                  help="Unique identifier. Use letters, numbers, hyphens, or underscores."
                />

                <Field
                  label="Device Name"
                  value={device.name}
                  onChange={(value) => updateDevice("name", value)}
                  placeholder="e.g. Main Energy Meter"
                  required
                />

                <SelectField
                  label="Device Type"
                  value={device.deviceType}
                  onChange={(value) => updateDevice("deviceType", value)}
                  options={[
                    { label: "Energy Meter", value: "energy_meter" },
                    { label: "PLC", value: "plc" },
                    { label: "Sensor", value: "sensor" },
                    { label: "Gateway", value: "gateway" },
                    { label: "Controller", value: "controller" },
                    { label: "Other", value: "other" },
                  ]}
                />

                <Field
                  label="Manufacturer"
                  value={device.manufacturer}
                  onChange={(value) => updateDevice("manufacturer", value)}
                  placeholder="e.g. CIRCUTOR"
                />

                <Field
                  label="Model"
                  value={device.model}
                  onChange={(value) => updateDevice("model", value)}
                  placeholder="e.g. C6"
                />

                <Field
                  label="Location"
                  value={device.location}
                  onChange={(value) => updateDevice("location", value)}
                  placeholder="e.g. Electrical Panel Room"
                />

                <div className="md:col-span-2">
                  <TextAreaField
                    label="Description"
                    value={device.description}
                    onChange={(value) => updateDevice("description", value)}
                    placeholder="Describe the device and its purpose..."
                  />
                </div>
              </div>
            )}

            {stage === 1 && (
              <div className="grid gap-5 md:grid-cols-2">
                <Field
                  label="Connection Name"
                  value={connection.name}
                  onChange={(value) => updateConnection("name", value)}
                  placeholder="Primary Connection"
                  required
                />

                <SelectField
                  label="Protocol"
                  value={protocol}
                  onChange={(value) => {
                    const next = value as Protocol;
                    setProtocol(next);
                    updateConnection("name", next === "rest" ? "Primary REST Connection" : next === "http_push" ? "Primary HTTP Push Connection" : next === "mqtt" ? "Primary MQTT Connection" : "Primary Modbus Connection");
                    setError("");
                    setSuccess("");
                  }}
                  options={[
                    { label: "REST API Pull", value: "rest" },
                    { label: "HTTP Push", value: "http_push" },
                    { label: "MQTT", value: "mqtt" },
                    { label: "Modbus TCP / RTU", value: "modbus" },
                  ]}
                  help="Pilih cara komunikasi perangkat dengan NEXFIC. REST API Pull tetap menggunakan alur konfigurasi lama."
                />

                {protocol === "rest" && (
                  <>
                <div className="md:col-span-2">
                  <Field
                    label="Base URL"
                    value={connection.baseUrl}
                    onChange={(value) => updateConnection("baseUrl", value)}
                    placeholder="http://192.168.0.108"
                    required
                    help="Example: http://192.168.0.108 or https://device.example.com"
                  />
                </div>

                <Field
                  label="Request Timeout (ms)"
                  type="number"
                  value={connection.timeoutMs}
                  onChange={(value) =>
                    updateConnection("timeoutMs", Number(value))
                  }
                  placeholder="10000"
                />

                <div className="flex items-center">
                  <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={connection.verifyTls}
                      onChange={(event) =>
                        updateConnection("verifyTls", event.target.checked)
                      }
                      className="h-4 w-4 accent-blue-600"
                    />

                    <span>
                      <span className="block text-sm font-medium text-slate-800">
                        Verify TLS Certificate
                      </span>
                      <span className="block text-xs text-slate-500">
                        Validate the server certificate for HTTPS connections.
                      </span>
                    </span>
                  </label>
                </div>
                  </>
                )}

                {protocol === "http_push" && (
                  <div className="md:col-span-2 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div>
                      <h3 className="font-semibold text-slate-900">HTTP Push Receiver</h3>
                      <p className="mt-1 text-sm text-slate-600">Perangkat atau gateway mengirim data ke NEXFIC menggunakan HTTP POST. NEXFIC tidak melakukan polling ke perangkat.</p>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <Field label="Ingest Path" value={pushConfig.ingestPath} onChange={(v) => updatePush("ingestPath", v)} placeholder="/api/v1/ingest" required />
                      <SelectField label="Transport" value={pushConfig.transport} onChange={(v) => updatePush("transport", v)} options={[{label:"HTTPS (recommended)",value:"https"},{label:"HTTP (local testing)",value:"http"}]} />
                      <Field label="Send Interval (ms)" type="number" value={pushConfig.intervalMs} onChange={(v) => updatePush("intervalMs", Number(v))} />
                      <SelectField label="Payload Format" value={pushConfig.payloadFormat} onChange={(v) => updatePush("payloadFormat", v)} options={[{label:"JSON",value:"json"}]} />
                      <SelectField label="Authentication" value={pushConfig.authMethod} onChange={(v) => updatePush("authMethod", v)} options={[{label:"Bearer API Key",value:"bearer"},{label:"X-API-Key Header",value:"api_key"}]} />
                    </div>
                    <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">NEXFIC akan menyediakan API Key dan spesifikasi payload setelah endpoint HTTP Push diimplementasikan. Jangan gunakan Device Key sebagai API Key.</div>
                  </div>
                )}

                {protocol === "mqtt" && (
                  <div className="md:col-span-2 space-y-4 rounded-xl border border-slate-200 p-4">
                    <div><h3 className="font-semibold text-slate-900">MQTT Broker Configuration</h3><p className="mt-1 text-sm text-slate-500">Konfigurasi koneksi broker dan topic telemetry.</p></div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <Field label="Broker URL" value={mqttConfig.brokerUrl} onChange={(v) => updateMqtt("brokerUrl", v)} placeholder="mqtt://192.168.1.10" required />
                      <Field label="Broker Port" type="number" value={mqttConfig.port} onChange={(v) => updateMqtt("port", Number(v))} />
                      <Field label="Client ID" value={mqttConfig.clientId} onChange={(v) => updateMqtt("clientId", v)} required />
                      <Field label="Publish / Subscribe Topic" value={mqttConfig.topic} onChange={(v) => updateMqtt("topic", v)} required />
                      <SelectField label="Quality of Service" value={String(mqttConfig.qos)} onChange={(v) => updateMqtt("qos", Number(v) as 0 | 1 | 2)} options={[{label:"0 — At most once",value:"0"},{label:"1 — At least once",value:"1"},{label:"2 — Exactly once",value:"2"}]} />
                      <Field label="Keep Alive (seconds)" type="number" value={mqttConfig.keepAliveSeconds} onChange={(v) => updateMqtt("keepAliveSeconds", Number(v))} />
                      <Field label="Username (optional)" value={mqttConfig.username} onChange={(v) => updateMqtt("username", v)} />
                      <Field label="Password (optional)" type="password" value={mqttConfig.password} onChange={(v) => updateMqtt("password", v)} />
                    </div>
                    <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={mqttConfig.tls} onChange={(e) => updateMqtt("tls", e.target.checked)} className="accent-blue-600" /> Enable TLS (MQTTS)</label>
                    <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={mqttConfig.cleanSession} onChange={(e) => updateMqtt("cleanSession", e.target.checked)} className="accent-blue-600" /> Clean Session</label>
                  </div>
                )}

                {protocol === "modbus" && (
                  <div className="md:col-span-2 space-y-4 rounded-xl border border-slate-200 p-4">
                    <div><h3 className="font-semibold text-slate-900">Modbus Configuration</h3><p className="mt-1 text-sm text-slate-500">Pilih Modbus TCP melalui Ethernet atau Modbus RTU melalui serial/RS-485.</p></div>
                    <SelectField label="Connection Mode" value={modbusConfig.mode} onChange={(v) => updateModbus("mode", v as "tcp" | "rtu")} options={[{label:"Modbus TCP",value:"tcp"},{label:"Modbus RTU (RS-485)",value:"rtu"}]} />
                    {modbusConfig.mode === "tcp" ? (
                      <div className="grid gap-4 md:grid-cols-2"><Field label="Host / IP Address" value={modbusConfig.host} onChange={(v) => updateModbus("host", v)} placeholder="192.168.1.100" required /><Field label="TCP Port" type="number" value={modbusConfig.port} onChange={(v) => updateModbus("port", Number(v))} /></div>
                    ) : (
                      <div className="grid gap-4 md:grid-cols-2"><Field label="Serial Port (gateway)" value={modbusConfig.host} onChange={(v) => updateModbus("host", v)} placeholder="/dev/ttyUSB0" required /><Field label="Baud Rate" type="number" value={modbusConfig.baudRate} onChange={(v) => updateModbus("baudRate", Number(v))} /><SelectField label="Parity" value={modbusConfig.parity} onChange={(v) => updateModbus("parity", v)} options={[{label:"None",value:"none"},{label:"Even",value:"even"},{label:"Odd",value:"odd"}]} /><SelectField label="Stop Bits" value={String(modbusConfig.stopBits)} onChange={(v) => updateModbus("stopBits", Number(v))} options={[{label:"1",value:"1"},{label:"2",value:"2"}]} /></div>
                    )}
                    <div className="grid gap-4 md:grid-cols-2"><Field label="Unit / Slave ID" type="number" value={modbusConfig.unitId} onChange={(v) => updateModbus("unitId", Number(v))} /><Field label="Response Timeout (ms)" type="number" value={modbusConfig.timeoutMs} onChange={(v) => updateModbus("timeoutMs", Number(v))} /><SelectField label="Function Code" value={modbusConfig.functionCode} onChange={(v) => updateModbus("functionCode", v)} options={[{label:"01 — Read Coils",value:"01"},{label:"02 — Read Discrete Inputs",value:"02"},{label:"03 — Read Holding Registers",value:"03"},{label:"04 — Read Input Registers",value:"04"}]} /><Field label="Register Start Address" type="number" value={modbusConfig.registerStart} onChange={(v) => updateModbus("registerStart", Number(v))} /><Field label="Register Count" type="number" value={modbusConfig.registerCount} onChange={(v) => updateModbus("registerCount", Number(v))} /><SelectField label="Byte / Word Order" value={modbusConfig.byteOrder} onChange={(v) => updateModbus("byteOrder", v)} options={[{label:"ABCD",value:"ABCD"},{label:"BADC",value:"BADC"},{label:"CDAB",value:"CDAB"},{label:"DCBA",value:"DCBA"}]} /></div>
                  </div>
                )}

              </div>
            )}

            {stage === 2 && protocol !== "rest" && (
              <div className="space-y-5">
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                  <h3 className="font-semibold text-blue-900">{protocol === "http_push" ? "HTTP Push Payload" : protocol === "mqtt" ? "MQTT Message Format" : "Modbus Register Mapping"}</h3>
                  <p className="mt-1 text-sm text-blue-800">{protocol === "http_push" ? "Gateway mengirim JSON berisi deviceKey, timestamp, status sumber, dan daftar parameter ke endpoint ingest NEXFIC." : protocol === "mqtt" ? "Tentukan topic telemetry dan format JSON yang akan dipublikasikan perangkat. Mapping topic per parameter akan diaktifkan saat MQTT adapter tersedia." : "Tentukan alamat register, tipe data, function code, scaling, dan urutan byte sesuai dokumentasi perangkat Modbus."}</p>
                </div>
                {protocol === "http_push" && <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs leading-6 text-emerald-300">{JSON.stringify({ deviceKey: device.deviceKey || "YOUR_DEVICE_KEY", timestamp: "2026-01-01T00:00:00.000Z", sourceStatus: "online", data: { voltage_l1: 230.4, current_l1: 4.2 } }, null, 2)}</pre>}
                {protocol === "mqtt" && <div className="rounded-xl border border-slate-200 p-4 text-sm"><p className="font-medium text-slate-800">Topic</p><code className="mt-2 block break-all text-blue-700">{mqttConfig.topic.replace("{deviceKey}", device.deviceKey || "YOUR_DEVICE_KEY")}</code><p className="mt-3 text-slate-500">QoS {mqttConfig.qos} · Keep Alive {mqttConfig.keepAliveSeconds}s · {mqttConfig.tls ? "TLS enabled" : "TLS disabled"}</p></div>}
                {protocol === "modbus" && <div className="rounded-xl border border-slate-200 p-4 text-sm"><p className="font-medium text-slate-800">Read Plan</p><p className="mt-2 text-slate-600">Function {modbusConfig.functionCode} · Start {modbusConfig.registerStart} · Count {modbusConfig.registerCount} · Unit ID {modbusConfig.unitId}</p><p className="mt-1 text-xs text-slate-500">Register addresses and data decoding will be mapped in the next Modbus configuration implementation.</p></div>}
              </div>
            )}

            {stage === 2 && protocol === "rest" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-medium text-slate-900">
                      REST API Endpoints
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Define the API paths used to retrieve device data.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addEndpoint}
                    className="inline-flex items-center gap-2 rounded-xl border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-50"
                  >
                    <Plus size={16} />
                    Add Endpoint
                  </button>
                </div>

                {endpoints.map((endpoint, index) => (
                  <div
                    key={index}
                    className="space-y-4 rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-slate-800">
                        Endpoint {index + 1}
                      </h4>

                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-2 text-xs text-slate-600">
                          <input
                            type="checkbox"
                            checked={endpoint.enabled}
                            onChange={(event) =>
                              updateEndpoint(
                                index,
                                "enabled",
                                event.target.checked,
                              )
                            }
                            className="accent-blue-600"
                          />
                          Enabled
                        </label>

                        {endpoints.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeEndpoint(index)}
                            className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            title="Remove endpoint"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <Field
                        label="Endpoint Name"
                        value={endpoint.name}
                        onChange={(value) =>
                          updateEndpoint(index, "name", value)
                        }
                        placeholder="Device Data"
                        required
                      />

                      <SelectField
                        label="HTTP Method"
                        value={endpoint.method}
                        onChange={(value) =>
                          updateEndpoint(index, "method", value)
                        }
                        options={["GET", "POST", "PUT", "PATCH", "DELETE"].map(
                          (method) => ({ label: method, value: method }),
                        )}
                      />

                      <Field
                        label="Path"
                        value={endpoint.path}
                        onChange={(value) =>
                          updateEndpoint(index, "path", value)
                        }
                        placeholder="/api/v1/device-measures"
                        required
                      />

                      <Field
                        label="Polling Interval (ms)"
                        type="number"
                        value={endpoint.pollingIntervalMs}
                        onChange={(value) =>
                          updateEndpoint(
                            index,
                            "pollingIntervalMs",
                            Number(value),
                          )
                        }
                        placeholder="5000"
                      />

                      <SelectField
                        label="Response Format"
                        value={endpoint.responseFormat}
                        onChange={(value) =>
                          updateEndpoint(index, "responseFormat", value)
                        }
                        options={[
                          { label: "JSON", value: "json" },
                          { label: "Text", value: "text" },
                          { label: "XML", value: "xml" },
                        ]}
                      />

                      <Field
                        label="Response Path (optional)"
                        value={endpoint.responsePath}
                        onChange={(value) =>
                          updateEndpoint(index, "responsePath", value)
                        }
                        placeholder="data.measurements"
                        help="Optional path to the response data."
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {stage === 3 && protocol !== "rest" && (
              <div className="space-y-5">
                {protocol === "http_push" && <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900"><h3 className="font-semibold">Device Authentication</h3><p className="mt-1">Setelah backend HTTP Push tersedia, NEXFIC akan membuat API Key khusus untuk koneksi ini. API Key akan ditampilkan satu kali dan dikirim oleh gateway melalui Authorization: Bearer atau X-API-Key.</p><p className="mt-2 font-mono">Authorization: Bearer &lt;DEVICE_API_KEY&gt;</p></div>}
                {protocol === "mqtt" && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><h3 className="font-semibold">MQTT Credentials</h3><p className="mt-1">Username dan password broker dapat diisi pada tahap Connection Setup. Penyimpanan terenkripsi dan pengujian broker belum aktif sampai MQTT backend diimplementasikan.</p></div>}
                {protocol === "modbus" && <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700"><h3 className="font-semibold">Modbus Security</h3><p className="mt-1">Modbus TCP/RTU umumnya tidak menyediakan autentikasi bawaan. Batasi akses jaringan ke perangkat dan gunakan gateway/jaringan tersegmentasi. TLS tidak tersedia pada Modbus TCP standar.</p></div>}
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Konfigurasi ini masih berupa draft wizard. Backend protokol belum tersedia; kredensial tidak akan dikirim atau disimpan.</div>
              </div>
            )}

            {stage === 3 && protocol === "rest" && (
              <div className="space-y-5">
                <SelectField
                  label="Authentication Method"
                  value={connection.authType}
                  onChange={(value) =>
                    updateConnection("authType", value as AuthType)
                  }
                  options={[
                    { label: "No Authentication", value: "none" },
                    { label: "HTTP Basic Authentication", value: "basic" },
                    { label: "Bearer Token", value: "bearer" },
                    { label: "API Key", value: "api_key" },
                    { label: "Login Session", value: "login_session" },
                  ]}
                />

                {connection.authType === "none" && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                    This connection will not send authentication credentials.
                  </div>
                )}

                {connection.authType === "basic" && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field
                      label="Username"
                      value={auth.username}
                      onChange={(value) => updateAuth("username", value)}
                      required
                    />

                    <Field
                      label="Password"
                      type="password"
                      value={auth.password}
                      onChange={(value) => updateAuth("password", value)}
                      required
                    />
                  </div>
                )}

                {connection.authType === "bearer" && (
                  <Field
                    label="Bearer Token"
                    type="password"
                    value={auth.token}
                    onChange={(value) => updateAuth("token", value)}
                    required
                    help="Token is submitted separately and encrypted by the server."
                  />
                )}

                {connection.authType === "api_key" && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field
                      label="API Key"
                      type="password"
                      value={auth.apiKey}
                      onChange={(value) => updateAuth("apiKey", value)}
                      required
                    />

                    <Field
                      label="Header Name"
                      value={auth.apiKeyHeader}
                      onChange={(value) =>
                        updateAuth("apiKeyHeader", value)
                      }
                      required
                      help="Example: X-API-Key"
                    />
                  </div>
                )}

                {connection.authType === "login_session" && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="md:col-span-2">
                      <Field
                        label="Login URL"
                        value={auth.loginUrl}
                        onChange={(value) => updateAuth("loginUrl", value)}
                        placeholder="http://192.168.0.108/api/v1/login"
                        required
                      />
                    </div>

                    <SelectField
                      label="Login Method"
                      value={auth.loginMethod}
                      onChange={(value) =>
                        updateAuth("loginMethod", value as "GET" | "POST")
                      }
                      options={[
                        { label: "POST", value: "POST" },
                        { label: "GET", value: "GET" },
                      ]}
                    />

                    <Field
                      label="Username Field"
                      value={auth.usernameField}
                      onChange={(value) =>
                        updateAuth("usernameField", value)
                      }
                      required
                    />

                    <Field
                      label="Username"
                      value={auth.username}
                      onChange={(value) => updateAuth("username", value)}
                      required
                    />

                    <Field
                      label="Password Field"
                      value={auth.passwordField}
                      onChange={(value) =>
                        updateAuth("passwordField", value)
                      }
                      required
                    />

                    <Field
                      label="Password"
                      type="password"
                      value={auth.password}
                      onChange={(value) => updateAuth("password", value)}
                      required
                    />

                    <Field
                      label="Token JSON Path"
                      value={auth.tokenJsonPath}
                      onChange={(value) =>
                        updateAuth("tokenJsonPath", value)
                      }
                      placeholder="Token"
                    />

                    <Field
                      label="Token Header Name"
                      value={auth.tokenHeaderName}
                      onChange={(value) =>
                        updateAuth("tokenHeaderName", value)
                      }
                      placeholder="Authorization"
                    />
                  </div>
                )}

                <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                  <ShieldCheck className="mt-0.5 shrink-0" size={18} />
                  <p>
                    Credential values are sent to the server for encryption.
                    They are not placed in endpoint headers or saved in browser
                    storage.
                  </p>
                </div>
              </div>
            )}

            {stage === 4 && protocol !== "rest" && (
              <div className="space-y-5">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                  <h3 className="font-semibold text-slate-900">Parameter Mapping</h3>
                  <p className="mt-1 text-sm text-slate-600">{protocol === "http_push" ? "Nama parameter dalam JSON data akan dicocokkan dengan Parameter Code NEXFIC. Mapping detail akan tersedia setelah endpoint ingest selesai." : protocol === "mqtt" ? "Setiap parameter akan dapat dipetakan dari topic dan JSON path payload MQTT." : "Setiap parameter akan dapat dipetakan ke register address, function code, data type, byte order, dan scaling."}</p>
                  <p className="mt-3 text-xs text-slate-500">Anda dapat menambahkan definisi parameter setelah adapter protokol diaktifkan. Wizard ini tidak mengirim konfigurasi yang belum didukung ke API saat ini.</p>
                </div>
              </div>
            )}

            {stage === 4 && protocol === "rest" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-medium text-slate-900">
                      Device Parameters
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Map values from an endpoint response to platform parameters.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addParameter}
                    className="inline-flex items-center gap-2 rounded-xl border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-50"
                  >
                    <Plus size={16} />
                    Add Parameter
                  </button>
                </div>

                {parameters.length === 0 && (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center">
                    <p className="text-sm font-medium text-slate-700">
                      No parameters configured
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      You can add mappings now or configure them later from Device Detail.
                    </p>
                  </div>
                )}

                {parameters.map((parameter, index) => (
                  <div
                    key={index}
                    className="space-y-4 rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-slate-800">
                        Parameter {index + 1}
                      </h4>

                      <button
                        type="button"
                        onClick={() => removeParameter(index)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        title="Remove parameter"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <Field
                        label="Parameter Code"
                        value={parameter.code}
                        onChange={(value) =>
                          updateParameter(index, "code", value)
                        }
                        placeholder="voltage_l1"
                        required
                      />

                      <Field
                        label="Parameter Name"
                        value={parameter.name}
                        onChange={(value) =>
                          updateParameter(index, "name", value)
                        }
                        placeholder="Voltage L1"
                        required
                      />

                      <SelectField
                        label="Data Type"
                        value={parameter.dataType}
                        onChange={(value) =>
                          updateParameter(index, "dataType", value as DataType)
                        }
                        options={[
                          { label: "Number", value: "number" },
                          { label: "Integer", value: "integer" },
                          { label: "String", value: "string" },
                          { label: "Boolean", value: "boolean" },
                          { label: "JSON", value: "json" },
                        ]}
                      />

                      <Field
                        label="Unit"
                        value={parameter.unit}
                        onChange={(value) =>
                          updateParameter(index, "unit", value)
                        }
                        placeholder="V, A, kW, Hz"
                      />

                      <SelectField
                        label="Source Endpoint"
                        value={parameter.endpointName}
                        onChange={(value) =>
                          updateParameter(index, "endpointName", value)
                        }
                        options={endpoints
                          .filter((endpoint) => endpoint.enabled)
                          .map((endpoint) => ({
                            label: endpoint.name,
                            value: endpoint.name,
                          }))}
                      />

                      <Field
                        label="External Key"
                        value={parameter.externalKey}
                        onChange={(value) =>
                          updateParameter(index, "externalKey", value)
                        }
                        placeholder="Voltage"
                      />

                      <div className="md:col-span-2">
                        <Field
                          label="JSON Path"
                          value={parameter.jsonPath}
                          onChange={(value) =>
                            updateParameter(index, "jsonPath", value)
                          }
                          placeholder="data.measurements.voltage"
                          required
                          help="Path to the value inside the endpoint response."
                        />
                      </div>

                      <Field
                        label="Value Transform (optional)"
                        value={parameter.valueTransform}
                        onChange={(value) =>
                          updateParameter(index, "valueTransform", value)
                        }
                        placeholder="e.g. value / 1000"
                      />

                      <Field
                        label="Priority"
                        type="number"
                        value={parameter.priority}
                        onChange={(value) =>
                          updateParameter(index, "priority", Number(value))
                        }
                      />

                      <div className="md:col-span-2">
                        <TextAreaField
                          label="Description"
                          value={parameter.description}
                          onChange={(value) =>
                            updateParameter(index, "description", value)
                          }
                          placeholder="Parameter description..."
                          rows={2}
                        />
                      </div>

                      <label className="flex items-center gap-2 text-sm text-slate-600 md:col-span-2">
                        <input
                          type="checkbox"
                          checked={parameter.isPrimary}
                          onChange={(event) =>
                            updateParameter(
                              index,
                              "isPrimary",
                              event.target.checked,
                            )
                          }
                          className="accent-blue-600"
                        />
                        Set as primary source
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {stage === 5 && protocol !== "rest" && (
              <div className="space-y-5">
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
                  <h3 className="font-semibold text-amber-900">Backend Adapter Not Implemented</h3>
                  <p className="mt-2 text-sm leading-6 text-amber-800">Konfigurasi {protocol.toUpperCase()} sudah tersedia sebagai rancangan wizard, tetapi API penyimpanan, connection test, dan worker belum mendukung protokol ini. Tombol simpan dinonaktifkan agar tidak membuat record yang tidak konsisten.</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-5 text-sm"><h3 className="font-semibold text-slate-900">Device Summary</h3><p className="mt-2 text-slate-600">{device.name || "Unnamed Device"} · {device.deviceKey || "No Device Key"}</p><p className="mt-1 text-slate-600">Protocol: {protocol.toUpperCase()}</p></div>
              </div>
            )}

            {stage === 5 && protocol === "rest" && (
              <div className="space-y-5">
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                  <div className="flex items-start gap-3">
                    <Wifi
                      className="mt-0.5 shrink-0 text-blue-700"
                      size={20}
                    />
                    <div>
                      <h3 className="font-semibold text-blue-900">
                        Save & Test Connection
                      </h3>
                      <p className="mt-1 text-sm leading-6 text-blue-800">
                        Konfigurasi akan disimpan terlebih dahulu. Sistem
                        mengambil Device ID secara otomatis, kemudian menguji
                        koneksi ke perangkat melalui endpoint REST API.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 p-5">
                  <h3 className="font-semibold text-slate-900">
                    Configuration Checklist
                  </h3>

                  <div className="mt-4 space-y-3 text-sm">
                    {[
                      [
                        "Device Information",
                        Boolean(device.deviceKey && device.name),
                      ],
                      ["Base URL", Boolean(connection.baseUrl)],
                      [
                        "REST Endpoint",
                        endpoints.some((endpoint) => endpoint.enabled),
                      ],
                      ["Authentication", Boolean(connection.authType)],
                      ["Parameter Mapping", true],
                    ].map(([label, valid]) => (
                      <div
                        key={String(label)}
                        className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                      >
                        <span className="text-slate-600">{String(label)}</span>
                        <span
                          className={
                            valid
                              ? "font-medium text-emerald-700"
                              : "font-medium text-red-600"
                          }
                        >
                          {valid ? "Configured" : "Incomplete"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                  Klik <strong>Save & Test Connection</strong> untuk menyimpan
                  perangkat dan menjalankan pengujian. Jika pengujian gagal,
                  Anda dapat mengulanginya tanpa membuat perangkat baru.
                </div>
              </div>
            )}

            {stage === 6 && (
              <div className="space-y-5">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h3 className="font-semibold text-slate-900">
                    Device Information
                  </h3>

                  <dl className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                    {[
                      ["Device Key", device.deviceKey],
                      ["Name", device.name],
                      ["Type", device.deviceType],
                      ["Manufacturer", device.manufacturer || "—"],
                      ["Model", device.model || "—"],
                      ["Location", device.location || "—"],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-xs text-slate-500">{label}</dt>
                        <dd className="mt-1 font-medium text-slate-800">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <h3 className="font-semibold text-slate-900">
                    Connection Configuration
                  </h3>

                  <dl className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                    <div>
                      <dt className="text-xs text-slate-500">
                        Connection Name
                      </dt>
                      <dd className="mt-1 font-medium text-slate-800">
                        {connection.name}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs text-slate-500">Protocol</dt>
                      <dd className="mt-1 font-medium text-slate-800">
                        {protocol === "rest" ? "REST API Pull" : protocol.toUpperCase()}
                      </dd>
                    </div>

                    <div className="md:col-span-2">
                      <dt className="text-xs text-slate-500">Base URL</dt>
                      <dd className="mt-1 break-all font-medium text-slate-800">
                        {connection.baseUrl}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs text-slate-500">
                        Authentication
                      </dt>
                      <dd className="mt-1 font-medium text-slate-800">
                        {connection.authType}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs text-slate-500">Timeout</dt>
                      <dd className="mt-1 font-medium text-slate-800">
                        {connection.timeoutMs} ms
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <h3 className="font-semibold text-slate-900">
                    Endpoints ({endpoints.length})
                  </h3>

                  <div className="mt-3 space-y-2">
                    {endpoints.map((endpoint, index) => (
                      <div
                        key={index}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-3 text-sm"
                      >
                        <div>
                          <p className="font-medium text-slate-800">
                            {endpoint.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {endpoint.method} {endpoint.path}
                          </p>
                        </div>

                        <span className="text-xs text-slate-500">
                          {endpoint.pollingIntervalMs} ms
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <h3 className="font-semibold text-slate-900">
                    Parameter Mappings ({parameters.length})
                  </h3>

                  {parameters.length === 0 ? (
                    <p className="mt-2 text-sm text-slate-500">
                      No parameter mappings configured.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {parameters.map((parameter, index) => (
                        <div
                          key={index}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-3 text-sm"
                        >
                          <div>
                            <p className="font-medium text-slate-800">
                              {parameter.name} ({parameter.code})
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {parameter.endpointName} · {parameter.jsonPath}
                            </p>
                          </div>

                          <span className="text-xs text-slate-500">
                            {parameter.dataType}
                            {parameter.unit ? ` · ${parameter.unit}` : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div
                  className={`rounded-xl border p-4 ${
                    testResult?.success
                      ? "border-emerald-200 bg-emerald-50"
                      : testResult
                        ? "border-red-200 bg-red-50"
                        : "border-amber-200 bg-amber-50"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {testResult?.success ? (
                      <CheckCircle2
                        className="mt-0.5 shrink-0 text-emerald-700"
                        size={20}
                      />
                    ) : (
                      <CircleAlert
                        className="mt-0.5 shrink-0 text-amber-700"
                        size={20}
                      />
                    )}

                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-slate-900">
                        {testResult?.success
                          ? "Connection Successful"
                          : testResult
                            ? "Connection Test Failed"
                            : "Connection Not Tested"}
                      </h3>

                      <p className="mt-1 text-sm text-slate-700">
                        {testResult?.message ||
                          "Perangkat sudah disimpan tetapi belum menjalani pengujian koneksi."}
                      </p>

                      {testResult?.success && (
                        <div className="mt-3 space-y-1 text-xs text-slate-600">
                          <p>
                            Endpoint: {testResult.endpoint || "—"}
                          </p>
                          <p>
                            HTTP Status: {testResult.httpStatus ?? "—"}
                          </p>
                        </div>
                      )}

                      {testResult?.error && (
                        <p className="mt-2 text-xs font-medium text-red-700">
                          Error Code: {testResult.error}
                        </p>
                      )}

                      {savedDeviceId && (
                        <p className="mt-3 break-all text-xs text-slate-500">
                          Device ID: {savedDeviceId}
                        </p>
                      )}

                      {savedDeviceId && !testResult?.success && (
                        <button
                          type="button"
                          onClick={() => testConnection(savedDeviceId)}
                          disabled={testing || saving}
                          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Wifi size={16} />
                          {testing ? "Testing..." : "Retry Test"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <CircleAlert className="mt-0.5 shrink-0" size={17} />
                <p>{error}</p>
              </div>
            )}

            {success && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                <CheckCircle2 size={17} />
                {success}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-5 md:px-8">
            <button
              type="button"
              onClick={previousStage}
              disabled={
                stage === 0 ||
                Boolean(savedDeviceId) ||
                saving ||
                testing
              }
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft size={16} />
              Previous
            </button>

            {stage < 5 ? (
              <button
                type="button"
                onClick={nextStage}
                disabled={saving || testing}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
              >
                Continue
                <ArrowRight size={16} />
              </button>
            ) : stage === 5 ? (
              <button
                type="button"
                onClick={saveAndTestDevice}
                disabled={saving || testing || protocol !== "rest"}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Wifi size={16} />
                {saving
                  ? "Saving Device..."
                  : testing
                    ? "Testing Connection..."
                    : protocol !== "rest"
                      ? "Backend Not Available"
                      : savedDeviceId
                        ? "Test Again"
                        : "Save & Test Connection"}
              </button>
            ) : (
              <button
                type="button"
                onClick={finishWizard}
                disabled={!savedDeviceId || saving || testing}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Save size={16} />
                Finish
                <ChevronRight size={16} />
              </button>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
