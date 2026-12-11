"use client";

export type ModbusConfig = {
  mode: "tcp" | "rtu";
  host: string;
  port: number;
  serialPort: string;
  baudRate: number;
  parity: string;
  dataBits: number;
  stopBits: number;
  slaveId: number;
  timeoutMs: number;
};

type Props = {
  protocol: "modbus_tcp" | "modbus_rtu";
  config: ModbusConfig;
  onChange: (
    key: keyof ModbusConfig,
    value: string | number
  ) => void;
};

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white";

function TooltipLabel({ label, required = false }: {
  label: string;
  required?: boolean;
}) {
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
          Isi {label.toLowerCase()} sesuai konfigurasi perangkat dan kebutuhan integrasi NEXFIC.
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

export function ModbusConfigPanel({ protocol, config, onChange }: Props) {
  if (protocol === "modbus_tcp") {
    return (
      <div className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
        <h3 className="font-semibold">Modbus TCP Connection</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label="Host / IP Address"
            value={config.host}
            onChange={(v) => onChange("host", v)}
            placeholder="192.168.1.100"
            required
          />
          <Field
            label="Port"
            type="number"
            value={config.port}
            onChange={(v) => onChange("port", Number(v))}
          />
          <Field
            label="Slave ID"
            type="number"
            value={config.slaveId}
            onChange={(v) => onChange("slaveId", Number(v))}
          />
          <Field
            label="Timeout (ms)"
            type="number"
            value={config.timeoutMs}
            onChange={(v) => onChange("timeoutMs", Number(v))}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
      <h3 className="font-semibold">Modbus RTU Connection</h3>
      <div className="grid gap-4 md:grid-cols-2">
        <Field
          label="Serial Port"
          value={config.serialPort}
          onChange={(v) => onChange("serialPort", v)}
          placeholder="/dev/ttyUSB0"
          required
        />
        <Field
          label="Baud Rate"
          type="number"
          value={config.baudRate}
          onChange={(v) => onChange("baudRate", Number(v))}
        />
        <SelectField
          label="Parity"
          value={config.parity}
          onChange={(v) => onChange("parity", v)}
          options={[
            { label: "None", value: "none" },
            { label: "Even", value: "even" },
            { label: "Odd", value: "odd" },
          ]}
        />
        <SelectField
          label="Data Bits"
          value={String(config.dataBits)}
          onChange={(v) => onChange("dataBits", Number(v))}
          options={[
            { label: "7", value: "7" },
            { label: "8", value: "8" },
          ]}
        />
        <SelectField
          label="Stop Bits"
          value={String(config.stopBits)}
          onChange={(v) => onChange("stopBits", Number(v))}
          options={[
            { label: "1", value: "1" },
            { label: "2", value: "2" },
          ]}
        />
        <Field
          label="Slave ID"
          type="number"
          value={config.slaveId}
          onChange={(v) => onChange("slaveId", Number(v))}
        />
      </div>
    </div>
  );
}
