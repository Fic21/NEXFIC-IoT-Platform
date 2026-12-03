
import type {
  DeviceRuntimeConfig,
  NormalizedReading,
} from "./telemetry.js";

export interface AdapterContext {
  signal: AbortSignal;

  publish(
    readings: NormalizedReading[],
  ): Promise<void>;

  reportFailure(
    error: unknown,
  ): Promise<void>;
}

export interface ProtocolAdapter {
  readonly protocol: string;

  run(
    device: DeviceRuntimeConfig,
    context: AdapterContext,
  ): Promise<void>;
}
