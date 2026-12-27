
"use client";

import {
  buildDiscoveredParameters,
  buildDiscoveredFieldMappings,
  getValidSelectedDiscoveryFields,
} from "./protocols/rest-pull/mapping";
import { requestRestPullEndpointTest } from "./protocols/rest-pull/test-endpoint";
import { discoverRestPullResponse } from "./protocols/rest-pull/discovery";
import { toggleSelectedDiscoveryField } from "./protocols/rest-pull/selection";
import { RestPullDiscoveryPanel } from "./protocols/rest-pull/RestPullDiscoveryPanel";
import { MqttConfigPanel } from "./protocols/mqtt/MqttConfigPanel";
import { ModbusConfigPanel } from "./protocols/modbus/ModbusConfigPanel";
import { RestPushConfigPanel } from "./protocols/rest-push/RestPushConfigPanel";


import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { DiscoveryResult } from "@/lib/rest-pull/api-discovery";
import type { RestPullFieldMapping } from "./protocols/rest-pull/mapping";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  CircleHelp,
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
  dataCategory: "telemetry" | "device_info" | "operational" | "events";
  isRequired: boolean;
  historyEnabled: boolean;
};

type Parameter = {
  code: string;
  name: string;
  dataType: DataType;
  dataCategory: "telemetry" | "device_info" | "operational" | "events";
  unit: string;
  description: string;
  endpointName: string;
  externalKey: string;
  jsonPath: string;
  valueTransform: string;
  priority: number;
  isPrimary: boolean;
  id?: string;
  sourceId?: string;
  sourceEnabled?: boolean;
  topicId?: string;
  topic?: string;
  valueField?: string;
  registerMappingId?: string;
  registerName?: string;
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
  "Review & Save",
  "Success",
];

const restPullStages = [
  "Device Information",
  "Connection Setup",
  "Protocol Configuration",
  "Authentication & Security",
  "Connection Test",
  "Data Mapping",
  "Review & Save",
  "Success",
];

const initialEndpoint: Endpoint = {
  name: "Device Data",
  method: "GET",
  path: "/api/v1/device-measures",
  pollingIntervalMs: 5000,
  enabled: true,
  responseFormat: "json",
  responsePath: "",
  dataCategory: "telemetry",
  isRequired: true,
  historyEnabled: false,
};

const initialParameter: Parameter = {
  code: "",
  name: "",
  dataType: "number",
  dataCategory: "telemetry",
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

const fieldHelp: Record<string, string> = {
  "Device ID": "Identitas unik perangkat. Nilai ini harus sama dengan deviceKey yang dikirim oleh perangkat.",
  "Device Name": "Nama yang ditampilkan pada inventaris dan dashboard NEXFIC.",
  "Device Type": "Kategori perangkat untuk membantu pengelompokan inventaris.",
  "Manufacturer": "Nama produsen perangkat, jika diketahui.",
  "Model": "Nomor model atau tipe perangkat.",
  "Location": "Lokasi pemasangan perangkat.",
  "Description": "Keterangan tambahan mengenai perangkat.",
  "Connection Protocol": "Pilih metode komunikasi yang digunakan perangkat. REST Pull mengambil data dari perangkat; REST Push menerima data dari perangkat.",
  "Connection Name": "Nama koneksi agar mudah dikenali dalam konfigurasi perangkat.",
  "Base URL": "Alamat dasar API perangkat yang akan diakses NEXFIC melalui REST Pull.",
  "Timeout (ms)": "Batas waktu permintaan dalam milidetik sebelum dianggap gagal.",
  "Verify TLS certificate": "Validasi sertifikat TLS saat koneksi HTTPS. Sebaiknya tetap aktif untuk koneksi produksi.",
  "Ingest Endpoint": "Alamat endpoint NEXFIC yang menerima payload REST Push.",
  "Transport": "Pilih HTTP atau HTTPS sesuai jaringan dan sertifikat server NEXFIC.",
  "Expected Send Interval (ms)": "Perkiraan jeda pengiriman telemetry oleh perangkat. Ini bukan polling server.",
  "Authentication Header": "Pilih header autentikasi yang harus disertakan pada setiap request REST Push.",
  "Broker URL": "Alamat broker MQTT yang akan dihubungi perangkat atau gateway.",
  "Host / IP Address": "Alamat host Modbus TCP yang dapat dijangkau oleh NEXFIC.",
  "Endpoint enabled": "Aktifkan endpoint ini agar digunakan dalam konfigurasi REST Pull.",
  "Primary source": "Tandai sumber utama jika parameter memiliki lebih dari satu sumber data.",
  "Generated API Key": "Kunci rahasia untuk autentikasi REST Push. Salin dan simpan dengan aman; jangan bagikan ke pihak lain.",
  "Integration Example": "Contoh perintah curl untuk mengirim payload JSON ke endpoint REST Push NEXFIC.",
  "Enable TLS": "Aktifkan enkripsi TLS untuk koneksi MQTT jika broker menyediakan TLS.",
};

function TooltipLabel({ label, required = false }: { label: string; required?: boolean }) {
  const description = fieldHelp[label] || `Isi ${label.toLowerCase()} sesuai konfigurasi perangkat dan kebutuhan integrasi NEXFIC.`;

  return (
    <span className="mb-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
      <span>{label}{required && <span className="ml-1 text-red-500">*</span>}</span>
      <span className="group relative inline-flex cursor-help items-center">
        <CircleHelp className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden w-64 -translate-x-1/2 rounded-lg bg-slate-900 px-3 py-2 text-left text-xs font-normal leading-relaxed text-white shadow-xl group-hover:block group-focus-within:block">
          {description}
        </span>
      </span>
    </span>
  );
}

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
      <label className="mb-1.5 block">
        <TooltipLabel label={label} required={required} />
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
      <label className="mb-1.5 block"><TooltipLabel label={label} /></label>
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
      <label className="mb-1.5 block"><TooltipLabel label={label} /></label>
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

export default function NewDevicePage({ deviceId }: { deviceId?: string }) {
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

  // Dynamic discovery khusus REST Pull.
  const [testingEndpointIndex, setTestingEndpointIndex] =
    useState<number | null>(null);

  const [endpointDiscovery, setEndpointDiscovery] = useState<
    Record<string, DiscoveryResult>
  >({});

  const [selectedDiscoveryFields, setSelectedDiscoveryFields] =
    useState<Record<string, string[]>>({});

  const [fieldMappings, setFieldMappings] = useState<
    Record<string, RestPullFieldMapping[]>
  >({});

  const [endpointResponses, setEndpointResponses] = useState<Record<string, unknown>>({});
  const [endpointTestResults, setEndpointTestResults] = useState<
    Record<string, { success: boolean; message: string }>
  >({});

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
  const [existingRegisters, setExistingRegisters] = useState<Record<string, unknown>[]>([]);

  const [pushSamplePayload, setPushSamplePayload] = useState("");
  const [pushSampleResult, setPushSampleResult] = useState<{
    success: boolean;
    message: string;
    mappingSignature: string;
    sampleSignature: string;
  } | null>(null);

  useEffect(() => {
    if (!deviceId) return;
    let cancelled = false;

    async function loadExistingDevice() {
      setError("");
      try {
        const response = await fetch(
          `/api/admin/devices/${encodeURIComponent(deviceId!)}/configuration`,
          { method: "GET", cache: "no-store", headers: { Accept: "application/json" } }
        );
        const result = await response.json();
        if (!response.ok || !result.success || !result.data) {
          throw new Error(result.message || "Gagal memuat konfigurasi perangkat.");
        }
        if (cancelled) return;

        const data = result.data;
        const conn = data.connection ?? {};
        const loadedProtocol = (conn.protocol || "rest") as Protocol;
        setProtocol(loadedProtocol);
        setDevice((current) => ({
          ...current,
          ...(data.device ?? {}),
          deviceKey: data.device?.deviceKey ?? current.deviceKey,
          name: data.device?.name ?? current.name,
          deviceType: data.device?.deviceType ?? current.deviceType,
          manufacturer: data.device?.manufacturer ?? "",
          model: data.device?.model ?? "",
          location: data.device?.location ?? "",
          description: data.device?.description ?? "",
        }));
        setConnection((current) => ({
          ...current,
          name: conn.name ?? current.name,
          baseUrl: conn.baseUrl ?? "",
          timeoutMs: Number(conn.timeoutMs ?? current.timeoutMs),
          verifyTls: conn.verifyTls ?? current.verifyTls,
          authType: conn.authType ?? "none",
        }));
        // GET tidak mengembalikan rahasia. Input kosong agar backend mempertahankan rahasia lama.
        setCredentials((current) => ({
          ...current,
          ...(conn.credentials ?? {}),
          username: "", password: "", token: "", key: "",
        }));
        if (conn.pushConfig) setPushConfig((current) => ({ ...current, ...conn.pushConfig }));
        if (conn.mqttConfig) {
          setMqttConfig((current) => ({
            ...current, ...conn.mqttConfig, username: "", password: "",
          }));
        }
        if (conn.modbusConfig) setModbusConfig((current) => ({ ...current, ...conn.modbusConfig }));

        const loadedEndpoints = Array.isArray(data.endpoints) ? data.endpoints : [];
        if (loadedEndpoints.length) {
          setEndpoints(loadedEndpoints.map((item: Record<string, unknown>) => ({
            ...initialEndpoint, ...item, method: (item.method || "GET") as HttpMethod,
          })));
          const mappings: Record<string, RestPullFieldMapping[]> = {};
          for (const item of loadedEndpoints) {
            if (item.name && Array.isArray(item.fieldMappings)) {
              mappings[String(item.name)] = item.fieldMappings as RestPullFieldMapping[];
            }
          }
          setFieldMappings(mappings);
        }
        if (Array.isArray(data.parameters)) {
          setParameters(data.parameters.map((item: Record<string, unknown>) => ({
            ...initialParameter,
            ...item,
            dataCategory: (item.dataCategory || "telemetry") as Parameter["dataCategory"],
            endpointName: String(item.endpointName || loadedEndpoints[0]?.name || ""),
            externalKey: String(item.externalKey || item.code || ""),
            jsonPath: String(item.jsonPath || ""),
            valueTransform: String(item.valueTransform || ""),
            priority: Number(item.priority ?? 0),
            isPrimary: Boolean(item.isPrimary),
          })));
        }
        setExistingRegisters(Array.isArray(data.registers) ? data.registers : []);
        setSavedDeviceId(deviceId!);
        setStage(0);
        setSuccess("Konfigurasi perangkat berhasil dimuat. Perubahan akan disimpan ke perangkat yang sama.");
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Gagal memuat konfigurasi perangkat.");
      }
    }
    void loadExistingDevice();
    return () => { cancelled = true; };
  }, [deviceId]);

  function updateDevice(key: keyof typeof device, value: string) {
    setDevice((current) => ({ ...current, [key]: value }));
  }

  function invalidateRestPullTests() {
    setEndpointResponses({});
    setEndpointTestResults({});
    setEndpointDiscovery({});
    setSelectedDiscoveryFields({});
    setTestResult(null);
  }

  function updateConnection(
    key: keyof typeof connection,
    value: string | number | boolean
  ) {
    setConnection((current) => ({ ...current, [key]: value }));
    invalidateRestPullTests();
  }

  function updateCredential(key: string, value: string) {
    setCredentials((current) => ({ ...current, [key]: value }));
    invalidateRestPullTests();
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
    const previousEndpointName = endpoints[index]?.name;
    if (key === "name" && previousEndpointName && typeof value === "string" && value !== previousEndpointName) {
      setFieldMappings((current) => {
        if (!current[previousEndpointName]) return current;
        const next = { ...current, [value]: current[previousEndpointName] };
        delete next[previousEndpointName];
        return next;
      });
    }

    if (key === "dataCategory" && value !== "telemetry") {
      const endpointName = endpoints[index]?.name;

      if (endpointName) {
        setParameters((current) =>
          current.filter(
            (parameter) => parameter.endpointName !== endpointName
          )
        );
      }
    }

    const updates: Partial<Endpoint> = {
      [key]: value,
    } as Partial<Endpoint>;

    if (key === "dataCategory" && value === "telemetry") {
      updates.historyEnabled = false;
    }

    setEndpoints((current) =>
      current.map((item, i) =>
        i === index ? { ...item, ...updates } : item
      )
    );
    invalidateRestPullTests();
  }

  function addEndpoint() {
    setEndpoints((current) => [
      ...current,
      { ...initialEndpoint, name: `Endpoint ${current.length + 1}` },
    ]);
    invalidateRestPullTests();
  }

  function removeEndpoint(index: number) {
    const endpointName = endpoints[index]?.name;
    setEndpoints((current) => current.filter((_, i) => i !== index));
    if (endpointName) {
      setFieldMappings((current) => {
        const next = { ...current };
        delete next[endpointName];
        return next;
      });
    }
    invalidateRestPullTests();
  }

  async function testRestEndpoint(index: number) {
    if (protocol !== "rest") return;

    const endpoint = endpoints[index];
    if (!endpoint) {
      setError("Endpoint tidak ditemukan.");
      return;
    }
    if (!connection.baseUrl.trim()) {
      setError("Base URL wajib diisi.");
      return;
    }
    if (!endpoint.path.trim().startsWith("/")) {
      setError("Path endpoint harus diawali dengan /.");
      return;
    }

    setError("");
    setSuccess("");
    setTestingEndpointIndex(index);

    try {
      const { responseBody } = await requestRestPullEndpointTest({
        connection: {
          baseUrl: connection.baseUrl,
          timeoutMs: connection.timeoutMs,
          verifyTls: connection.verifyTls,
          authType: connection.authType,
          credentials: buildCredentials(),
          defaultHeaders: {},
        },
        endpoint: {
          name: endpoint.name,
          method: endpoint.method,
          path: endpoint.path,
          requestHeaders: {},
          queryParameters: {},
          responseFormat: endpoint.responseFormat,
          responsePath: endpoint.responsePath || undefined,
        },
      });

      if (responseBody === undefined) {
        throw new Error("Response endpoint tidak memiliki responseBody.");
      }

      setEndpointResponses((current) => ({
        ...current,
        [endpoint.name]: responseBody,
      }));
      setEndpointTestResults((current) => ({
        ...current,
        [endpoint.name]: {
          success: true,
          message: `Endpoint ${endpoint.name} berhasil diuji.`,
        },
      }));
      setEndpointDiscovery((current) => {
        const next = { ...current };
        delete next[endpoint.name];
        return next;
      });
      setSuccess(`Endpoint ${endpoint.name} berhasil diuji.`);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menguji endpoint.";

      setEndpointResponses((current) => {
        const next = { ...current };
        delete next[endpoint.name];
        return next;
      });
      setEndpointTestResults((current) => ({
        ...current,
        [endpoint.name]: { success: false, message },
      }));
      setError(message);
    } finally {
      setTestingEndpointIndex(null);
    }
  }

  function discoverRestEndpoint(endpointName: string) {
    const endpoint = endpoints.find((item) => item.name === endpointName);
    const responseBody = endpointResponses[endpointName];

    if (!endpoint || responseBody === undefined) {
      setError(`Belum ada respons hasil Connection Test untuk ${endpointName}.`);
      return;
    }

    const discovery = discoverRestPullResponse(
      endpoint.name,
      responseBody,
      endpoint.responsePath || undefined
    );

    setEndpointDiscovery((current) => ({
      ...current,
      [endpointName]: discovery,
    }));

    setSelectedDiscoveryFields((current) => ({
      ...current,
      [endpointName]: [],
    }));

    setSuccess(
      discovery.fields.length
        ? `${discovery.fields.length} field ditemukan pada ${endpointName}.`
        : `Tidak ditemukan field yang dapat dipetakan pada ${endpointName}.`
    );
  }

  function toggleDiscoveryField(endpointName: string, id: string) {
    setSelectedDiscoveryFields((current) => ({
      ...current,
      [endpointName]: toggleSelectedDiscoveryField(
        current[endpointName] ?? [],
        id
      ),
    }));
  }

  function updateEndpointFieldMapping(
    endpointName: string,
    index: number,
    key: "fieldKey" | "fieldName" | "jsonPath",
    value: string,
  ) {
    setFieldMappings((current) => ({
      ...current,
      [endpointName]: (current[endpointName] ?? []).map((mapping, i) =>
        i === index ? { ...mapping, [key]: value } : mapping
      ),
    }));
  }

  function applyDiscoveredFields(endpointName: string) {
    if (protocol !== "rest") return;

    const discovery = endpointDiscovery[endpointName];
    if (!discovery) return;

    const selectedIds = selectedDiscoveryFields[endpointName] ?? [];
    const selectedFields = getValidSelectedDiscoveryFields(
      discovery.fields,
      selectedIds
    );

    if (selectedFields.length === 0) {
      setError("Pilih minimal satu field scalar yang mendukung JSONPath.");
      return;
    }

    const endpoint = endpoints.find((item) => item.name === endpointName);
    if (endpoint?.dataCategory === "telemetry") {
      setParameters((current) =>
        buildDiscoveredParameters(
          discovery.fields,
          selectedIds,
          endpointName,
          current
        ).map((parameter) => ({
          ...parameter,
          dataCategory: "telemetry" as const,
        }))
      );
    } else {
      setFieldMappings((current) => ({
        ...current,
        [endpointName]: buildDiscoveredFieldMappings(
          discovery.fields,
          selectedIds,
          current[endpointName] ?? []
        ),
      }));
    }

    setSelectedDiscoveryFields((current) => ({
      ...current,
      [endpointName]: [],
    }));

    setSuccess(
      `${selectedFields.length} field dari ${endpointName} diterapkan ke Data Mapping.`
    );
  }

  function parameterKeyFromName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();
}

  function updateParameter(
    index: number,
    key: keyof Parameter,
    value: string | number | boolean
  ) {
    setParameters((current) =>
      current.map((item, i) => {
        if (i !== index) return item;

        if (key === "name" && protocol === "http_push") {
          const nextName = String(value);
          const previousGenerated = parameterKeyFromName(item.name);
          const nextGenerated = parameterKeyFromName(nextName);

          return {
            ...item,
            name: nextName,
            code:
              !item.code || item.code === previousGenerated
                ? nextGenerated
                : item.code,
            externalKey:
              !item.externalKey || item.externalKey === previousGenerated
                ? nextGenerated
                : item.externalKey,
          };
        }

        return { ...item, [key]: value };
      })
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

  function getPushExternalKey(parameter: Parameter) {
    const category = parameter.dataCategory;
    const key = parameter.externalKey
      .trim()
      .replace(/^\$\.?/, "")
      .replace(/^data\.?/, "");

    if (!key) return "";
    return key === category || key.startsWith(`${category}.`) || key.startsWith(`${category}[`)
      ? key
      : `${category}.${key}`;
  }

  function setNestedSampleValue(target: Record<string, unknown>, path: string, value: unknown) {
    const tokens = path.match(/[^.[\]]+|\[(?:\d+|"[^"]+"|'[^']+')\]/g) || [];
    let current: Record<string, unknown> = target;

    for (let index = 0; index < tokens.length; index++) {
      const token = tokens[index];
      const key = token.startsWith("[")
        ? token.slice(1, -1).replace(/^['"]|['"]$/g, "")
        : token;

      if (index === tokens.length - 1) {
        current[key] = value;
        return;
      }

      const next = current[key];
      if (!next || typeof next !== "object" || Array.isArray(next)) {
        current[key] = {};
      }
      current = current[key] as Record<string, unknown>;
    }
  }

  function getPushMappingSignature() {
    return JSON.stringify({
      deviceKey: device.deviceKey,
      parameters: parameters.map((parameter) => ({
        code: parameter.code,
        dataCategory: parameter.dataCategory,
        externalKey: getPushExternalKey(parameter),
        dataType: parameter.dataType,
      })),
    });
  }

  function resolvePushSamplePath(data: unknown, externalKey: string): unknown {
    let path = externalKey.trim()
      .replace(/^\$\.?/, "")
      .replace(/^data\.?/, "");

    const tokens = path.match(/[^.[\]]+|\[(?:\d+|"[^"]+"|'[^']+')\]/g) || [];

    let current: unknown = data;

    for (const token of tokens) {
      const key = token.startsWith("[")
        ? token.slice(1, -1).replace(/^["']|["']$/g, "")
        : token;

      if (
        current === null ||
        current === undefined ||
        typeof current !== "object"
      ) {
        return undefined;
      }

      current = (current as Record<string, unknown>)[key];
    }

    return current;
  }

  function runPushSampleTest() {
    const rawSample = pushSamplePayload.trim() ||
      JSON.stringify(samplePayload, null, 2);

    try {
      const parsed: unknown = JSON.parse(rawSample);

      if (
        !parsed ||
        typeof parsed !== "object" ||
        Array.isArray(parsed)
      ) {
        throw new Error("Root JSON harus berupa object.");
      }

      const payload = parsed as Record<string, unknown>;
      const deviceInfo = payload.device;

      if (
        !deviceInfo ||
        typeof deviceInfo !== "object" ||
        Array.isArray(deviceInfo)
      ) {
        throw new Error("Field device harus berupa object.");
      }

      const receivedDeviceKey = (
        deviceInfo as Record<string, unknown>
      ).deviceKey;

      if (
        typeof receivedDeviceKey !== "string" ||
        receivedDeviceKey !== device.deviceKey
      ) {
        throw new Error(
          "device.deviceKey harus sama dengan Device ID yang dikonfigurasi."
        );
      }

      const data = payload.data;

      if (
        !data ||
        typeof data !== "object" ||
        Array.isArray(data)
      ) {
        throw new Error("Field data harus berupa object.");
      }

      if (parameters.length === 0) {
        throw new Error("Belum ada parameter mapping.");
      }

      for (const parameter of parameters) {
        if (!parameter.externalKey.trim()) {
          throw new Error(
            `External Key untuk ${parameter.name || parameter.code} kosong.`
          );
        }

        if (parameter.dataType === "json") {
          throw new Error(
            `${parameter.name}: tipe JSON belum didukung oleh REST Push ingest.`
          );
        }

        const jsonPath = getPushExternalKey(parameter);
        const value = resolvePushSamplePath(data, jsonPath);

        if (value === undefined || value === null) {
          throw new Error(
            `JSON Path "data.${jsonPath}" tidak ditemukan pada payload.`
          );
        }

        let valid = false;

        switch (parameter.dataType) {
          case "string":
            valid = typeof value === "string";
            break;
          case "number":
            valid = typeof value === "number" && Number.isFinite(value);
            break;
          case "integer":
            valid = typeof value === "number" && Number.isInteger(value);
            break;
          case "boolean":
            valid = typeof value === "boolean";
            break;
        }

        if (!valid) {
          throw new Error(
            `${parameter.name}: nilai "${parameter.externalKey}" tidak sesuai tipe ${parameter.dataType}.`
          );
        }
      }

      setPushSampleResult({
        success: true,
        message: `${parameters.length} parameter berhasil divalidasi.`,
        mappingSignature: getPushMappingSignature(),
        sampleSignature: rawSample,
      });

      setPushSamplePayload(rawSample);
    } catch (error) {
      setPushSampleResult({
        success: false,
        message: error instanceof Error
          ? error.message
          : "Sample payload tidak valid.",
        mappingSignature: getPushMappingSignature(),
        sampleSignature: rawSample,
      });
    }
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

    if (currentStage === 4 && protocol === "rest") {
      const activeEndpoints = endpoints.filter((item) => item.enabled);

      if (activeEndpoints.length === 0) {
        return "Minimal satu endpoint harus aktif.";
      }

      const untestedEndpoint = activeEndpoints.find(
        (item) => !endpointTestResults[item.name]?.success
      );

      if (untestedEndpoint) {
        return `Uji koneksi endpoint "${untestedEndpoint.name}" terlebih dahulu.`;
      }

      return null;
    }

    if (currentStage === (protocol === "rest" ? 5 : 4)) {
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

    setStage((current) =>
      Math.min(current + 1, protocol === "rest" ? 6 : 5)
    );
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
          fieldMappings: fieldMappings[endpoint.name] ?? [],
        })),
      },
      parameters: parameters.map((parameter) => ({
        code: parameter.code,
        name: parameter.name,
        dataType: parameter.dataType,
        dataCategory: parameter.dataCategory,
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
        transport: pushConfig.transport,
        authMethod: pushConfig.authMethod,
      },
      parameters: parameters.map((parameter) => ({
        code: parameter.code,
        name: parameter.name,
        dataType: parameter.dataType,
        dataCategory: parameter.dataCategory,
        unit: parameter.unit || undefined,
        description: parameter.description || undefined,
        externalKey: getPushExternalKey(parameter),
        priority: parameter.priority,
        isPrimary: parameter.isPrimary,
      })),
    };
  }

  function buildEditPayload() {
    if (protocol === "rest") {
      const payload = buildRestPayload();
      return {
        ...payload,
        protocol: "rest",
        connection: { ...payload.connection, protocol: "rest" },
      };
    }
    if (protocol === "http_push") return buildPushPayload();
    if (protocol === "mqtt") {
      return {
        protocol: "mqtt",
        device,
        connection: { name: connection.name || "MQTT Connection", protocol: "mqtt", mqttConfig },
        topics: [],
        parameters: parameters.map((parameter) => ({ ...parameter })),
      };
    }
    return {
      protocol,
      device,
      connection: { name: connection.name || "Modbus Connection", protocol, modbusConfig },
      registers: existingRegisters,
      parameters: parameters.map((parameter) => ({ ...parameter })),
    };
  }

  async function testConnection(deviceId: string) {
    setTesting(true);
    setTestResult(null);

    try {
      const response = await fetch(
        `/api/rest-pull/devices/${deviceId}/test-connection`,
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

    const stagesToValidate =
      protocol === "rest" ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4];

    for (const i of stagesToValidate) {
      const validation = validateStage(i);

      if (validation) {
        setStage(i);
        setError(validation);
        return;
      }
    }

    if (!deviceId && protocol !== "rest" && protocol !== "http_push") {
      setError(
        `${protocol.toUpperCase()} belum didukung untuk pembuatan device baru.`
      );
      return;
    }

    const confirmed = window.confirm(
      deviceId
        ? `Simpan perubahan konfigurasi ${device.name}?`
        : `Simpan device ${device.name} menggunakan ${protocol.toUpperCase()}?`
    );

    if (!confirmed) return;

    setSaving(true);

    try {
      const payload = deviceId
        ? buildEditPayload()
        : protocol === "http_push"
          ? buildPushPayload()
          : buildRestPayload();

      const response = await fetch(
        deviceId
          ? `/api/admin/devices/${encodeURIComponent(deviceId)}/configuration`
          : "/api/devices",
        {
          method: deviceId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Gagal menyimpan device."
        );
      }

      if (deviceId) {
        setSavedDeviceId(deviceId);
        setSuccess(`Perubahan konfigurasi ${device.name} berhasil disimpan.`);
        setStage(protocol === "rest" ? 7 : 6);
        return;
      }

      const createdDeviceId = result.data?.deviceId;

      if (!createdDeviceId) {
        throw new Error("Server tidak mengembalikan Device ID.");
      }

      setSavedDeviceId(createdDeviceId);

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

      // Update DeviceConnections status after saving REST Pull configuration.
      await testConnection(createdDeviceId);

      setSuccess(
        "Device REST Pull berhasil disimpan setelah seluruh endpoint berhasil diuji."
      );
      setStage(7);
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

  // JSON contoh hanya dibentuk dari parameter Data Mapping.
  const sampleData: Record<string, unknown> = {};

  for (const parameter of parameters) {
    const fullPath = getPushExternalKey(parameter);
    const categoryPrefix = `${parameter.dataCategory}.`;

    const nestedPath = fullPath.startsWith(categoryPrefix)
      ? fullPath.slice(categoryPrefix.length)
      : "";

    if (!nestedPath || !parameter.code.trim()) continue;

    let sampleValue: unknown;

    switch (parameter.dataType) {
      case "boolean":
        sampleValue = false;
        break;
      case "string":
        sampleValue = "";
        break;
      case "integer":
      case "number":
        sampleValue = 0;
        break;
      case "json":
        sampleValue = {};
        break;
      default:
        sampleValue = null;
    }

    if (
      !sampleData[parameter.dataCategory] ||
      typeof sampleData[parameter.dataCategory] !== "object"
    ) {
      sampleData[parameter.dataCategory] = {};
    }

    setNestedSampleValue(
      sampleData[parameter.dataCategory] as Record<string, unknown>,
      nestedPath,
      sampleValue
    );
  }

  const samplePayload = {
    device: {
      deviceKey: device.deviceKey || "YOUR_DEVICE_ID",
    },
    connection: {
      protocol: "http_push",
    },
    timestamp: {
      device: new Date().toISOString(),
    },
    data: sampleData,
  };

  const curlExample =
    `curl -X POST ${pushConfig.transport}://YOUR_NEXFIC_HOST:3000${ingestPath} \\\n` +
    `  -H "Content-Type: application/json" \\\n` +
    (pushConfig.authMethod === "bearer"
      ? `  -H "Authorization: Bearer ${generatedApiKey || "YOUR_API_KEY"}" \\\n`
      : `  -H "X-API-Key: ${generatedApiKey || "YOUR_API_KEY"}" \\\n`) +
    `  -d '${JSON.stringify(samplePayload, null, 2)}'`;

  const isSupportedProtocol =
    protocol === "rest" || protocol === "http_push";

  const activeStages = protocol === "rest" ? restPullStages : stages;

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
            {deviceId ? "Edit Device" : "Add New Device"}
          </h1>
          <p className="text-sm text-slate-500">
            Configure device connection and telemetry mapping.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-medium">
            Step {stage + 1} of {activeStages.length}
          </span>
          <span className="text-sm text-slate-500">
            {Math.round(((stage + 1) / activeStages.length) * 100)}%
          </span>
        </div>

        <div className="mb-4 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-blue-600 transition-all"
            style={{
              width: `${((stage + 1) / activeStages.length) * 100}%`,
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-8">
          {activeStages.map((name, index) => (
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
                    <label className="text-sm"><TooltipLabel label="Verify TLS certificate" /></label>
                  </div>
                </div>
              </div>
            )}

            {protocol === "http_push" && (
              <RestPushConfigPanel
                ingestPath={ingestPath}
                config={pushConfig}
                onChange={updatePushConfig}
                FieldComponent={Field}
                SelectFieldComponent={SelectField}
                NoticeComponent={Notice}
              />
            )}

            {protocol === "mqtt" && (
              <MqttConfigPanel
                config={mqttConfig}
                onChange={updateMqttConfig}
              />
            )}

            {(protocol === "modbus_tcp" || protocol === "modbus_rtu") && (
              <ModbusConfigPanel
                protocol={protocol}
                config={modbusConfig}
                onChange={updateModbusConfig}
              />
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
                      <SelectField
                        label="Data Category"
                        value={endpoint.dataCategory}
                        onChange={(v) =>
                          updateEndpoint(index, "dataCategory", v)
                        }
                        options={[
                          { label: "Telemetry", value: "telemetry" },
                          { label: "Device Information", value: "device_info" },
                          { label: "Operational Data", value: "operational" },
                          { label: "Events", value: "events" },
                        ]}
                      />
                    </div>

                    <div className="flex flex-wrap gap-5">
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={endpoint.isRequired}
                          onChange={(e) =>
                            updateEndpoint(index, "isRequired", e.target.checked)
                          }
                        />
                        Required endpoint
                      </label>

                      {(endpoint.dataCategory === "device_info" ||
                        endpoint.dataCategory === "operational" ||
                        endpoint.dataCategory === "events") && (
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={endpoint.historyEnabled}
                            onChange={(e) =>
                              updateEndpoint(index, "historyEnabled", e.target.checked)
                            }
                          />
                          Store History
                        </label>
                      )}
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
                      <TooltipLabel label="Endpoint enabled" />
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
                  REST Push menerima satu payload JSON dengan empat kelompok data. Field di dalam setiap kelompok akan dicocokkan dengan mapping pada tahap Data Mapping.
                </Notice>

                <div className="rounded-lg bg-slate-950 p-4 text-sm text-slate-100">
                  <pre className="overflow-x-auto whitespace-pre-wrap">
{JSON.stringify(samplePayload, null, 2)}
                  </pre>
                </div>

                <p className="text-sm text-slate-500">
                  Payload aktual mengikuti empat kategori di atas. Wizard membentuk path mapping, misalnya telemetry.voltage_l1, secara otomatis.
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

        {stage === 4 && protocol === "rest" && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold">Connection Test</h2>
              <p className="text-sm text-slate-500">
                Uji setiap endpoint aktif sebelum melanjutkan ke Data Mapping.
              </p>
            </div>

            <Notice type="info">
              Respons endpoint yang berhasil diuji akan digunakan pada Data Mapping.
              Perubahan konfigurasi akan menghapus hasil tes sebelumnya.
            </Notice>

            <div className="space-y-3">
              {endpoints.map((endpoint, index) => {
                if (!endpoint.enabled) return null;
                const result = endpointTestResults[endpoint.name];

                return (
                  <div key={endpoint.name}
                    className="space-y-3 rounded-lg border border-slate-200 p-4 dark:border-slate-700">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-medium">{endpoint.name}</h3>
                        <p className="text-xs text-slate-500">
                          {endpoint.method} {endpoint.path}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={testingEndpointIndex !== null}
                        onClick={() => testRestEndpoint(index)}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
                        {testingEndpointIndex === index
                          ? "Testing..."
                          : result?.success ? "Test Again" : "Test Endpoint"}
                      </button>
                    </div>
                    {result && (
                      <Notice type={result.success ? "success" : "error"}>
                        {result.message}
                      </Notice>
                    )}
                  </div>
                );
              })}
            </div>

            <p className="text-xs text-slate-500">
              Berhasil diuji:{" "}
              {endpoints.filter(
                (item) => item.enabled && endpointTestResults[item.name]?.success
              ).length}
              {" / "}
              {endpoints.filter((item) => item.enabled).length} endpoint aktif.
            </p>
          </div>
        )}

        {((protocol === "rest" && stage === 5) ||
          (protocol !== "rest" && stage === 4)) && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold">Data Mapping</h2>
              <p className="text-sm text-slate-500">
                Petakan field dari setiap endpoint sesuai kategori datanya.
              </p>
            </div>

            {protocol === "http_push" && (
              <div className="space-y-3 rounded-lg border border-blue-200 bg-blue-50/60 p-4 dark:border-blue-900 dark:bg-blue-950/20">
                <div>
                  <h3 className="font-semibold">Struktur JSON REST Push</h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    Setiap parameter dikelompokkan otomatis berdasarkan Data Category. Isi External Key dengan nama field di dalam kategorinya.
                  </p>
                </div>
                <pre className="overflow-x-auto rounded-md bg-slate-950 p-3 text-xs leading-5 text-green-300">{JSON.stringify(samplePayload, null, 2)}</pre>
                <p className="text-xs text-slate-500">
                  Contoh path: telemetry.voltage_l1, device_info.model, operational.status, events.over_voltage.
                </p>
              </div>
            )}

            {protocol === "rest" && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold">Sumber Data</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Periksa JSON Response dan pilih field untuk dipetakan.
                  </p>
                </div>
                {endpoints
                  .filter((endpoint) => endpoint.enabled)
                  .map((endpoint) => (
                  <RestPullDiscoveryPanel
                    key={endpoint.name}
                    endpointName={endpoint.name}
                    responseBody={endpointResponses[endpoint.name]}
                    discovery={endpointDiscovery[endpoint.name]}
                    testing={false}
                    selectedFieldIds={selectedDiscoveryFields[endpoint.name] ?? []}
                    onDiscover={() => discoverRestEndpoint(endpoint.name)}
                    onSelectSupported={(ids) =>
                      setSelectedDiscoveryFields((current) => ({
                        ...current,
                        [endpoint.name]: ids,
                      }))
                    }
                    onToggle={(id) => toggleDiscoveryField(endpoint.name, id)}
                    onApply={() => applyDiscoveredFields(endpoint.name)}
                  />
                ))}
              </div>
            )}

            {protocol === "rest" && endpoints.some((endpoint) => endpoint.enabled && endpoint.dataCategory !== "telemetry") && (
              <div className="space-y-4 border-t border-slate-200 pt-5 dark:border-slate-700">
                <h3 className="font-semibold">Mapping Non-Telemetry</h3>
                {endpoints.filter((endpoint) => endpoint.enabled && endpoint.dataCategory !== "telemetry").map((endpoint) => {
                  const mappings = fieldMappings[endpoint.name] ?? [];
                  const categoryLabel = {
                    device_info: "Device Information",
                    operational: "Operational",
                    events: "Events",
                    telemetry: "Telemetry",
                  }[endpoint.dataCategory];
                  return (
                    <section key={endpoint.name} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="font-semibold">{endpoint.name}</h4>
                          <p className="text-xs text-slate-500">{categoryLabel} · {mappings.length} field dipetakan</p>
                        </div>
                      </div>
                      {mappings.length === 0 ? (
                        <p className="text-sm text-slate-500">Belum ada field. Pilih field dari JSON Response di atas.</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm">
                            <thead><tr className="border-b text-xs text-slate-500"><th className="py-2 pr-3">Target Field</th><th className="py-2 pr-3">Source Field</th><th className="py-2 pr-3">Type</th><th className="py-2">JSONPath</th></tr></thead>
                            <tbody>{mappings.map((mapping, index) => (
                              <tr key={`${mapping.fieldKey}-${index}`} className="border-b last:border-0">
                                <td className="py-2 pr-3"><input className={inputClass} value={mapping.fieldKey} onChange={(event) => updateEndpointFieldMapping(endpoint.name, index, "fieldKey", event.target.value)} /></td>
                                <td className="py-2 pr-3"><input className={inputClass} value={mapping.fieldName} onChange={(event) => updateEndpointFieldMapping(endpoint.name, index, "fieldName", event.target.value)} /></td>
                                <td className="py-2 pr-3">{mapping.dataType}</td>
                                <td className="py-2"><input className={`${inputClass} font-mono text-xs`} value={mapping.jsonPath} onChange={(event) => updateEndpointFieldMapping(endpoint.name, index, "jsonPath", event.target.value)} /></td>
                              </tr>
                            ))}</tbody>
                          </table>
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            )}

            {protocol === "rest" ? (
              <>
                <div className="border-t border-slate-200 pt-5 dark:border-slate-700">
                  <h3 className="font-semibold">Parameter Mapping</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Atur nama parameter dan satuannya. Code, tipe data, endpoint, dan JSONPath sudah diisi otomatis.
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {parameters.length} parameter terdaftar
                  </p>
                </div>

                {parameters.length === 0 && (
                  <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500 dark:bg-slate-900">
                    Belum ada parameter. Pilih field dari JSON Response, lalu klik Tambahkan Parameter.
                  </p>
                )}

                <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="min-w-[680px]">
                    <div className="grid grid-cols-[minmax(150px,1fr)_minmax(200px,1.4fr)_minmax(100px,0.6fr)_40px] gap-3 border-b border-slate-200 bg-slate-50 px-3 py-3 text-xs font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-900">
                      <span>Source Field</span>
                      <span>Nama Parameter</span>
                      <span>Unit</span>
                      <span></span>
                    </div>

                    {parameters.map((parameter, index) => (
                      <div
                        key={`${parameter.code}-${index}`}
                        className="border-b border-slate-200 last:border-b-0 dark:border-slate-700"
                      >
                        <div className="grid grid-cols-[minmax(150px,1fr)_minmax(200px,1.4fr)_minmax(100px,0.6fr)_40px] items-center gap-3 px-3 py-3">
                          <div className="min-w-0">
                            <p className="break-all text-sm font-semibold">
                              {parameter.externalKey || parameter.code}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {parameter.endpointName} · {parameter.dataType}
                            </p>
                          </div>

                          <input
                            type="text"
                            aria-label={`Nama parameter ${index + 1}`}
                            value={parameter.name}
                            onChange={(e) =>
                              updateParameter(index, "name", e.target.value)
                            }
                            placeholder="Nama parameter"
                            required
                            className="w-full min-w-0 rounded-md border border-slate-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-blue-500 dark:border-slate-700"
                          />

                          <input
                            type="text"
                            aria-label={`Unit parameter ${index + 1}`}
                            value={parameter.unit}
                            onChange={(e) =>
                              updateParameter(index, "unit", e.target.value)
                            }
                            placeholder="V, A, kW"
                            className="w-full min-w-0 rounded-md border border-slate-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-blue-500 dark:border-slate-700"
                          />

                          <button
                            type="button"
                            onClick={() => removeParameter(index)}
                            className="flex h-9 w-9 items-center justify-center rounded-md text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                            title="Hapus parameter"
                            aria-label={`Hapus parameter ${parameter.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <details className="px-3 pb-3">
                          <summary className="cursor-pointer text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400">
                            Pengaturan Lanjutan
                          </summary>

                          <div className="mt-3 grid gap-3 rounded-lg bg-slate-50 p-3 md:grid-cols-2 dark:bg-slate-900">
                            <Field
                              label="Parameter Code"
                              value={parameter.code}
                              onChange={(v) =>
                                updateParameter(index, "code", v)
                              }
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

                            <SelectField
                              label="Source Endpoint"
                              value={parameter.endpointName}
                              onChange={(v) =>
                                updateParameter(index, "endpointName", v)
                              }
                              options={endpoints
                                .filter((item) => item.enabled)
                                .map((item) => ({
                                  label: item.name,
                                  value: item.name,
                                }))}
                            />

                            <Field
                              label="External Key"
                              value={parameter.externalKey}
                              onChange={(v) =>
                                updateParameter(index, "externalKey", v)
                              }
                            />

                            <Field
                              label="JSONPath"
                              value={parameter.jsonPath}
                              onChange={(v) =>
                                updateParameter(index, "jsonPath", v)
                              }
                              required
                            />

                            <Field
                              label="Value Transform"
                              value={parameter.valueTransform}
                              onChange={(v) =>
                                updateParameter(index, "valueTransform", v)
                              }
                              placeholder="Opsional"
                            />

                            <Field
                              label="Priority"
                              type="number"
                              value={parameter.priority}
                              onChange={(v) =>
                                updateParameter(index, "priority", Number(v))
                              }
                            />

                            <TextAreaField
                              label="Description"
                              value={parameter.description}
                              onChange={(v) =>
                                updateParameter(index, "description", v)
                              }
                              placeholder="Keterangan parameter..."
                              rows={2}
                            />

                            <label className="flex items-center gap-2 text-sm md:col-span-2">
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
                              <TooltipLabel label="Jadikan sumber utama" />
                            </label>
                          </div>
                        </details>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <>
            {parameters.map((parameter, index) => (
              <div
                key={`${parameter.code}-${index}`}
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
                      aria-label={`Hapus parameter ${parameter.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {protocol === "http_push" ? (
                  <>
                    <div className="overflow-x-auto pb-2">
                      <div className="relative min-w-[1280px]">
                        <div className="grid grid-cols-[minmax(190px,1.5fr)_minmax(130px,1fr)_minmax(100px,0.8fr)_minmax(165px,1.2fr)_minmax(90px,0.6fr)_minmax(145px,0.9fr)_minmax(160px,1fr)] items-end gap-3">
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
                            placeholder="V, A, kW"
                          />

                          <SelectField
                            label="Category"
                            value={parameter.dataCategory}
                            onChange={(v) =>
                              updateParameter(
                                index,
                                "dataCategory",
                                v as Parameter["dataCategory"]
                              )
                            }
                            options={[
                              { label: "Telemetry", value: "telemetry" },
                              { label: "Device Information", value: "device_info" },
                              { label: "Operational", value: "operational" },
                              { label: "Events", value: "events" },
                            ]}
                          />

                          <Field
                            label="Priority"
                            type="number"
                            value={parameter.priority}
                            onChange={(v) =>
                              updateParameter(index, "priority", Number(v))
                            }
                          />

                          <label className="flex min-h-10 items-center gap-2 pb-2 text-sm">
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
                            <TooltipLabel label="Primary Source" />
                          </label>
                          <details className="w-full">
                            <summary className="cursor-pointer list-none rounded-md border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200">
                              Advanced Settings
                            </summary>
                            <div className="absolute left-0 top-full z-30 mt-2 w-full rounded-lg border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                              <div className="grid grid-cols-2 gap-3">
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
                              label="External Key"
                              value={parameter.externalKey}
                              onChange={(v) =>
                                updateParameter(index, "externalKey", v)
                              }
                              placeholder="voltage_l1"
                              required
                              help={`Nama field di dalam kategori ${parameter.dataCategory}. Path yang dikirim ke ingest: data.${getPushExternalKey(parameter) || `${parameter.dataCategory}.<field>`}.`}
                            />

                            <div className="col-span-2">
                              <TextAreaField
                                label="Description"
                                value={parameter.description}
                                onChange={(v) =>
                                  updateParameter(index, "description", v)
                                }
                                placeholder="Keterangan parameter..."
                                rows={2}
                              />
                            </div>
                              </div>
                            </div>
                          </details>
                        </div>
                      </div>
                    </div>

                  </>
                ) : (
                  <>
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

                      <Field
                        label="Register / Source Address"
                        value={parameter.externalKey}
                        onChange={(v) =>
                          updateParameter(index, "externalKey", v)
                        }
                        placeholder="40001"
                      />

                      <Field
                        label="Priority"
                        type="number"
                        value={parameter.priority}
                        onChange={(v) =>
                          updateParameter(index, "priority", Number(v))
                        }
                      />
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
                      <TooltipLabel label="Primary source" />
                    </label>
                  </>
                )}
              </div>
            ))}

              </>
            )}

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
                External Key diisi relatif terhadap kategori. Contoh: kategori Telemetry + External Key voltage_l1 akan dipetakan ke data.telemetry.voltage_l1.
              </Notice>
            )}
          </div>
        )}

        {stage === 5 && protocol === "http_push" && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold">
                {protocol === "http_push"
                  ? "Review & Save"
                  : "Connection Test"}
              </h2>
              <p className="text-sm text-slate-500">
                {protocol === "http_push"
                  ? deviceId ? "Perbarui konfigurasi REST Push pada perangkat yang sama." : "Simpan device untuk membuat API Key dan memperoleh instruksi integrasi."
                  : "Simpan device dan jalankan pengujian koneksi."}
              </p>
            </div>

            {protocol === "http_push" && (
              <>
                <Notice type="success">
                  {deviceId
                    ? "REST Push siap diperbarui. Perubahan akan disimpan pada perangkat yang sama."
                    : "REST Push siap dibuat. Server akan membuat API Key, mengenkripsinya, dan menyimpan parameter mapping."}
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

                <div className="space-y-3 rounded-lg border border-slate-200 p-4 dark:border-slate-700">
                  <div>
                    <h3 className="font-semibold">Sample Payload Validation</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Masukkan contoh JSON yang akan dikirim perangkat.
                      Pengujian dilakukan lokal dan tidak mengirim data ke server.
                    </p>
                  </div>

                  <textarea
                    value={
                      pushSamplePayload ||
                      JSON.stringify(samplePayload, null, 2)
                    }
                    onChange={(event) => {
                      setPushSamplePayload(event.target.value);
                      setPushSampleResult(null);
                    }}
                    rows={12}
                    spellCheck={false}
                    className="w-full rounded-lg border border-slate-300 bg-slate-950 p-3 font-mono text-xs text-green-300 outline-none focus:border-blue-500 dark:border-slate-700"
                  />

                  <button
                    type="button"
                    onClick={runPushSampleTest}
                    className="rounded-lg border border-blue-600 px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800"
                  >
                    Validate Sample Payload
                  </button>

                  {pushSampleResult && (
                    <div
                      className={`rounded-lg border p-3 text-sm ${
                        pushSampleResult.success
                          ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "border-red-300 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300"
                      }`}
                    >
                      {pushSampleResult.message}
                    </div>
                  )}
                </div>
              </>
            )}

          </div>
        )}

        {stage === 6 && protocol === "rest" && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold">Review &amp; Save</h2>
              <p className="text-sm text-slate-500">
                Periksa konfigurasi sebelum device disimpan.
              </p>
            </div>

            <Notice type="success">
              Semua endpoint aktif berhasil diuji. Device belum disimpan ke database.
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
                  <p className="text-slate-500">Device Type</p>
                  <p className="font-medium">{device.deviceType}</p>
                </div>
                <div>
                  <p className="text-slate-500">Base URL</p>
                  <p className="break-all font-mono text-xs">{connection.baseUrl}</p>
                </div>
                <div>
                  <p className="text-slate-500">Authentication</p>
                  <p className="font-medium">{connection.authType}</p>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-700">
              <h3 className="font-semibold">Endpoints</h3>
              <div className="mt-3 space-y-3">
                {endpoints.filter((item) => item.enabled).map((endpoint) => (
                  <div key={endpoint.name}
                    className="flex flex-wrap justify-between gap-2 text-sm">
                    <div>
                      <p className="font-medium">{endpoint.name}</p>
                      <p className="break-all text-xs text-slate-500">
                        {endpoint.method} {endpoint.path}
                      </p>
                    </div>
                    <span className="text-emerald-600">Test successful</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-700">
              <h3 className="font-semibold">Parameter Mapping ({parameters.length})</h3>
              <div className="mt-3 space-y-2">
                {parameters.map((parameter, index) => (
                  <div key={`${parameter.code}-${index}`}
                    className="border-b border-slate-100 pb-2 text-sm last:border-0 dark:border-slate-800">
                    <p className="font-medium">{parameter.name} ({parameter.code})</p>
                    <p className="break-all text-xs text-slate-500">
                      {parameter.endpointName} · {parameter.jsonPath} · {parameter.unit || "No unit"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {stage === 6 && protocol === "http_push" && (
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
                  <label className="mb-1.5 block"><TooltipLabel label="Generated API Key" /></label>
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
                  <label className="mb-1.5 block"><TooltipLabel label="Ingest Endpoint" /></label>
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
                  <label className="mb-1.5 block">
                    <TooltipLabel label="Integration Example" />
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

        {stage === 7 && protocol === "rest" && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
              <h2 className="text-lg font-semibold">REST Pull Device Saved</h2>
            </div>

            <Notice type="success">
              Device berhasil disimpan setelah semua endpoint aktif lulus Connection Test.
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
                  <p className="break-all font-mono text-xs">{savedDeviceId}</p>
                </div>
                <div>
                  <p className="text-slate-500">Parameter Count</p>
                  <p className="font-medium">{parameters.length}</p>
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={testing}
              onClick={() => testConnection(savedDeviceId)}
              className="inline-flex items-center gap-2 rounded-lg border border-blue-200 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50">
              <Wifi className="h-4 w-4" />
              {testing ? "Testing..." : "Test Connection Again"}
            </button>

            {testResult && (
              <Notice type={testResult.success ? "success" : "error"}>
                {testResult.message}
              </Notice>
            )}
          </div>
        )}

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

        {((protocol === "rest" && stage < 6) || (protocol !== "rest" && stage < 5)) && (
          <button
            type="button"
            onClick={nextStage}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Continue
            <ArrowRight className="h-4 w-4" />
          </button>
        )}

        {stage === 5 && protocol === "http_push" && (
          <button
            type="button"
            disabled={
              saving ||
              !isSupportedProtocol ||
              (!deviceId && (
                !pushSampleResult?.success ||
                pushSampleResult.mappingSignature !== getPushMappingSignature() ||
                pushSampleResult.sampleSignature !==
                  (pushSamplePayload.trim() ||
                    JSON.stringify(samplePayload, null, 2))
              ))
            }
            onClick={saveDevice}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : deviceId ? "Save Changes" : "Save Device"}
          </button>
        )}

        {deviceId && stage === 5 && protocol !== "rest" && protocol !== "http_push" && (
          <button
            type="button"
            disabled={saving}
            onClick={saveDevice}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        )}

        {stage === 6 && protocol === "rest" && (
          <button
            type="button"
            disabled={saving || !isSupportedProtocol}
            onClick={saveDevice}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : deviceId ? "Save Changes" : "Save Device"}
          </button>
        )}

        {((protocol === "http_push" && stage === 6) ||
          (protocol === "rest" && stage === 7) ||
          (deviceId && protocol !== "rest" && stage === 6)) && (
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
