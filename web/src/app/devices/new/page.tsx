
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Info,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Wifi,
  RefreshCw,
  Database,
  Eye,
  EyeOff,
  Code2,
} from "lucide-react";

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
  enabled: boolean;
  sampleValue?: unknown;
  discovered: boolean;
  found: boolean;
};

type EndpointTest = {
  success: boolean;
  message: string;
  httpStatus?: number;
  responseTimeMs?: number;
  responseBody?: unknown;
  error?: string;
  testedAt?: string;
};

type AuthConfig = {
  username: string;
  password: string;
  token: string;
  apiKey: string;
  apiKeyHeader: string;
  loginUrl: string;
  loginMethod: "GET" | "POST";
  usernameField: string;
  passwordField: string;
  tokenJsonPath: string;
  tokenHeaderName: string;
};

type DiscoveryField = {
  sourceKey: string;
  externalKey: string;
  jsonPath: string;
  sampleValue: unknown;
  dataType: DataType;
};

const stages = [
  "Device Information",
  "Connection Setup",
  "API Endpoints",
  "Authentication",
  "Data Mapping",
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

const initialAuth: AuthConfig = {
  username: "",
  password: "",
  token: "",
  apiKey: "",
  apiKeyHeader: "X-API-Key",
  loginUrl: "",
  loginMethod: "POST",
  usernameField: "username",
  passwordField: "password",
  tokenJsonPath: "token",
  tokenHeaderName: "Authorization",
};

// ------------------------------------------------------
// HELPERS
// ------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function detectDataType(value: unknown): DataType {
  if (typeof value === "number") {
    return Number.isInteger(value) ? "integer" : "number";
  }

  if (typeof value === "boolean") return "boolean";
  if (typeof value === "string") return "string";

  return "json";
}

function createCode(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function escapeJsonPathKey(key: string) {
  if (/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key)) {
    return `.${key}`;
  }

  return `['${key.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}']`;
}

/**
 * Membaca responsePath sederhana seperti:
 * data.measurements
 * $.data.measurements
 * data[0].measurements
 */
function resolveResponsePath(
  source: unknown,
  responsePath: string,
): unknown {
  if (!responsePath.trim()) return source;

  const path = responsePath
    .trim()
    .replace(/^\$\.?/, "")
    .replace(/\[(\d+)\]/g, ".$1");

  if (!path) return source;

  return path.split(".").filter(Boolean).reduce<unknown>(
    (current, key) => {
      if (Array.isArray(current)) {
        return current[Number(key)];
      }

      if (isRecord(current)) {
        return current[key];
      }

      return undefined;
    },
    source,
  );
}

/**
 * API Discovery:
 * - Object biasa
 * - Nested object
 * - Array biasa
 * - Array CIRCUTOR: Name + Instantaneous
 */
function discoverFields(response: unknown): DiscoveryField[] {
  const discovered = new Map<string, DiscoveryField>();

  function addField(
    sourceKey: string,
    externalKey: string,
    jsonPath: string,
    sampleValue: unknown,
  ) {
    const id = `${sourceKey}::${jsonPath}`;

    if (discovered.has(id)) return;

    discovered.set(id, {
      sourceKey,
      externalKey,
      jsonPath,
      sampleValue,
      dataType: detectDataType(sampleValue),
    });
  }

  function walk(value: unknown, path: string): void {
    if (Array.isArray(value)) {
      const namedEntries = value.filter(
        (item) =>
          isRecord(item) &&
          typeof item.Name === "string" &&
          "Instantaneous" in item,
      );

      if (namedEntries.length > 0) {
        for (const item of namedEntries) {
          if (!isRecord(item)) continue;

          const name = String(item.Name);

          // JSONPath filter expression.
          // Backend perlu mendukung JSONPath filter.
          const escapedName = name.replace(/\\/g, "\\\\").replace(/"/g, '\\"');

          addField(
            name,
            name,
            `${path}[?(@.Name=="${escapedName}")].Instantaneous`,
            item.Instantaneous,
          );
        }

        return;
      }

      // Array umum: gunakan elemen pertama sebagai contoh struktur.
      // Path indeks ini perlu ditinjau jika urutan array berubah.
      if (value.length > 0) {
        walk(value[0], `${path}[0]`);
      }

      return;
    }

    if (!isRecord(value)) return;

    for (const [key, child] of Object.entries(value)) {
      const childPath = `${path}${escapeJsonPathKey(key)}`;

      if (isRecord(child) || Array.isArray(child)) {
        walk(child, childPath);
      } else {
        addField(key, key, childPath, child);
      }
    }
  }

  walk(response, "$");

  return Array.from(discovered.values());
}

function getParameterIdentity(parameter: Parameter) {
  return [
    parameter.endpointName,
    parameter.externalKey,
    parameter.jsonPath,
  ].join("::");
}

// ------------------------------------------------------
// REUSABLE FORM COMPONENTS
// ------------------------------------------------------

function FieldTooltip({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex items-center">
      <Info
        size={15}
        tabIndex={0}
        aria-label="Informasi field"
        className="cursor-help text-slate-400 transition hover:text-blue-600"
      />

      <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden w-64 -translate-x-1/2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-normal leading-5 text-white shadow-lg group-hover:block group-focus-within:block">
        {text}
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
  help,
  tooltip,
  disabled = false,
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  help?: string;
  tooltip?: string;
  disabled?: boolean;
}) {
  return (
    <label className="block space-y-2">
      <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
        {label}
        {required && <span className="text-red-500">*</span>}
        {tooltip && <FieldTooltip text={tooltip} />}
      </span>

      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
      />

      {help && (
        <span className="block text-xs leading-5 text-slate-500">
          {help}
        </span>
      )}
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  help,
  tooltip,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { label: string; value: string }[];
  help?: string;
  tooltip?: string;
}) {
  return (
    <label className="block space-y-2">
      <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
        {label}
        {tooltip && <FieldTooltip text={tooltip} />}
      </span>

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

      {help && (
        <span className="block text-xs leading-5 text-slate-500">
          {help}
        </span>
      )}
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
  tooltip,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  help?: string;
  tooltip?: string;
}) {
  return (
    <label className="block space-y-2">
      <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
        {label}
        {tooltip && <FieldTooltip text={tooltip} />}
      </span>

      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={rows}
        className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />

      {help && (
        <span className="block text-xs leading-5 text-slate-500">
          {help}
        </span>
      )}
    </label>
  );
}

// ------------------------------------------------------
// MAIN PAGE
// ------------------------------------------------------

export default function NewDevicePage() {
  const router = useRouter();

  const [stage, setStage] = useState(0);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [savedDeviceId, setSavedDeviceId] = useState("");
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
    error?: string;
    httpStatus?: number;
    endpoint?: string;
  } | null>(null);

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

  const [auth, setAuth] = useState<AuthConfig>({ ...initialAuth });

  const [parameters, setParameters] = useState<Parameter[]>([]);

  const [endpointTests, setEndpointTests] = useState<
    Record<string, EndpointTest>
  >({});

  const [expandedResponses, setExpandedResponses] = useState<
    Record<string, boolean>
  >({});

  const [showRawResponse, setShowRawResponse] = useState<
    Record<string, boolean>
  >({});

  const [discoveryMessage, setDiscoveryMessage] = useState("");

  const activeEndpoints = useMemo(
    () => endpoints.filter((endpoint) => endpoint.enabled),
    [endpoints],
  );

  const enabledParameters = useMemo(
    () => parameters.filter((parameter) => parameter.enabled),
    [parameters],
  );

  // ------------------------------------------------------
  // STATE UPDATERS
  // ------------------------------------------------------

  function updateDevice<K extends keyof typeof device>(
    key: K,
    value: (typeof device)[K],
  ) {
    setDevice((current) => ({ ...current, [key]: value }));
  }

  function updateConnection<K extends keyof typeof connection>(
    key: K,
    value: (typeof connection)[K],
  ) {
    setConnection((current) => ({ ...current, [key]: value }));
  }

  function updateAuth<K extends keyof AuthConfig>(
    key: K,
    value: AuthConfig[K],
  ) {
    setAuth((current) => ({ ...current, [key]: value }));
  }

  function updateEndpoint(
    index: number,
    key: keyof Endpoint,
    value: string | number | boolean,
  ) {
    const oldEndpoint = endpoints[index];
    if (!oldEndpoint) return;

    setEndpoints((current) =>
      current.map((endpoint, endpointIndex) =>
        endpointIndex === index
          ? { ...endpoint, [key]: value }
          : endpoint,
      ),
    );

    if (key === "name") {
      const oldName = oldEndpoint.name;

      setParameters((current) =>
        current.map((parameter) =>
          parameter.endpointName === oldName
            ? { ...parameter, endpointName: String(value) }
            : parameter,
        ),
      );

      setEndpointTests((current) => {
        const next = { ...current };
        next[String(value)] = next[oldName];
        delete next[oldName];
        return next;
      });
    }

    if (key === "enabled" && value === false) {
      const fallback = endpoints.find(
        (endpoint, endpointIndex) =>
          endpointIndex !== index &&
          endpoint.enabled &&
          endpoint.name.trim(),
      );

      setParameters((current) =>
        current.map((parameter) =>
          parameter.endpointName === oldEndpoint.name
            ? {
                ...parameter,
                endpointName: fallback?.name || "",
              }
            : parameter,
        ),
      );
    }
  }

  function addEndpoint() {
    setEndpoints((current) => {
      let index = current.length + 1;
      let name = `Endpoint ${index}`;

      while (current.some((endpoint) => endpoint.name === name)) {
        index += 1;
        name = `Endpoint ${index}`;
      }

      return [
        ...current,
        {
          ...initialEndpoint,
          name,
          path: "",
        },
      ];
    });
  }

  function removeEndpoint(index: number) {
    if (endpoints.length <= 1) return;

    const removed = endpoints[index];
    if (!removed) return;

    const remaining = endpoints.filter(
      (_, endpointIndex) => endpointIndex !== index,
    );

    const fallback = remaining.find(
      (endpoint) => endpoint.enabled && endpoint.name.trim(),
    );

    setEndpoints(remaining);

    setParameters((current) =>
      current.map((parameter) =>
        parameter.endpointName === removed.name
          ? {
              ...parameter,
              endpointName: fallback?.name || "",
              enabled: fallback ? parameter.enabled : false,
            }
          : parameter,
      ),
    );

    setEndpointTests((current) => {
      const next = { ...current };
      delete next[removed.name];
      return next;
    });
  }

  function updateParameter(
    index: number,
    key: keyof Parameter,
    value: string | number | boolean | unknown,
  ) {
    setParameters((current) =>
      current.map((parameter, parameterIndex) =>
        parameterIndex === index
          ? { ...parameter, [key]: value }
          : parameter,
      ),
    );
  }

  function addManualParameter() {
    const endpoint = activeEndpoints[0];

    setParameters((current) => [
      ...current,
      {
        code: "",
        name: "",
        dataType: "number",
        unit: "",
        description: "",
        endpointName: endpoint?.name || "",
        externalKey: "",
        jsonPath: "",
        valueTransform: "",
        priority: 1,
        isPrimary: true,
        enabled: true,
        discovered: false,
        found: true,
      },
    ]);
  }

  function removeParameter(index: number) {
    setParameters((current) =>
      current.filter((_, parameterIndex) => parameterIndex !== index),
    );
  }

  // ------------------------------------------------------
  // BUILD AUTHENTICATION CONFIGURATION
  // ------------------------------------------------------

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

  // ------------------------------------------------------
  // ENDPOINT TEST + AUTOMATIC DISCOVERY
  // ------------------------------------------------------

  async function testEndpoint(endpoint: Endpoint) {
    if (!endpoint.enabled) {
      setError(`Endpoint "${endpoint.name}" sedang dinonaktifkan.`);
      return;
    }

    if (!connection.baseUrl.trim()) {
      setError("Base URL wajib diisi terlebih dahulu.");
      return;
    }

    setTesting(endpoint.name);
    setError("");
    setSuccess("");
    setDiscoveryMessage("");

    try {
      const response = await fetch("/api/devices/test-endpoint", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
        body: JSON.stringify({
          connection: {
            baseUrl: connection.baseUrl.trim().replace(/\/+$/, ""),
            timeoutMs: Number(connection.timeoutMs),
            verifyTls: connection.verifyTls,
            authType: connection.authType,
            credentials: buildCredentials(),
          },
          endpoint: {
            name: endpoint.name,
            method: endpoint.method,
            path: endpoint.path,
            responseFormat: endpoint.responseFormat,
            responsePath: endpoint.responsePath,
          },
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        const message =
          result?.message ||
          result?.error ||
          `Endpoint test gagal. HTTP ${response.status}`;

        setEndpointTests((current) => ({
          ...current,
          [endpoint.name]: {
            success: false,
            message,
            error: result?.error,
            httpStatus: result?.data?.httpStatus ?? response.status,
            testedAt: new Date().toISOString(),
          },
        }));

        setError(`${endpoint.name}: ${message}`);
        return;
      }

      const responseBody =
        result.data?.responseBody ??
        result.data?.body ??
        result.data?.response;

      if (responseBody === undefined) {
        throw new Error(
          "Backend tidak mengembalikan responseBody. Periksa kontrak API test-endpoint.",
        );
      }

      const httpStatus = result.data?.httpStatus;
      const responseTimeMs = result.data?.responseTimeMs;

      setEndpointTests((current) => ({
        ...current,
        [endpoint.name]: {
          success: true,
          message: result.message || "Endpoint berhasil diuji.",
          httpStatus,
          responseTimeMs,
          responseBody,
          testedAt: new Date().toISOString(),
        },
      }));

      if (endpoint.responseFormat !== "json") {
        setDiscoveryMessage(
          `${endpoint.name}: response berhasil diterima, tetapi automatic discovery saat ini hanya mendukung JSON.`,
        );
        setSuccess(`${endpoint.name} berhasil diuji.`);
        return;
      }

      const selectedResponse = resolveResponsePath(
        responseBody,
        endpoint.responsePath,
      );

      if (selectedResponse === undefined) {
        throw new Error(
          `Response Path "${endpoint.responsePath}" tidak ditemukan pada response API.`,
        );
      }

      const discovered = discoverFields(selectedResponse);

      if (discovered.length === 0) {
        setDiscoveryMessage(
          `${endpoint.name}: response berhasil diterima, tetapi tidak ditemukan field scalar untuk mapping.`,
        );
        setSuccess(`${endpoint.name} berhasil diuji.`);
        return;
      }

      setParameters((current) => {
        const next = [...current];

        const existingForEndpoint = current.filter(
          (parameter) => parameter.endpointName === endpoint.name,
        );

        const existingByIdentity = new Map(
          existingForEndpoint.map((parameter) => [
            getParameterIdentity(parameter),
            parameter,
          ]),
        );

        const discoveredIdentities = new Set<string>();

        for (const field of discovered) {
          const identity = [
            endpoint.name,
            field.externalKey,
            field.jsonPath,
          ].join("::");

          discoveredIdentities.add(identity);

          const existing = existingByIdentity.get(identity);

          if (existing) {
            const index = next.findIndex(
              (parameter) =>
                getParameterIdentity(parameter) === identity,
            );

            if (index !== -1) {
              next[index] = {
                ...existing,
                sampleValue: field.sampleValue,
                dataType: field.dataType,
                found: true,
              };
            }

            continue;
          }

          const codeBase = createCode(field.sourceKey) || "parameter";

          let code = codeBase;
          let suffix = 2;

          while (
            next.some(
              (parameter) =>
                parameter.code.toLowerCase() === code.toLowerCase(),
            )
          ) {
            code = `${codeBase}_${suffix}`;
            suffix += 1;
          }

          next.push({
            code,
            name: field.sourceKey,
            dataType: field.dataType,
            unit: "",
            description: "",
            endpointName: endpoint.name,
            externalKey: field.externalKey,
            jsonPath: field.jsonPath,
            valueTransform: "",
            priority: 1,
            isPrimary: true,
            enabled: true,
            sampleValue: field.sampleValue,
            discovered: true,
            found: true,
          });
        }

        // Field lama tetap dipertahankan jika tidak ditemukan lagi.
        // Jangan menghapus konfigurasi user ketika API berubah.
        return next.map((parameter) => {
          if (parameter.endpointName !== endpoint.name) {
            return parameter;
          }

          const identity = getParameterIdentity(parameter);

          if (!parameter.discovered) return parameter;

          return {
            ...parameter,
            found: discoveredIdentities.has(identity),
          };
        });
      });

      setDiscoveryMessage(
        `${discovered.length} field ditemukan dari ${endpoint.name}. Konfigurasi parameter yang sudah ada tetap dipertahankan.`,
      );

      setSuccess(`${endpoint.name} berhasil diuji dan dianalisis.`);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menguji endpoint.";

      setEndpointTests((current) => ({
        ...current,
        [endpoint.name]: {
          success: false,
          message,
          testedAt: new Date().toISOString(),
        },
      }));

      setError(`${endpoint.name}: ${message}`);
    } finally {
      setTesting(null);
    }
  }

  async function testAllEndpoints() {
    setError("");

    for (const endpoint of activeEndpoints) {
      await testEndpoint(endpoint);
    }
  }

  // ------------------------------------------------------
  // VALIDATION
  // ------------------------------------------------------

  function validateStage(targetStage = stage): string | null {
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

      const names = endpoints.map((endpoint) =>
        endpoint.name.trim().toLowerCase(),
      );

      if (new Set(names).size !== names.length) {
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

          if (login.origin !== base.origin) {
            return "Login URL harus menggunakan origin yang sama dengan Base URL.";
          }
        } catch {
          return "Format Login URL tidak valid.";
        }
      }
    }

    if (targetStage === 4) {
      const untestedEndpoints = activeEndpoints.filter(
        (endpoint) => !endpointTests[endpoint.name]?.success,
      );

      if (untestedEndpoints.length > 0) {
        return `Uji semua endpoint aktif terlebih dahulu. Belum berhasil diuji: ${untestedEndpoints
          .map((endpoint) => endpoint.name)
          .join(", ")}.`;
      }

      for (const parameter of enabledParameters) {
        if (!parameter.code.trim()) {
          return "Parameter Code wajib diisi.";
        }

        if (!parameter.name.trim()) {
          return "Parameter Name wajib diisi.";
        }

        if (!parameter.endpointName.trim()) {
          return `Source Endpoint untuk "${parameter.name}" wajib dipilih.`;
        }

        if (!parameter.jsonPath.trim()) {
          return `JSON Path untuk "${parameter.name}" wajib diisi.`;
        }

        if (
          !endpoints.some(
            (endpoint) =>
              endpoint.name === parameter.endpointName &&
              endpoint.enabled,
          )
        ) {
          return `Endpoint aktif untuk parameter "${parameter.name}" tidak ditemukan.`;
        }
      }

      const codes = enabledParameters.map((parameter) =>
        parameter.code.trim().toLowerCase(),
      );

      if (new Set(codes).size !== codes.length) {
        return "Parameter Code harus unik.";
      }
    }

    return null;
  }

  // ------------------------------------------------------
  // NAVIGATION
  // ------------------------------------------------------

  function nextStage() {
    const validation = validateStage();

    if (validation) {
      setError(validation);
      return;
    }

    setError("");
    setSuccess("");
    setStage((current) => Math.min(current + 1, 5));
  }

  function previousStage() {
    if (savedDeviceId || saving || testing) return;

    setError("");
    setSuccess("");
    setStage((current) => Math.max(current - 1, 0));
  }

  // ------------------------------------------------------
  // BUILD PAYLOAD
  // ------------------------------------------------------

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

      // Hanya parameter aktif yang dikirim sebagai konfigurasi telemetry.
      parameters: enabledParameters.map((parameter) => ({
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
        enabled: parameter.enabled,
      })),
    };
  }

  // ------------------------------------------------------
  // CONNECTION TEST AFTER SAVE
  // ------------------------------------------------------

  async function testConnection(deviceId: string) {
    setTesting("connection");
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
      setTesting(null);
    }
  }

  // ------------------------------------------------------
  // SAVE DEVICE
  // ------------------------------------------------------

  async function saveAndTestDevice() {
    if (savedDeviceId) {
      await testConnection(savedDeviceId);
      return;
    }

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

    if (!confirmed) return;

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
          "API tidak memberikan deviceId. Periksa daftar perangkat sebelum mencoba menyimpan ulang.",
        );
      }

      setSavedDeviceId(deviceId);
      setSuccess("Perangkat berhasil disimpan. Menguji koneksi...");
      setStage(5);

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

  // ------------------------------------------------------
  // RENDER
  // ------------------------------------------------------

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 md:px-8">
      <div className="mx-auto max-w-6xl">

        {/* HEADER */}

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

        {/* PROGRESS */}

        <div className="mb-6 h-2 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-blue-600 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* STAGE NAVIGATION */}

        <div className="mb-6 grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
          {stages.map((item, index) => {
            const active = index === stage;
            const completed = index < stage;

            return (
              <button
                key={item}
                type="button"
                onClick={() => {
                  if (
                    index < stage &&
                    !savedDeviceId &&
                    !saving &&
                    !testing
                  ) {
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

        {/* MAIN CARD */}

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

            {/* STAGE 0: DEVICE INFORMATION */}

            {stage === 0 && (
              <div className="grid gap-5 md:grid-cols-2">
                <Field
                  label="Device Key"
                  value={device.deviceKey}
                  onChange={(value) => updateDevice("deviceKey", value)}
                  placeholder="e.g. CIRCUTOR-C6-001"
                  required
                  tooltip="Identifier unik untuk membedakan perangkat di dalam NEXFIC."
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

            {/* STAGE 1: CONNECTION SETUP */}

            {stage === 1 && (
              <div className="grid gap-5 md:grid-cols-2">
                <Field
                  label="Connection Name"
                  value={connection.name}
                  onChange={(value) => updateConnection("name", value)}
                  required
                />

                <SelectField
                  label="Protocol"
                  value="rest"
                  onChange={() => undefined}
                  options={[{ label: "REST API", value: "rest" }]}
                />

                <div className="md:col-span-2">
                  <Field
                    label="Base URL"
                    value={connection.baseUrl}
                    onChange={(value) => updateConnection("baseUrl", value)}
                    placeholder="http://192.168.0.108"
                    required
                    help="Example: http://192.168.0.108 or http://host.docker.internal:8080"
                    tooltip="Alamat utama API perangkat. Pastikan alamat dapat dijangkau dari backend NEXFIC."
                  />
                </div>

                <Field
                  label="Request Timeout (ms)"
                  type="number"
                  value={connection.timeoutMs}
                  onChange={(value) =>
                    updateConnection("timeoutMs", Number(value))
                  }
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
                      <span className="text-sm font-medium text-slate-800">
                        Verify TLS Certificate
                      </span>
                      <span className="block text-xs text-slate-500">
                        Validate HTTPS server certificate.
                      </span>
                    </span>
                  </label>
                </div>
              </div>
            )}

            {/* STAGE 2: API ENDPOINTS */}

            {stage === 2 && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-medium text-slate-900">
                      REST API Endpoints
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Define all API paths that NEXFIC will read.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addEndpoint}
                    className="inline-flex items-center gap-2 rounded-xl border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
                  >
                    <Plus size={16} />
                    Add Endpoint
                  </button>
                </div>

                {endpoints.map((endpoint, index) => (
                  <div
                    key={`${endpoint.name}-${index}`}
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
                          (method) => ({
                            label: method,
                            value: method,
                          }),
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
                        help="Path to the main data object inside the response."
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* STAGE 3: AUTHENTICATION */}

            {stage === 3 && (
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
                        placeholder="/api/v1/login"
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
                    Credential values are sent to the backend for endpoint
                    testing and secure storage. Do not expose credentials in
                    API responses or logs.
                  </p>
                </div>
              </div>
            )}

            {/* STAGE 4: DATA MAPPING */}

            {stage === 4 && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-medium text-slate-900">
                      Automatic API Discovery
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Test each endpoint. NEXFIC will discover API fields and
                      generate parameter forms automatically.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={testAllEndpoints}
                    disabled={Boolean(testing) || activeEndpoints.length === 0}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw
                      size={16}
                      className={testing ? "animate-spin" : ""}
                    />
                    Test All Endpoints
                  </button>
                </div>

                {/* ENDPOINT TEST CARDS */}

                <div className="space-y-4">
                  {endpoints.map((endpoint) => {
                    const result = endpointTests[endpoint.name];
                    const isExpanded = expandedResponses[endpoint.name];

                    return (
                      <div
                        key={endpoint.name}
                        className="overflow-hidden rounded-xl border border-slate-200"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-semibold text-slate-900">
                                {endpoint.name}
                              </h4>

                              <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">
                                {endpoint.method}
                              </span>

                              {result && (
                                <span
                                  className={`rounded-full px-2 py-1 text-[10px] font-medium ${
                                    result.success
                                      ? "bg-emerald-100 text-emerald-700"
                                      : "bg-red-100 text-red-700"
                                  }`}
                                >
                                  {result.success ? "Test Passed" : "Failed"}
                                </span>
                              )}
                            </div>

                            <p className="mt-1 break-all text-xs text-slate-500">
                              {endpoint.path}
                            </p>

                            {result?.httpStatus && (
                              <p className="mt-1 text-xs text-slate-500">
                                HTTP {result.httpStatus}
                                {result.responseTimeMs !== undefined
                                  ? ` · ${result.responseTimeMs} ms`
                                  : ""}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <label className="flex items-center gap-2 text-xs text-slate-600">
                              <input
                                type="checkbox"
                                checked={endpoint.enabled}
                                onChange={(event) => {
                                  const index = endpoints.findIndex(
                                    (item) => item.name === endpoint.name,
                                  );

                                  if (index !== -1) {
                                    updateEndpoint(
                                      index,
                                      "enabled",
                                      event.target.checked,
                                    );
                                  }
                                }}
                                className="accent-blue-600"
                              />
                              Enabled
                            </label>

                            <button
                              type="button"
                              onClick={() => testEndpoint(endpoint)}
                              disabled={!endpoint.enabled || Boolean(testing)}
                              className="inline-flex items-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                            >
                              <Wifi size={14} />
                              {testing === endpoint.name
                                ? "Testing..."
                                : result
                                  ? "Test Again"
                                  : "Test Endpoint"}
                            </button>
                          </div>
                        </div>

                        {result && (
                          <div className="border-t border-slate-100 bg-slate-50 p-4">
                            <div
                              className={`flex items-start gap-2 text-sm ${
                                result.success
                                  ? "text-emerald-700"
                                  : "text-red-700"
                              }`}
                            >
                              {result.success ? (
                                <CheckCircle2 size={17} className="mt-0.5" />
                              ) : (
                                <CircleAlert size={17} className="mt-0.5" />
                              )}

                              <p>{result.message}</p>
                            </div>

                            {result.success && (
                              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs text-slate-500">
                                  Response received
                                </span>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedResponses((current) => ({
                                      ...current,
                                      [endpoint.name]: !current[endpoint.name],
                                    }))
                                  }
                                  className="inline-flex items-center gap-2 text-xs font-medium text-blue-700 hover:text-blue-900"
                                >
                                  <Code2 size={14} />
                                  {isExpanded
                                    ? "Hide Response"
                                    : "View Response"}
                                </button>
                              </div>
                            )}

                            {isExpanded && result.success && (
                              <pre className="mt-3 max-h-80 overflow-auto rounded-lg bg-slate-950 p-4 text-xs leading-5 text-emerald-300">
                                {JSON.stringify(
                                  result.responseBody,
                                  null,
                                  2,
                                )}
                              </pre>
                            )}

                            {result.error && (
                              <p className="mt-2 text-xs text-red-700">
                                {result.error}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {discoveryMessage && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
                    <div className="flex items-start gap-2">
                      <Info size={17} className="mt-0.5 shrink-0" />
                      {discoveryMessage}
                    </div>
                  </div>
                )}

                {/* DISCOVERED PARAMETERS */}

                <div className="border-t border-slate-200 pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-slate-900">
                        Discovered Parameters
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        Rename each value and define its unit for NEXFIC.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={addManualParameter}
                      className="inline-flex items-center gap-2 rounded-xl border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
                    >
                      <Plus size={16} />
                      Add Custom Parameter
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-600">
                      {parameters.length} discovered/configured
                    </span>
                    <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-emerald-700">
                      {enabledParameters.length} enabled
                    </span>
                    <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-600">
                      {parameters.filter((p) => !p.found && p.discovered).length}{" "}
                      not found in latest test
                    </span>
                  </div>

                  {parameters.length === 0 && (
                    <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
                      <Database
                        size={30}
                        className="mx-auto text-slate-400"
                      />
                      <p className="mt-3 text-sm font-medium text-slate-700">
                        No parameters discovered yet
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Test an endpoint to automatically generate mapping
                        forms.
                      </p>
                    </div>
                  )}

                  <div className="mt-4 space-y-4">
                    {parameters.map((parameter, index) => (
                      <div
                        key={`${parameter.endpointName}-${parameter.externalKey}-${index}`}
                        className={`rounded-xl border p-4 ${
                          parameter.enabled
                            ? "border-slate-200 bg-white"
                            : "border-slate-200 bg-slate-50 opacity-75"
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-semibold text-slate-900">
                                {parameter.externalKey || "Custom Parameter"}
                              </h4>

                              {parameter.discovered && (
                                <span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-medium text-blue-700">
                                  API Discovered
                                </span>
                              )}

                              {!parameter.found && parameter.discovered && (
                                <span className="rounded-full bg-amber-100 px-2 py-1 text-[10px] font-medium text-amber-800">
                                  Not Found
                                </span>
                              )}
                            </div>

                            <p className="mt-1 break-all text-xs text-slate-500">
                              {parameter.endpointName || "No source endpoint"}
                              {" · "}
                              {parameter.jsonPath || "No JSON Path"}
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                              <input
                                type="checkbox"
                                checked={parameter.enabled}
                                onChange={(event) =>
                                  updateParameter(
                                    index,
                                    "enabled",
                                    event.target.checked,
                                  )
                                }
                                className="h-4 w-4 accent-blue-600"
                              />
                              Use this value
                            </label>

                            <button
                              type="button"
                              onClick={() => removeParameter(index)}
                              className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              title="Remove parameter"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>

                        <div className="mt-4 grid gap-4 md:grid-cols-2">
                          <Field
                            label="Parameter Code"
                            value={parameter.code}
                            onChange={(value) =>
                              updateParameter(index, "code", value)
                            }
                            placeholder="voltage_l1"
                            required={parameter.enabled}
                            tooltip="Identitas unik parameter untuk penyimpanan telemetry. Sebaiknya jangan diubah setelah data mulai tersimpan."
                          />

                          <Field
                            label="Parameter Name"
                            value={parameter.name}
                            onChange={(value) =>
                              updateParameter(index, "name", value)
                            }
                            placeholder="Voltage L1"
                            required={parameter.enabled}
                            tooltip="Nama yang akan ditampilkan di dashboard dan detail perangkat. Bebas ditentukan user."
                          />

                          <SelectField
                            label="Data Type"
                            value={parameter.dataType}
                            onChange={(value) =>
                              updateParameter(
                                index,
                                "dataType",
                                value as DataType,
                              )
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
                            tooltip="Satuan ditentukan user, misalnya V, A, kW, Hz, atau tanpa satuan."
                          />

                          <SelectField
                            label="Source Endpoint"
                            value={parameter.endpointName}
                            onChange={(value) =>
                              updateParameter(index, "endpointName", value)
                            }
                            options={[
                              { label: "Select endpoint", value: "" },
                              ...activeEndpoints.map((endpoint) => ({
                                label: endpoint.name,
                                value: endpoint.name,
                              })),
                            ]}
                          />

                          <Field
                            label="External Key"
                            value={parameter.externalKey}
                            onChange={(value) =>
                              updateParameter(index, "externalKey", value)
                            }
                            placeholder="Voltage"
                            tooltip="Nama key atau identitas asli dari API perangkat."
                          />

                          <div className="md:col-span-2">
                            <Field
                              label="JSON Path"
                              value={parameter.jsonPath}
                              onChange={(value) =>
                                updateParameter(index, "jsonPath", value)
                              }
                              placeholder="$.measurements.voltage"
                              required={parameter.enabled}
                              tooltip="Jalur untuk mengambil nilai dari response API. Untuk array CIRCUTOR, path menggunakan filter berdasarkan Name."
                            />
                          </div>

                          <Field
                            label="Value Transform (optional)"
                            value={parameter.valueTransform}
                            onChange={(value) =>
                              updateParameter(
                                index,
                                "valueTransform",
                                value,
                              )
                            }
                            placeholder="value / 1000"
                          />

                          <Field
                            label="Priority"
                            type="number"
                            value={parameter.priority}
                            onChange={(value) =>
                              updateParameter(
                                index,
                                "priority",
                                Number(value),
                              )
                            }
                          />

                          <div className="md:col-span-2">
                            <TextAreaField
                              label="Description"
                              value={parameter.description}
                              onChange={(value) =>
                                updateParameter(
                                  index,
                                  "description",
                                  value,
                                )
                              }
                              placeholder="Describe this parameter..."
                              rows={2}
                            />
                          </div>

                          <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3">
                            <label className="flex items-center gap-2 text-sm text-slate-600">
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

                            <div className="text-right text-xs text-slate-500">
                              Sample value:{" "}
                              <span className="font-mono font-medium text-slate-700">
                                {parameter.sampleValue === undefined
                                  ? "—"
                                  : typeof parameter.sampleValue === "object"
                                    ? JSON.stringify(parameter.sampleValue)
                                    : String(parameter.sampleValue)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* DISCOVERY HELP */}

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-start gap-3">
                    <Info
                      size={18}
                      className="mt-0.5 shrink-0 text-blue-600"
                    />
                    <div className="text-sm text-slate-600">
                      <p className="font-medium text-slate-800">
                        How automatic mapping works
                      </p>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5">
                        <li>
                          API Key and JSON Path are discovered automatically.
                        </li>
                        <li>
                          Parameter Name, Code, and Unit remain controlled by
                          the user.
                        </li>
                        <li>
                          Disabled parameters are excluded from the save
                          payload.
                        </li>
                        <li>
                          Existing mappings are retained when an endpoint is
                          tested again.
                        </li>
                        <li>
                          Fields not found in the latest response are marked
                          Not Found instead of being deleted.
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STAGE 5: REVIEW & SAVE */}

            {stage === 5 && (
              <div className="space-y-5">

                {/* DEVICE */}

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

                {/* CONNECTION */}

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
                        REST API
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

                {/* ENDPOINTS */}

                <div className="rounded-xl border border-slate-200 p-4">
                  <h3 className="font-semibold text-slate-900">
                    API Endpoints ({endpoints.length})
                  </h3>

                  <div className="mt-3 space-y-2">
                    {endpoints.map((endpoint) => {
                      const result = endpointTests[endpoint.name];

                      return (
                        <div
                          key={endpoint.name}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-3 text-sm"
                        >
                          <div>
                            <p className="font-medium text-slate-800">
                              {endpoint.name}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {endpoint.method} {endpoint.path}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {result
                                ? result.success
                                  ? `Test passed · HTTP ${result.httpStatus ?? "—"}`
                                  : "Test failed"
                                : "Not tested"}
                            </p>
                          </div>

                          <span
                            className={`rounded-full px-2 py-1 text-xs ${
                              endpoint.enabled
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-slate-200 text-slate-500"
                            }`}
                          >
                            {endpoint.enabled ? "Enabled" : "Disabled"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* MAPPINGS */}

                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-slate-900">
                      Parameter Mappings ({enabledParameters.length} active)
                    </h3>
                  </div>

                  {enabledParameters.length === 0 ? (
                    <p className="mt-2 text-sm text-slate-500">
                      No active parameter mappings configured.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {enabledParameters.map((parameter, index) => (
                        <div
                          key={`${parameter.code}-${index}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-3 text-sm"
                        >
                          <div>
                            <p className="font-medium text-slate-800">
                              {parameter.name} ({parameter.code})
                            </p>
                            <p className="mt-1 break-all text-xs text-slate-500">
                              {parameter.endpointName} · {parameter.jsonPath}
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="text-xs text-slate-500">
                              {parameter.dataType}
                              {parameter.unit ? ` · ${parameter.unit}` : ""}
                            </p>
                            {parameter.isPrimary && (
                              <span className="mt-1 inline-block text-xs font-medium text-blue-600">
                                Primary Source
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {!savedDeviceId && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                    <div className="flex items-start gap-3">
                      <ShieldCheck
                        className="mt-0.5 shrink-0 text-blue-700"
                        size={20}
                      />
                      <div>
                        <h3 className="font-semibold text-blue-900">
                          Ready to Register Device
                        </h3>
                        <p className="mt-1 text-sm leading-6 text-blue-800">
                          Periksa konfigurasi dan parameter aktif sebelum
                          menyimpan perangkat ke database.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* FINAL TEST */}

                {savedDeviceId && (
                  <div
                    className={`rounded-xl border p-4 ${
                      testResult?.success
                        ? "border-emerald-200 bg-emerald-50"
                        : "border-red-200 bg-red-50"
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
                          className="mt-0.5 shrink-0 text-red-700"
                          size={20}
                        />
                      )}

                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-slate-900">
                          {testResult?.success
                            ? "Connection Successful"
                            : "Connection Test Failed"}
                        </h3>

                        <p className="mt-1 text-sm text-slate-700">
                          {testResult?.message}
                        </p>

                        <p className="mt-3 break-all text-xs text-slate-500">
                          Device ID: {savedDeviceId}
                        </p>

                        {!testResult?.success && (
                          <button
                            type="button"
                            onClick={() => testConnection(savedDeviceId)}
                            disabled={Boolean(testing) || saving}
                            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                          >
                            <Wifi size={16} />
                            Test Again
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* GLOBAL ERROR / SUCCESS */}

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

          {/* FOOTER */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-5 md:px-8">
            <button
              type="button"
              onClick={previousStage}
              disabled={
                stage === 0 ||
                Boolean(savedDeviceId) ||
                saving ||
                Boolean(testing)
              }
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft size={16} />
              Previous
            </button>

            {stage < 5 ? (
              <button
                type="button"
                onClick={nextStage}
                disabled={saving || Boolean(testing)}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                Continue
                <ArrowRight size={16} />
              </button>
            ) : savedDeviceId ? (
              testResult?.success ? (
                <button
                  type="button"
                  onClick={finishWizard}
                  disabled={saving || Boolean(testing)}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  <Save size={16} />
                  Finish
                  <ChevronRight size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => testConnection(savedDeviceId)}
                  disabled={saving || Boolean(testing)}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  <Wifi size={16} />
                  {testing ? "Testing Connection..." : "Test Again"}
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={saveAndTestDevice}
                disabled={saving || Boolean(testing)}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                <Save size={16} />
                {saving
                  ? "Saving Device..."
                  : testing
                    ? "Testing Connection..."
                    : "Save & Test Connection"}
              </button>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
