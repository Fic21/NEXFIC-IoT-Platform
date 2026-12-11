"use client";

export type MqttConfig = {
  brokerUrl: string;
  port: number;
  clientId: string;
  topic: string;
  qos: string;
  username: string;
  password: string;
  useTls: boolean;
};

type Props = {
  config: MqttConfig;
  onChange: (
    key: keyof MqttConfig,
    value: string | number | boolean
  ) => void;
};

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white";

const fieldHelp: Record<string, string> = {
  "Broker URL": "Alamat broker MQTT yang akan dihubungi perangkat atau gateway.",
  "Enable TLS": "Aktifkan enkripsi TLS untuk koneksi MQTT jika broker menyediakan TLS.",
};

function TooltipLabel({ label, required = false }: {
  label: string;
  required?: boolean;
}) {
  const description =
    fieldHelp[label] ||
    "Isi " + label.toLowerCase() + " sesuai konfigurasi perangkat dan kebutuhan integrasi NEXFIC.";

  return (
    <span className="mb-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
      <span>
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </span>
      <span className="group relative inline-flex cursor-help items-center">
        <span className="h-3.5 w-3.5 text-slate-400" aria-hidden="true">ⓘ</span>
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden w-64 -translate-x-1/2 rounded-lg bg-slate-900 px-3 py-2 text-left text-xs font-normal leading-relaxed text-white shadow-xl group-hover:block group-focus-within:block"
        >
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
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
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
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { label: string; value: string }[];
}) {
  return (
    <div>
      <label className="mb-1.5 block">
        <TooltipLabel label={label} />
      </label>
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
    </div>
  );
}

export function MqttConfigPanel({ config, onChange }: Props) {
  return (
    <div className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
      <h3 className="font-semibold">MQTT Connection</h3>

      <div className="grid gap-4 md:grid-cols-2">
        <Field
          label="Broker URL"
          value={config.brokerUrl}
          onChange={(v) => onChange("brokerUrl", v)}
          placeholder="mqtt://broker.example.com"
          required
        />
        <Field
          label="Port"
          type="number"
          value={config.port}
          onChange={(v) => onChange("port", Number(v))}
        />
        <Field
          label="Client ID"
          value={config.clientId}
          onChange={(v) => onChange("clientId", v)}
        />
        <Field
          label="Topic"
          value={config.topic}
          onChange={(v) => onChange("topic", v)}
          placeholder="factory/device/telemetry"
          required
        />
        <SelectField
          label="QoS"
          value={config.qos}
          onChange={(v) => onChange("qos", v)}
          options={[
            { label: "QoS 0", value: "0" },
            { label: "QoS 1", value: "1" },
            { label: "QoS 2", value: "2" },
          ]}
        />
        <Field
          label="Username"
          value={config.username}
          onChange={(v) => onChange("username", v)}
        />
        <Field
          label="Password"
          type="password"
          value={config.password}
          onChange={(v) => onChange("password", v)}
        />
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={config.useTls}
          onChange={(e) => onChange("useTls", e.target.checked)}
        />
        <TooltipLabel label="Enable TLS" />
      </label>
    </div>
  );
}
