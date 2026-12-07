
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  Copy,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Wifi,
} from "lucide-react";

type Protocol =
  | "rest"
  | "http_push"
  | "mqtt"
  | "modbus_rtu"
  | "modbus_tcp";

type AuthType =
  | "none"
  | "basic"
  | "bearer"
  | "api_key"
  | "login_session";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type DataType =
  | "string"
  | "number"
  | "integer"
  | "boolean"
  | "json";

type Endpoint = {
  name: string;
  method: HttpMethod;
  path: string;
  pollingIntervalMs: number;
  enabled: boolean;
  responseFormat: string;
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

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white";

const labelClass =
  "mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300";

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
  disabled = false,
  help,
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  disabled?: boolean;
  help?: string;
}) {
  return (
    <div>
      <label className={labelClass}>
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>
      <input
        className={inputClass}
        type={type}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
      {help && <p className="mt-1 text-xs text-slate-500">{help}</p>}
    </div>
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
    <div>
      <label className={labelClass}>{label}</label>
      <select
        className={inputClass}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {help && <p className="mt-1 text-xs text-slate-500">{help}</p>}
    </div>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      <textarea
        className={inputClass}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function Notice({
  children,
  type = "info",
}: {
  children: React.ReactNode;
  type?: "info" | "warning" | "success" | "error";
}) {
  const styles = {
    info: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200",
    warning:
      "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200",
    success:
      "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200",
    error:
      "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200",
  };

  return (
    <div className={`rounded-lg border p-3 text-sm ${styles[type]}`}>
      {children}
    </div>
  );
}

export default function NewDevicePage() {
  const router = useRouter();

  const [stage, setStage] = useState(0);
  const [protocol, setProtocol] = useState<Protocol>("rest");

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [savedDeviceId, setSavedDeviceId] = useState("");
  const [generatedApiKey, setGeneratedApiKey] = useState("");
  const [ingestPath, setIngestPath] = useState(
    "/api/rest-push/ingest"
  );

  const [testResult, setTestResult] = useState<TestResult | null>(null);

  const [device, setDevice] = useState({
    deviceKey: "",
    name: "",
    deviceType: "sensor",
    manufacturer: "",
    model: "",
    location: "",
    description: "",
  });

  const [connection, setConnection] = useState({
    name: "REST API Connection",
    baseUrl: "",
    timeoutMs: 10000,
    verifyTls: true,
    authType: "none" as AuthType,
  });

  const [credentials, setCredentials] = useState({
    username: "",
    password: "",
    token: "",
    headerName: "X-API-Key",
    key: "",
    prefix: "",
    loginUrl: "",
    method: "POST",
    usernameField: "username",
    passwordField: "password",
    tokenJsonPath: "",
    tokenHeaderName: "Authorization",
  });

  const [pushConfig, setPushConfig] = useState({
    intervalMs: 5000,
    transport: "https",
    authMethod: "bearer",
  });

  const [mqttConfig, setMqttConfig] = useState({
    brokerUrl: "",
    port: 1883,
    clientId: "",
    topic: "",
    qos: "0",
    username: "",
    password: "",
    useTls: false,
  });

  const [modbusConfig, setModbusConfig] = useState({
    mode: "tcp" as "tcp" | "rtu",
    host: "",
    port: 502,
    serialPort: "",
    baudRate: 9600,
    parity: "none",
    dataBits: 8,
    stopBits: 1,
    slaveId: 1,
    timeoutMs: 3000,
  });

  const [endpoints, setEndpoints] = useState<Endpoint[]>([
    initialEndpoint,
  ]);

  const [parameters, setParameters] = useState<Parameter[]>([
    initialParameter,
  ]);

  function updateDevice(key: keyof typeof device, value: string) {
    setDevice((current) => ({ ...current, [key]: value }));
  }

  function updateConnection(
    key: keyof typeof connection,
    value: string | number | boolean
  ) {
    setConnection((current) => ({ ...current, [key]: value }));
  }

  function updateCredential(key: string, value: string) {
    setCredentials((current) => ({ ...current, [key]: value }));
  }

  function updatePushConfig(
    key: keyof typeof pushConfig,
    value: string | number
  ) {
    setPushConfig((current) => ({ ...current, [key]: value }));
  }

  function updateMqttConfig(
    key: keyof typeof mqttConfig,
    value: string | number | boolean
  ) {
    setMqttConfig((current) => ({ ...current, [key]: value }));
  }

  function updateModbusConfig(
    key: keyof typeof modbusConfig,
    value: string | number
  ) {
    setModbusConfig((current) => ({ ...current, [key]: value }));
  }

  function updateEndpoint(
    index: number,
    key: keyof Endpoint,
    value: string | number | boolean
  ) {
    setEndpoints((current) =>
      current.map((item, i) =>
        i === index ? { ...item, [key]: value } : item
      )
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
    setEndpoints((current) => current.filter((_, i) => i !== index));
  }

  function updateParameter(
    index: number,
    key: keyof Parameter,
    value: string | number | boolean
  ) {
    setParameters((current) =>
      current.map((item, i) =>
        i === index ? { ...item, [key]: value } : item
      )
    );
  }

  function addParameter() {
    setParameters((current) => [
      ...current,
      {
        ...initialParameter,
        code: "",
        name: "",
        endpointName: endpoints[0]?.name ?? "Device Data",
        isPrimary: false,
        priority: current.length + 1,
      },
    ]);
  }

  function removeParameter(index: number) {
    setParameters((current) =>
      current.filter((_, i) => i !== index)
    );
  }

  function validateStage(currentStage: number): string | null {
    if (currentStage === 0) {
      if (!device.deviceKey.trim()) return "Device ID wajib diisi.";
      if (!device.name.trim()) return "Nama device wajib diisi.";
      if (!device.deviceType.trim()) return "Tipe device wajib diisi.";
      return null;
    }

    if (currentStage === 1) {
      if (protocol === "rest") {
        if (!connection.name.trim()) return "Nama koneksi wajib diisi.";

        try {
          const url = new URL(connection.baseUrl);
          if (!["http:", "https:"].includes(url.protocol)) {
            return "Base URL harus menggunakan HTTP atau HTTPS.";
          }
        } catch {
          return "Base URL tidak valid.";
        }

        if (
          connection.timeoutMs < 1000 ||
          connection.timeoutMs > 120000
        ) {
          return "Timeout harus antara 1000 sampai 120000 ms.";
        }
      }

      if (protocol === "http_push") {
        if (
          pushConfig.intervalMs < 1000 ||
          pushConfig.intervalMs > 86400000
        ) {
          return "Interval pengiriman tidak valid.";
        }
      }

      if (protocol === "mqtt") {
        if (!mqttConfig.brokerUrl.trim()) {
          return "MQTT Broker URL wajib diisi.";
        }
        if (!mqttConfig.topic.trim()) {
          return "MQTT Topic wajib diisi.";
        }
      }

      if (protocol === "modbus_tcp") {
        if (!modbusConfig.host.trim()) {
          return "Modbus TCP Host wajib diisi.";
        }
      }

      if (protocol === "modbus_rtu") {
        if (!modbusConfig.serialPort.trim()) {
          return "Serial Port wajib diisi.";
        }
      }

      return null;
    }

    if (currentStage === 2 && protocol === "rest") {
      if (endpoints.length === 0) {
        return "Minimal satu endpoint harus ditambahkan.";
      }

      const names = endpoints.map((item) =>
        item.name.trim().toLowerCase()
      );

      if (names.some((name) => !name)) {
        return "Nama endpoint wajib diisi.";
      }

      if (new Set(names).size !== names.length) {
        return "Nama endpoint tidak boleh duplikat.";
      }

      for (const endpoint of endpoints) {
        if (!endpoint.path.startsWith("/")) {
          return "Path endpoint harus diawali dengan /.";
        }
      }

      return null;
    }

    if (currentStage === 3 && protocol === "rest") {
      if (
        connection.authType === "basic" &&
        (!credentials.username || !credentials.password)
      ) {
        return "Username dan password wajib diisi.";
      }

      if (
        connection.authType === "bearer" &&
        !credentials.token
      ) {
        return "Bearer token wajib diisi.";
      }

      if (
        connection.authType === "api_key" &&
        (!credentials.headerName || !credentials.key)
      ) {
        return "Header name dan API key wajib diisi.";
      }

      if (
        connection.authType === "login_session" &&
        (!credentials.loginUrl ||
          !credentials.username ||
          !credentials.password ||
          !credentials.usernameField ||
          !credentials.passwordField)
      ) {
        return "Konfigurasi login session belum lengkap.";
      }
    }

    if (currentStage === 4) {
      if (parameters.length === 0) {
        return "Minimal satu parameter harus ditambahkan.";
      }

      const codes = parameters.map((item) =>
        item.code.trim().toLowerCase()
      );

      if (codes.some((code) => !code)) {
        return "Kode parameter wajib diisi.";
      }

      if (new Set(codes).size !== codes.length) {
        return "Kode parameter tidak boleh duplikat.";
      }

      for (const parameter of parameters) {
        if (!parameter.name.trim()) {
          return "Nama parameter wajib diisi.";
        }

        if (protocol === "http_push") {
          if (!parameter.externalKey.trim()) {
            return "External Key wajib diisi untuk REST Push.";
          }

          if (parameter.dataType === "json") {
            return "REST Push ingest saat ini menerima nilai scalar. Gunakan String, Number, Integer, atau Boolean.";
          }
        } else if (protocol === "rest") {
          if (!parameter.endpointName.trim()) {
            return "Endpoint parameter wajib dipilih.";
          }
          if (!parameter.jsonPath.trim()) {
            return "JSON Path wajib diisi.";
          }
        }
      }

      if (protocol === "rest") {
        const endpointNames = endpoints.map((item) =>
          item.name.toLowerCase()
        );

        for (const parameter of parameters) {
          if (
            !endpointNames.includes(
              parameter.endpointName.toLowerCase()
            )
          ) {
            return "Endpoint parameter tidak ditemukan.";
          }
        }
      }
    }

    return null;
  }

  function nextStage() {
    setError("");
    setSuccess("");

    const validation = validateStage(stage);

    if (validation) {
      setError(validation);
      return;
    }

    setStage((current) => Math.min(current + 1, 6));
  }

  function previousStage() {
    setError("");
    setSuccess("");
    setStage((current) => Math.max(current - 1, 0));
  }

  function buildCredentials(): Record<string, unknown> | undefined {
    if (connection.authType === "none") return undefined;

    if (connection.authType === "basic") {
      return {
        username: credentials.username,
        password: credentials.password,
      };
    }

    if (connection.authType === "bearer") {
      return { token: credentials.token };
    }

    if (connection.authType === "api_key") {
      return {
        headerName: credentials.headerName,
        key: credentials.key,
        ...(credentials.prefix ? { prefix: credentials.prefix } : {}),
      };
    }

    if (connection.authType === "login_session") {
      return {
        loginUrl: credentials.loginUrl,
        method: credentials.method,
        username: credentials.username,
        password: credentials.password,
        usernameField: credentials.usernameField,
        passwordField: credentials.passwordField,
        ...(credentials.tokenJsonPath
          ? { tokenJsonPath: credentials.tokenJsonPath }
          : {}),
        ...(credentials.tokenHeaderName
          ? { tokenHeaderName: credentials.tokenHeaderName }
          : {}),
      };
    }

    return undefined;
  }

  function buildRestPayload() {
    return {
      device,
      connection: {
        name: connection.name,
        baseUrl: connection.baseUrl,
        timeoutMs: connection.timeoutMs,
        verifyTls: connection.verifyTls,
        authType: connection.authType,
        credentials: buildCredentials(),
        endpoints: endpoints.map((endpoint) => ({
          ...endpoint,
          requestHeaders: {},
          queryParameters: {},
        })),
      },
      parameters: parameters.map((parameter) => ({
        code: parameter.code,
        name: parameter.name,
        dataType: parameter.dataType,
        unit: parameter.unit || undefined,
        description: parameter.description || undefined,
        endpointName: parameter.endpointName,
        externalKey: parameter.externalKey || parameter.code,
        jsonPath: parameter.jsonPath,
        valueTransform: parameter.valueTransform || undefined,
        priority: parameter.priority,
        isPrimary: parameter.isPrimary,
      })),
    };
  }

  function buildPushPayload() {
    return {
      protocol: "http_push",
      device,
      connection: {
        name: "REST Push",
      },
      pushConfig: {
        intervalMs: pushConfig.intervalMs,
      },
      parameters: parameters.map((parameter) => ({
        code: parameter.code,
        name: parameter.name,
        dataType: parameter.dataType,
        unit: parameter.unit || undefined,
        description: parameter.description || undefined,
        externalKey: parameter.externalKey,
        priority: parameter.priority,
        isPrimary: parameter.isPrimary,
      })),
    };
  }

  async function testConnection(deviceId: string) {
    setTesting(true);
    setTestResult(null);

    try {
      const response = await fetch(
        `/api/devices/${deviceId}/test-connection`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        }
      );

      const result = await response.json();

      setTestResult({
        success: response.ok && result.success !== false,
        message:
          result.message ||
          (response.ok
            ? "Pengujian koneksi selesai."
            : "Pengujian koneksi gagal."),
        error: result.error,
        httpStatus: response.status,
      });
    } catch {
      setTestResult({
        success: false,
        message: "Tidak dapat menghubungi server untuk pengujian koneksi.",
      });
    } finally {
      setTesting(false);
    }
  }

  async function saveDevice() {
    setError("");
    setSuccess("");

    for (let i = 0; i <= 4; i++) {
      const validation = validateStage(i);

      if (validation) {
        setStage(i);
        setError(validation);
        return;
      }
    }

    if (protocol !== "rest" && protocol !== "http_push") {
      setError(
        `${protocol.toUpperCase()} belum didukung oleh endpoint penyimpanan device.`
      );
      return;
    }

    const confirmed = window.confirm(
      `Simpan device ${device.name} menggunakan ${protocol.toUpperCase()}?`
    );

    if (!confirmed) return;

    setSaving(true);

    try {
      const payload =
        protocol === "http_push"
          ? buildPushPayload()
          : buildRestPayload();

      const response = await fetch("/api/devices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Gagal menyimpan device."
        );
      }

      const deviceId = result.data?.deviceId;

      if (!deviceId) {
        throw new Error("Server tidak mengembalikan Device ID.");
      }

      setSavedDeviceId(deviceId);

      if (protocol === "http_push") {
        if (!result.data?.apiKey) {
          throw new Error(
            "Device tersimpan, tetapi API Key tidak diterima dari server. Periksa data device sebelum mencoba membuat ulang."
          );
        }

        setGeneratedApiKey(result.data.apiKey);
        setIngestPath(
          result.data.ingestPath || "/api/rest-push/ingest"
        );
        setSuccess("Device REST Push berhasil disimpan.");
        setStage(6);
        return;
      }

      setSuccess("Device REST Pull berhasil disimpan.");
      setStage(6);
      await testConnection(deviceId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan device."
      );
    } finally {
      setSaving(false);
    }
  }

  async function copyText(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setSuccess("Berhasil disalin.");
    } catch {
      setError("Gagal menyalin. Silakan salin secara manual.");
    }
  }

  const sampleData = Object.fromEntries(
    parameters.map((parameter) => [
      parameter.externalKey || parameter.code,
      parameter.dataType === "boolean"
        ? true
        : parameter.dataType === "string"
          ? "example"
          : parameter.dataType === "integer"
            ? 100
            : 100,
    ])
  );

  const samplePayload = {
    data: sampleData,
    timestamp: new Date().toISOString(),
  };

  const curlExample =
    `curl -X POST http://YOUR_NEXFIC_HOST:3000${ingestPath} \\\n` +
    `  -H "Content-Type: application/json" \\\n` +
    (pushConfig.authMethod === "bearer"
      ? `  -H "Authorization: Bearer ${generatedApiKey || "YOUR_API_KEY"}" \\\n`
      : `  -H "X-API-Key: ${generatedApiKey || "YOUR_API_KEY"}" \\\n`) +
    `  -d '${JSON.stringify(samplePayload, null, 2)}'`;

  const isSupportedProtocol =
    protocol === "rest" || protocol === "http_push";

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <div className="flex items-center gap-3">
        <Link
          href="/devices"
          className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>

        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">
            Add New Device
          </h1>
          <p className="text-sm text-slate-500">
            Configure device connection and telemetry mapping.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-medium">
            Step {stage + 1} of {stages.length}
          </span>
          <span className="text-sm text-slate-500">
            {Math.round(((stage + 1) / stages.length) * 100)}%
          </span>
        </div>

        <div className="mb-4 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-blue-600 transition-all"
            style={{
              width: `${((stage + 1) / stages.length) * 100}%`,
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-7">
          {stages.map((name, index) => (
            <div
              key={name}
              className={`rounded-lg px-2 py-2 text-center text-xs ${
                index === stage
                  ? "bg-blue-600 text-white"
                  : index < stage
                    ? "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                    : "bg-slate-50 text-slate-500 dark:bg-slate-900"
              }`}
            >
              {index + 1}. {name}
            </div>
          ))}
        </div>
      </div>

      {error && (
        <Notice type="error">
          <div className="flex items-start gap-2">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        </Notice>
      )}

      {success && (
        <Notice type="success">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        </Notice>
      )}

      <div className="min-h-[420px] rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
        {stage === 0 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold">
                Device Information
              </h2>
              <p className="text-sm text-slate-500">
                Masukkan identitas perangkat yang akan didaftarkan.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Field
                label="Device ID"
                value={device.deviceKey}
                onChange={(v) => updateDevice("deviceKey", v)}
                placeholder="ESP32-001"
                required
              />
              <Field
                label="Device Name"
                value={device.name}
                onChange={(v) => updateDevice("name", v)}
                placeholder="Energy Meter Panel 1"
                required
              />
              <SelectField
                label="Device Type"
                value={device.deviceType}
                onChange={(v) => updateDevice("deviceType", v)}
                options={[
                  { label: "Sensor", value: "sensor" },
                  { label: "Energy Meter", value: "energy_meter" },
                  { label: "Controller", value: "controller" },
                  { label: "Gateway", value: "gateway" },
                  { label: "PLC", value: "plc" },
                  { label: "Other", value: "other" },
                ]}
              />
              <Field
                label="Manufacturer"
                value={device.manufacturer}
                onChange={(v) => updateDevice("manufacturer", v)}
              />
              <Field
                label="Model"
                value={device.model}
                onChange={(v) => updateDevice("model", v)}
              />
              <Field
                label="Location"
                value={device.location}
                onChange={(v) => updateDevice("location", v)}
              />
            </div>

            <TextAreaField
              label="Description"
              value={device.description}
              onChange={(v) => updateDevice("description", v)}
              placeholder="Deskripsi perangkat..."
            />
          </div>
        )}

        {stage === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold">
                Connection Setup
              </h2>
              <p className="text-sm text-slate-500">
                Pilih protokol komunikasi perangkat.
              </p>
            </div>

            <SelectField
              label="Connection Protocol"
              value={protocol}
              onChange={(v) => {
                setProtocol(v as Protocol);
                setError("");
              }}
              options={[
                { label: "REST API Pull", value: "rest" },
                { label: "REST API Push", value: "http_push" },
                { label: "MQTT", value: "mqtt" },
                { label: "Modbus RTU", value: "modbus_rtu" },
                { label: "Modbus TCP", value: "modbus_tcp" },
              ]}
            />

            {protocol === "rest" && (
              <div className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                <h3 className="font-semibold">REST API Pull</h3>

                <Field
                  label="Connection Name"
                  value={connection.name}
                  onChange={(v) => updateConnection("name", v)}
                  required
                />

                <Field
                  label="Base URL"
                  value={connection.baseUrl}
                  onChange={(v) => updateConnection("baseUrl", v)}
                  placeholder="https://device.example.com"
                  required
                />

                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label="Timeout (ms)"
                    type="number"
                    value={connection.timeoutMs}
                    onChange={(v) =>
                      updateConnection("timeoutMs", Number(v))
                    }
                  />

                  <div className="flex items-center gap-3 pt-7">
                    <input
                      type="checkbox"
                      checked={connection.verifyTls}
                      onChange={(e) =>
                        updateConnection("verifyTls", e.target.checked)
                      }
                    />
                    <label className="text-sm">
                      Verify TLS certificate
                    </label>
                  </div>
                </div>
              </div>
            )}

            {protocol === "http_push" && (
              <div className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                <h3 className="font-semibold">REST API Push</h3>

                <Notice type="success">
                  Perangkat mengirim telemetry ke NEXFIC. Server
                  menyediakan endpoint ingest dan membuat API Key
                  secara otomatis.
                </Notice>

                <Field
                  label="Ingest Endpoint"
                  value={ingestPath}
                  onChange={setIngestPath}
                  disabled
                />

                <div className="grid gap-4 md:grid-cols-2">
                  <SelectField
                    label="Transport"
                    value={pushConfig.transport}
                    onChange={(v) => updatePushConfig("transport", v)}
                    options={[
                      { label: "HTTPS", value: "https" },
                      { label: "HTTP", value: "http" },
                    ]}
                  />

                  <Field
                    label="Expected Send Interval (ms)"
                    type="number"
                    value={pushConfig.intervalMs}
                    onChange={(v) =>
                      updatePushConfig("intervalMs", Number(v))
                    }
                  />

                  <SelectField
                    label="Authentication Header"
                    value={pushConfig.authMethod}
                    onChange={(v) => updatePushConfig("authMethod", v)}
                    options={[
                      {
                        label: "Authorization: Bearer",
                        value: "bearer",
                      },
                      { label: "X-API-Key", value: "api_key" },
                    ]}
                  />
                </div>

                <Notice>
                  API Key akan dibuat saat device disimpan. Interval
                  pengiriman merupakan informasi konfigurasi untuk
                  perangkat, bukan pengaturan polling server.
                </Notice>
              </div>
            )}

            {protocol === "mqtt" && (
              <div className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                <h3 className="font-semibold">MQTT Connection</h3>

                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label="Broker URL"
                    value={mqttConfig.brokerUrl}
                    onChange={(v) => updateMqttConfig("brokerUrl", v)}
                    placeholder="mqtt://broker.example.com"
                    required
                  />
                  <Field
                    label="Port"
                    type="number"
                    value={mqttConfig.port}
                    onChange={(v) =>
                      updateMqttConfig("port", Number(v))
                    }
                  />
                  <Field
                    label="Client ID"
                    value={mqttConfig.clientId}
                    onChange={(v) => updateMqttConfig("clientId", v)}
                  />
                  <Field
                    label="Topic"
                    value={mqttConfig.topic}
                    onChange={(v) => updateMqttConfig("topic", v)}
                    placeholder="factory/device/telemetry"
                    required
                  />
                  <SelectField
                    label="QoS"
                    value={mqttConfig.qos}
                    onChange={(v) => updateMqttConfig("qos", v)}
                    options={[
                      { label: "QoS 0", value: "0" },
                      { label: "QoS 1", value: "1" },
                      { label: "QoS 2", value: "2" },
                    ]}
                  />
                  <Field
                    label="Username"
                    value={mqttConfig.username}
                    onChange={(v) => updateMqttConfig("username", v)}
                  />
                  <Field
                    label="Password"
                    type="password"
                    value={mqttConfig.password}
                    onChange={(v) => updateMqttConfig("password", v)}
                  />
                </div>

                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={mqttConfig.useTls}
                    onChange={(e) =>
                      updateMqttConfig("useTls", e.target.checked)
                    }
                  />
                  Enable TLS
                </label>
              </div>
            )}

            {protocol === "modbus_tcp" && (
              <div className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                <h3 className="font-semibold">Modbus TCP Connection</h3>

                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label="Host / IP Address"
                    value={modbusConfig.host}
                    onChange={(v) => updateModbusConfig("host", v)}
                    placeholder="192.168.1.100"
                    required
                  />
                  <Field
                    label="Port"
                    type="number"
                    value={modbusConfig.port}
                    onChange={(v) =>
                      updateModbusConfig("port", Number(v))
                    }
                  />
                  <Field
                    label="Slave ID"
                    type="number"
                    value={modbusConfig.slaveId}
                    onChange={(v) =>
                      updateModbusConfig("slaveId", Number(v))
                    }
                  />
                  <Field
                    label="Timeout (ms)"
                    type="number"
                    value={modbusConfig.timeoutMs}
                    onChange={(v) =>
                      updateModbusConfig("timeoutMs", Number(v))
                    }
                  />
                </div>
              </div>
            )}

            {protocol === "modbus_rtu" && (
              <div className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                <h3 className="font-semibold">Modbus RTU Connection</h3>

                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label="Serial Port"
                    value={modbusConfig.serialPort}
                    onChange={(v) =>
                      updateModbusConfig("serialPort", v)
                    }
                    placeholder="/dev/ttyUSB0"
                    required
                  />
                  <Field
                    label="Baud Rate"
                    type="number"
                    value={modbusConfig.baudRate}
                    onChange={(v) =>
                      updateModbusConfig("baudRate", Number(v))
                    }
                  />
                  <SelectField
                    label="Parity"
                    value={modbusConfig.parity}
                    onChange={(v) => updateModbusConfig("parity", v)}
                    options={[
                      { label: "None", value: "none" },
                      { label: "Even", value: "even" },
                      { label: "Odd", value: "odd" },
                    ]}
                  />
                  <SelectField
                    label="Data Bits"
                    value={String(modbusConfig.dataBits)}
                    onChange={(v) =>
                      updateModbusConfig("dataBits", Number(v))
                    }
                    options={[
                      { label: "7", value: "7" },
                      { label: "8", value: "8" },
                    ]}
                  />
                  <SelectField
                    label="Stop Bits"
                    value={String(modbusConfig.stopBits)}
                    onChange={(v) =>
                      updateModbusConfig("stopBits", Number(v))
                    }
                    options={[
                      { label: "1", value: "1" },
                      { label: "2", value: "2" },
                    ]}
                  />
                  <Field
                    label="Slave ID"
                    type="number"
                    value={modbusConfig.slaveId}
                    onChange={(v) =>
                      updateModbusConfig("slaveId", Number(v))
                    }
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {stage === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold">
                Protocol Configuration
              </h2>
              <p className="text-sm text-slate-500">
                Atur detail komunikasi dan sumber data.
              </p>
            </div>

            {protocol === "rest" && (
              <div className="space-y-4">
                {endpoints.map((endpoint, index) => (
                  <div
                    key={index}
                    className="space-y-3 rounded-lg border border-slate-200 p-4 dark:border-slate-700"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-medium">
                        Endpoint {index + 1}
                      </h3>
                      {endpoints.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeEndpoint(index)}
                          className="text-red-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      <Field
                        label="Endpoint Name"
                        value={endpoint.name}
                        onChange={(v) =>
                          updateEndpoint(index, "name", v)
                        }
                        required
                      />
                      <SelectField
                        label="HTTP Method"
                        value={endpoint.method}
                        onChange={(v) =>
                          updateEndpoint(index, "method", v)
                        }
                        options={["GET", "POST", "PUT", "PATCH", "DELETE"].map(
                          (v) => ({ label: v, value: v })
                        )}
                      />
                      <Field
                        label="Path"
                        value={endpoint.path}
                        onChange={(v) =>
                          updateEndpoint(index, "path", v)
                        }
                        placeholder="/api/v1/data"
                        required
                      />
                      <Field
                        label="Polling Interval (ms)"
                        type="number"
                        value={endpoint.pollingIntervalMs}
                        onChange={(v) =>
                          updateEndpoint(
                            index,
                            "pollingIntervalMs",
                            Number(v)
                          )
                        }
                      />
                      <SelectField
                        label="Response Format"
                        value={endpoint.responseFormat}
                        onChange={(v) =>
                          updateEndpoint(index, "responseFormat", v)
                        }
                        options={[
                          { label: "JSON", value: "json" },
                          { label: "Text", value: "text" },
                          { label: "XML", value: "xml" },
                        ]}
                      />
                      <Field
                        label="Response Path"
                        value={endpoint.responsePath}
                        onChange={(v) =>
                          updateEndpoint(index, "responsePath", v)
                        }
                      />
                    </div>

                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={endpoint.enabled}
                        onChange={(e) =>
                          updateEndpoint(
                            index,
                            "enabled",
                            e.target.checked
                          )
                        }
                      />
                      Endpoint enabled
                    </label>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addEndpoint}
                  className="inline-flex items-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
                >
                  <Plus className="h-4 w-4" />
                  Add Endpoint
                </button>
              </div>
            )}

            {protocol === "http_push" && (
              <div className="space-y-4">
                <Notice type="success">
                  REST Push menerima payload JSON melalui endpoint
                  ingest. Properti dalam objek <code>data</code> akan
                  dicocokkan dengan External Key pada tahap Data Mapping.
                </Notice>

                <div className="rounded-lg bg-slate-950 p-4 text-sm text-slate-100">
                  <pre className="overflow-x-auto whitespace-pre-wrap">
{JSON.stringify(
  {
    data: {
      voltage_l1: 230.4,
      current_l1: 4.2,
    },
    timestamp: "2026-12-07T10:00:00.000Z",
  },
  null,
  2
)}
                  </pre>
                </div>

                <p className="text-sm text-slate-500">
                  Payload aktual akan mengikuti parameter yang kamu
                  daftarkan. Tidak perlu menulis JSON secara manual.
                </p>
              </div>
            )}

            {protocol === "mqtt" && (
              <Notice type="warning">
                Konfigurasi MQTT telah disediakan sebagai rancangan
                wizard. Endpoint penyimpanan device saat ini belum
                menerima protokol MQTT.
              </Notice>
            )}

            {(protocol === "modbus_rtu" || protocol === "modbus_tcp") && (
              <Notice type="warning">
                Konfigurasi Modbus telah disediakan sebagai rancangan
                wizard. Endpoint penyimpanan device saat ini belum
                menerima protokol Modbus.
              </Notice>
            )}
          </div>
        )}

        {stage === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold">
                Authentication & Security
              </h2>
              <p className="text-sm text-slate-500">
                Atur keamanan koneksi perangkat.
              </p>
            </div>

            {protocol === "rest" && (
              <div className="space-y-4">
                <SelectField
                  label="Authentication Type"
                  value={connection.authType}
                  onChange={(v) =>
                    updateConnection("authType", v as AuthType)
                  }
                  options={[
                    { label: "No Authentication", value: "none" },
                    { label: "Basic Authentication", value: "basic" },
                    { label: "Bearer Token", value: "bearer" },
                    { label: "API Key", value: "api_key" },
                    { label: "Login Session", value: "login_session" },
                  ]}
                />

                {connection.authType === "basic" && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field
                      label="Username"
                      value={credentials.username}
                      onChange={(v) => updateCredential("username", v)}
                    />
                    <Field
                      label="Password"
                      type="password"
                      value={credentials.password}
                      onChange={(v) => updateCredential("password", v)}
                    />
                  </div>
                )}

                {connection.authType === "bearer" && (
                  <Field
                    label="Bearer Token"
                    type="password"
                    value={credentials.token}
                    onChange={(v) => updateCredential("token", v)}
                  />
                )}

                {connection.authType === "api_key" && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field
                      label="Header Name"
                      value={credentials.headerName}
                      onChange={(v) =>
                        updateCredential("headerName", v)
                      }
                    />
                    <Field
                      label="API Key"
                      type="password"
                      value={credentials.key}
                      onChange={(v) => updateCredential("key", v)}
                    />
                    <Field
                      label="Prefix (optional)"
                      value={credentials.prefix}
                      onChange={(v) => updateCredential("prefix", v)}
                    />
                  </div>
                )}

                {connection.authType === "login_session" && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field
                      label="Login URL"
                      value={credentials.loginUrl}
                      onChange={(v) => updateCredential("loginUrl", v)}
                    />
                    <SelectField
                      label="Login Method"
                      value={credentials.method}
                      onChange={(v) => updateCredential("method", v)}
                      options={[
                        { label: "POST", value: "POST" },
                        { label: "GET", value: "GET" },
                      ]}
                    />
                    <Field
                      label="Username"
                      value={credentials.username}
                      onChange={(v) => updateCredential("username", v)}
                    />
                    <Field
                      label="Password"
                      type="password"
                      value={credentials.password}
                      onChange={(v) => updateCredential("password", v)}
                    />
                    <Field
                      label="Username Field"
                      value={credentials.usernameField}
                      onChange={(v) =>
                        updateCredential("usernameField", v)
                      }
                    />
                    <Field
                      label="Password Field"
                      value={credentials.passwordField}
                      onChange={(v) =>
                        updateCredential("passwordField", v)
                      }
                    />
                    <Field
                      label="Token JSON Path"
                      value={credentials.tokenJsonPath}
                      onChange={(v) =>
                        updateCredential("tokenJsonPath", v)
                      }
                    />
                    <Field
                      label="Token Header Name"
                      value={credentials.tokenHeaderName}
                      onChange={(v) =>
                        updateCredential("tokenHeaderName", v)
                      }
                    />
                  </div>
                )}
              </div>
            )}

            {protocol === "http_push" && (
              <div className="space-y-4">
                <Notice type="success">
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
                    <div>
                      <strong>Automatic API Key Generation</strong>
                      <p className="mt-1">
                        NEXFIC membuat API Key unik saat device
                        disimpan. Secret dienkripsi dan disimpan
                        menggunakan tipe rest_push_api_key.
                      </p>
                    </div>
                  </div>
                </Notice>

                <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-700">
                  <p className="text-sm font-medium">
                    Authentication Header
                  </p>
                  <p className="mt-1 font-mono text-sm text-slate-600 dark:text-slate-300">
                    {pushConfig.authMethod === "bearer"
                      ? "Authorization: Bearer <API_KEY>"
                      : "X-API-Key: <API_KEY>"}
                  </p>
                </div>

                <Notice>
                  API Key hanya ditampilkan satu kali setelah proses
                  penyimpanan berhasil. Simpan dengan aman.
                </Notice>
              </div>
            )}

            {protocol === "mqtt" && (
              <div className="space-y-3">
                <Field
                  label="MQTT Username"
                  value={mqttConfig.username}
                  onChange={(v) => updateMqttConfig("username", v)}
                />
                <Field
                  label="MQTT Password"
                  type="password"
                  value={mqttConfig.password}
                  onChange={(v) => updateMqttConfig("password", v)}
                />
                <Notice type="warning">
                  Kredensial MQTT belum dikirim ke endpoint penyimpanan.
                </Notice>
              </div>
            )}

            {(protocol === "modbus_rtu" || protocol === "modbus_tcp") && (
              <Notice>
                Modbus tidak menggunakan autentikasi API Key pada
                rancangan koneksi ini. Keamanan komunikasi bergantung
                pada jaringan dan konfigurasi perangkat.
              </Notice>
            )}
          </div>
        )}

        {stage === 4 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold">Data Mapping</h2>
              <p className="text-sm text-slate-500">
                Daftarkan parameter telemetry dan sumber datanya.
              </p>
            </div>

            {parameters.map((parameter, index) => (
              <div
                key={index}
                className="space-y-3 rounded-lg border border-slate-200 p-4 dark:border-slate-700"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-medium">
                    Parameter {index + 1}
                  </h3>

                  {parameters.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeParameter(index)}
                      className="text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <Field
                    label="Parameter Code"
                    value={parameter.code}
                    onChange={(v) =>
                      updateParameter(index, "code", v)
                    }
                    placeholder="voltage_l1"
                    required
                  />
                  <Field
                    label="Parameter Name"
                    value={parameter.name}
                    onChange={(v) =>
                      updateParameter(index, "name", v)
                    }
                    placeholder="Voltage L1"
                    required
                  />
                  <SelectField
                    label="Data Type"
                    value={parameter.dataType}
                    onChange={(v) =>
                      updateParameter(index, "dataType", v as DataType)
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
                    onChange={(v) =>
                      updateParameter(index, "unit", v)
                    }
                    placeholder="V, A, kW, °C"
                  />

                  {protocol === "http_push" ? (
                    <Field
                      label="External Key"
                      value={parameter.externalKey}
                      onChange={(v) =>
                        updateParameter(index, "externalKey", v)
                      }
                      placeholder="voltage_l1"
                      required
                      help="Nama properti yang harus dikirim perangkat di dalam objek data."
                    />
                  ) : protocol === "rest" ? (
                    <>
                      <SelectField
                        label="Source Endpoint"
                        value={parameter.endpointName}
                        onChange={(v) =>
                          updateParameter(index, "endpointName", v)
                        }
                        options={endpoints.map((endpoint) => ({
                          label: endpoint.name,
                          value: endpoint.name,
                        }))}
                      />
                      <Field
                        label="External Key"
                        value={parameter.externalKey}
                        onChange={(v) =>
                          updateParameter(index, "externalKey", v)
                        }
                        placeholder="voltage_l1"
                      />
                      <Field
                        label="JSON Path"
                        value={parameter.jsonPath}
                        onChange={(v) =>
                          updateParameter(index, "jsonPath", v)
                        }
                        placeholder="data.voltage_l1"
                        required
                      />
                    </>
                  ) : (
                    <Field
                      label="Register / Source Address"
                      value={parameter.externalKey}
                      onChange={(v) =>
                        updateParameter(index, "externalKey", v)
                      }
                      placeholder="40001"
                    />
                  )}

                  <Field
                    label="Priority"
                    type="number"
                    value={parameter.priority}
                    onChange={(v) =>
                      updateParameter(index, "priority", Number(v))
                    }
                  />

                  {protocol === "rest" && (
                    <Field
                      label="Value Transform (optional)"
                      value={parameter.valueTransform}
                      onChange={(v) =>
                        updateParameter(index, "valueTransform", v)
                      }
                    />
                  )}
                </div>

                <TextAreaField
                  label="Description"
                  value={parameter.description}
                  onChange={(v) =>
                    updateParameter(index, "description", v)
                  }
                  placeholder="Keterangan parameter..."
                  rows={2}
                />

                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={parameter.isPrimary}
                    onChange={(e) =>
                      updateParameter(
                        index,
                        "isPrimary",
                        e.target.checked
                      )
                    }
                  />
                  Primary source
                </label>
              </div>
            ))}

            <button
              type="button"
              onClick={addParameter}
              className="inline-flex items-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
            >
              <Plus className="h-4 w-4" />
              Add Parameter
            </button>

            {protocol === "http_push" && (
              <Notice type="info">
                External Key harus sama persis dengan nama properti
                pada payload perangkat. Contoh: externalKey
                voltage_l1 harus dikirim sebagai data.voltage_l1.
              </Notice>
            )}
          </div>
        )}

        {stage === 5 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold">
                {protocol === "http_push"
                  ? "REST Push Integration"
                  : "Connection Test"}
              </h2>
              <p className="text-sm text-slate-500">
                {protocol === "http_push"
                  ? "Simpan device untuk membuat API Key dan memperoleh instruksi integrasi."
                  : "Simpan device dan jalankan pengujian koneksi."}
              </p>
            </div>

            {protocol === "rest" && (
              <Notice type="info">
                Setelah device disimpan, NEXFIC akan menjalankan
                pengujian koneksi melalui REST Pull test endpoint.
              </Notice>
            )}

            {protocol === "http_push" && (
              <>
                <Notice type="success">
                  REST Push siap dibuat. Server akan membuat API Key,
                  mengenkripsinya, dan menyimpan parameter mapping.
                </Notice>

                <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-700">
                  <div className="grid gap-3 text-sm md:grid-cols-2">
                    <div>
                      <p className="text-slate-500">Device</p>
                      <p className="font-medium">{device.name}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Device ID</p>
                      <p className="font-medium">{device.deviceKey}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Ingest Endpoint</p>
                      <p className="font-mono">{ingestPath}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Parameters</p>
                      <p className="font-medium">{parameters.length}</p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {!isSupportedProtocol && (
              <Notice type="warning">
                Protokol {protocol.toUpperCase()} belum didukung oleh
                endpoint penyimpanan device. Konfigurasi tetap tersedia
                di wizard, tetapi penyimpanan belum diaktifkan.
              </Notice>
            )}
          </div>
        )}

        {stage === 6 && (
          <div className="space-y-5">
            {protocol === "http_push" ? (
              <>
                <div className="flex items-center gap-2 text-emerald-600">
                  <CheckCircle2 className="h-6 w-6" />
                  <h2 className="text-lg font-semibold">
                    REST Push Device Created
                  </h2>
                </div>

                <p className="text-sm text-slate-500">
                  Device berhasil dibuat. Simpan API Key berikut
                  sebelum meninggalkan halaman.
                </p>

                <Notice type="warning">
                  API Key hanya ditampilkan satu kali. Jika halaman ini
                  ditutup, API Key tidak dapat ditampilkan kembali dari
                  respons pembuatan device.
                </Notice>

                <div>
                  <label className={labelClass}>Generated API Key</label>
                  <div className="flex gap-2">
                    <input
                      className={`${inputClass} font-mono`}
                      value={generatedApiKey}
                      readOnly
                    />
                    <button
                      type="button"
                      onClick={() => copyText(generatedApiKey)}
                      className="rounded-lg border border-slate-300 px-3 dark:border-slate-700"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Ingest Endpoint</label>
                  <div className="flex gap-2">
                    <input
                      className={inputClass}
                      value={ingestPath}
                      readOnly
                    />
                    <button
                      type="button"
                      onClick={() => copyText(ingestPath)}
                      className="rounded-lg border border-slate-300 px-3 dark:border-slate-700"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className={labelClass}>
                    Integration Example
                  </label>
                  <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-slate-950 p-4 text-xs text-slate-100">
                    {curlExample}
                  </pre>
                  <button
                    type="button"
                    onClick={() => copyText(curlExample)}
                    className="mt-2 inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700"
                  >
                    <Copy className="h-4 w-4" />
                    Copy cURL
                  </button>
                </div>

                <Notice>
                  Ganti YOUR_NEXFIC_HOST dengan alamat server yang
                  dapat dijangkau perangkat. ESP32 tidak boleh
                  menggunakan localhost untuk mengakses server NEXFIC.
                </Notice>

                <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-700">
                  <h3 className="font-semibold">Device Information</h3>
                  <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                    <div>
                      <p className="text-slate-500">Device ID</p>
                      <p className="font-medium">{device.deviceKey}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Device Name</p>
                      <p className="font-medium">{device.name}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Database ID</p>
                      <p className="break-all font-mono text-xs">
                        {savedDeviceId}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Parameter Count</p>
                      <p className="font-medium">{parameters.length}</p>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 text-emerald-600">
                  <CheckCircle2 className="h-6 w-6" />
                  <h2 className="text-lg font-semibold">
                    REST Pull Device Saved
                  </h2>
                </div>

                <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-700">
                  <h3 className="font-semibold">Device Information</h3>
                  <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                    <div>
                      <p className="text-slate-500">Device ID</p>
                      <p className="font-medium">{device.deviceKey}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Device Name</p>
                      <p className="font-medium">{device.name}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Database ID</p>
                      <p className="break-all font-mono text-xs">
                        {savedDeviceId}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Protocol</p>
                      <p className="font-medium">REST API Pull</p>
                    </div>
                  </div>
                </div>

                {testResult && (
                  <Notice
                    type={testResult.success ? "success" : "error"}
                  >
                    <div className="flex items-start gap-2">
                      {testResult.success ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4" />
                      ) : (
                        <CircleAlert className="mt-0.5 h-4 w-4" />
                      )}
                      <div>
                        <p className="font-medium">
                          {testResult.message}
                        </p>
                        {testResult.httpStatus && (
                          <p className="mt-1 text-xs">
                            HTTP Status: {testResult.httpStatus}
                          </p>
                        )}
                        {testResult.error && (
                          <p className="mt-1 text-xs">
                            {testResult.error}
                          </p>
                        )}
                      </div>
                    </div>
                  </Notice>
                )}

                <button
                  type="button"
                  disabled={testing}
                  onClick={() => testConnection(savedDeviceId)}
                  className="inline-flex items-center gap-2 rounded-lg border border-blue-200 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                >
                  <Wifi className="h-4 w-4" />
                  {testing ? "Testing..." : "Test Connection Again"}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={previousStage}
          disabled={stage === 0 || saving || Boolean(savedDeviceId)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Previous
        </button>

        {stage < 5 && (
          <button
            type="button"
            onClick={nextStage}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Continue
            <ArrowRight className="h-4 w-4" />
          </button>
        )}

        {stage === 5 && (
          <button
            type="button"
            disabled={saving || !isSupportedProtocol}
            onClick={saveDevice}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Device"}
          </button>
        )}

        {stage === 6 && (
          <button
            type="button"
            onClick={() => {
              router.push("/devices");
              router.refresh();
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Check className="h-4 w-4" />
            Finish
          </button>
        )}
      </div>
    </div>
  );
}
