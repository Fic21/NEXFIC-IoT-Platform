
export type TelemetryValue = number | string | boolean;

export type DataQuality = "good" | "bad" | "uncertain";

export interface NormalizedReading {
  deviceId: string;
  connectionId: string;
  parameterId: string;
  sourceId: string;
  value: TelemetryValue;
  quality: DataQuality;
  recordedAt: Date;
}

export interface DeviceRuntimeConfig {
  deviceId: string;
  connectionId: string;
  protocol: string;
  pollingIntervalMs: number;
  timeoutMs: number;
  config: Record<string, unknown>;
  credentials: Record<string, unknown>;
}
