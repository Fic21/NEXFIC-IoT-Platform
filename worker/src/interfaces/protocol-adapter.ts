import type {
  DeviceRuntimeConfig,
  NormalizedReading,
} from "./telemetry.js";

export interface EndpointFieldMapping {
  fieldKey: string;
  fieldName: string;
  dataType: string;
  externalKey: string;
  jsonPath: string;
  priority: number;
  enabled: boolean;
}

export interface EndpointPayload {
  endpointId: string;
  dataCategory: string;
  payload: unknown;
  historyEnabled: boolean;
  fieldMappings: EndpointFieldMapping[];
  readings: NormalizedReading[];
  collectedAt: Date;
}

export interface AdapterContext {
  signal: AbortSignal;
  publish(snapshot: EndpointPayload): Promise<void>;
  reportFailure(error: unknown): Promise<void>;
}

export interface ProtocolAdapter {
  readonly protocol: string;
  run(device: DeviceRuntimeConfig, context: AdapterContext): Promise<void>;
}
