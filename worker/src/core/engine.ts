
import { createHash } from "node:crypto";
import type { Pool } from "pg";
import type { DeviceRuntimeConfig } from "../interfaces/telemetry.js";
import { AdapterRegistry } from "./adapter-registry.js";
import { PersistenceEngine } from "./persistence.js";

type RunningConnection = {
  controller: AbortController;
  fingerprint: string;
  task: Promise<void>;
};

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }

  if (value !== null && typeof value === "object") {
    const object = value as Record<string, unknown>;

    const entries = Object.keys(object)
      .sort()
      .map(
        (key) =>
          `${JSON.stringify(key)}:${stableStringify(object[key])}`,
      );

    return `{${entries.join(",")}}`;
  }

  return JSON.stringify(value) ?? "null";
}

function createFingerprint(device: DeviceRuntimeConfig): string {
  return createHash("sha256")
    .update(stableStringify(device))
    .digest("hex");
}

export class CommunicationEngine {
  private readonly persistence: PersistenceEngine;

  private readonly running = new Map<string, RunningConnection>();

  constructor(
    private readonly pool: Pool,
    private readonly registry: AdapterRegistry,
  ) {
    this.persistence = new PersistenceEngine(pool);
  }

  async syncDevices(devices: DeviceRuntimeConfig[]): Promise<void> {
    const desired = new Map(
      devices.map((device) => [
        device.connectionId,
        {
          device,
          fingerprint: createFingerprint(device),
        },
      ]),
    );

    // Hentikan koneksi yang dihapus atau konfigurasinya berubah.
    for (const [connectionId, current] of this.running) {
      const next = desired.get(connectionId);

      if (
        !next ||
        next.fingerprint !== current.fingerprint
      ) {
        await this.stopDevice(connectionId);
      }
    }

    // Jalankan koneksi baru atau konfigurasi yang telah diperbarui.
    for (const [connectionId, next] of desired) {
      if (!this.running.has(connectionId)) {
        await this.startDevice(next.device);
      }
    }
  }

  async startDevice(device: DeviceRuntimeConfig): Promise<void> {
    const connectionId = device.connectionId;
    const fingerprint = createFingerprint(device);
    const current = this.running.get(connectionId);

    if (current) {
      if (current.fingerprint === fingerprint) {
        return;
      }

      await this.stopDevice(connectionId);
    }

    const adapter = this.registry.get(device.protocol);
    const controller = new AbortController();

    const entry: RunningConnection = {
      controller,
      fingerprint,
      task: Promise.resolve(),
    };

    this.running.set(connectionId, entry);

    entry.task = this.runDevice(device, adapter, entry);
  }

  private async runDevice(
    device: DeviceRuntimeConfig,
    adapter: ReturnType<AdapterRegistry["get"]>,
    entry: RunningConnection,
  ): Promise<void> {
    const { signal } = entry.controller;

    try {
      while (!signal.aborted) {
        try {
          await adapter.run(device, {
            signal,

            publish: async (snapshot) => {
              await this.persistence.saveEndpointSnapshot(
                device.deviceId,
                device.connectionId,
                snapshot,
              );
            },

            reportFailure: async (error) => {
              await this.persistence.markFailure(
                device.deviceId,
                device.connectionId,
                error,
              );
            },
          });

          if (!signal.aborted) {
            throw new Error(
              `Adapter ${adapter.protocol} stopped unexpectedly`,
            );
          }
        } catch (error) {
          if (signal.aborted) {
            break;
          }

          try {
            await this.persistence.markFailure(
              device.deviceId,
              device.connectionId,
              error,
            );
          } catch (dbError) {
            console.error(
              "Unable to update device connection status:",
              dbError,
            );
          }

          console.error(
            `[${adapter.protocol}] Device ${device.deviceId}:`,
            error,
          );

          await new Promise<void>((resolve) => {
            const timer = setTimeout(resolve, 5000);

            signal.addEventListener(
              "abort",
              () => {
                clearTimeout(timer);
                resolve();
              },
              { once: true },
            );
          });
        }
      }
    } finally {
      const current = this.running.get(device.connectionId);

      if (current === entry) {
        this.running.delete(device.connectionId);
      }
    }
  }

  async stopDevice(connectionId: string): Promise<void> {
    const entry = this.running.get(connectionId);

    if (!entry) return;

    entry.controller.abort();

    await entry.task;

    if (this.running.get(connectionId) === entry) {
      this.running.delete(connectionId);
    }
  }

  async stopAll(): Promise<void> {
    const entries = [...this.running.entries()];

    for (const [, entry] of entries) {
      entry.controller.abort();
    }

    await Promise.allSettled(
      entries.map(([, entry]) => entry.task),
    );

    for (const [connectionId, entry] of entries) {
      if (this.running.get(connectionId) === entry) {
        this.running.delete(connectionId);
      }
    }
  }

  getActiveConnections(): string[] {
    return [...this.running.keys()];
  }
}
