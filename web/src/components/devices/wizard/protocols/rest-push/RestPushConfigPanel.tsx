"use client";

import type { ComponentType, ReactNode } from "react";

export type PushConfig = {
  intervalMs: number;
  transport: string;
  authMethod: string;
};

type FieldProps = {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  disabled?: boolean;
};

type SelectFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { label: string; value: string }[];
};

type NoticeProps = {
  children: ReactNode;
  type?: "info" | "warning" | "success" | "error";
};

type Props = {
  ingestPath: string;
  config: PushConfig;
  onChange: (key: keyof PushConfig, value: string | number) => void;
  FieldComponent: ComponentType<FieldProps>;
  SelectFieldComponent: ComponentType<SelectFieldProps>;
  NoticeComponent: ComponentType<NoticeProps>;
};

export function RestPushConfigPanel({
  ingestPath,
  config,
  onChange,
  FieldComponent,
  SelectFieldComponent,
  NoticeComponent,
}: Props) {
  return (
    <div className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
      <h3 className="font-semibold">REST API Push</h3>

      <NoticeComponent type="success">
        Perangkat mengirim telemetry ke NEXFIC. Server
        menyediakan endpoint ingest dan membuat API Key
        secara otomatis.
      </NoticeComponent>

      <FieldComponent
        label="Ingest Endpoint"
        value={ingestPath}
        onChange={() => {}}
        disabled
      />

      <div className="grid gap-4 md:grid-cols-2">
        <SelectFieldComponent
          label="Transport"
          value={config.transport}
          onChange={(v) => onChange("transport", v)}
          options={[
            { label: "HTTPS", value: "https" },
            { label: "HTTP", value: "http" },
          ]}
        />

        <FieldComponent
          label="Expected Send Interval (ms)"
          value={config.intervalMs}
          onChange={(v) => onChange("intervalMs", Number(v))}
        />

        <SelectFieldComponent
          label="Authentication Header"
          value={config.authMethod}
          onChange={(v) => onChange("authMethod", v)}
          options={[
            { label: "Authorization: Bearer", value: "bearer" },
            { label: "X-API-Key", value: "api_key" },
          ]}
        />
      </div>

      <NoticeComponent>
        API Key akan dibuat saat device disimpan. Interval
        pengiriman merupakan informasi konfigurasi untuk
        perangkat, bukan pengaturan polling server.
      </NoticeComponent>
    </div>
  );
}
