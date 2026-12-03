
import type { Pool } from "pg";
import type { DeviceRuntimeConfig } from "../interfaces/telemetry.js";
import { AdapterRegistry } from "./adapter-registry.js";
import { PersistenceEngine } from "./persistence.js";

export class CommunicationEngine {
  private readonly persistence: PersistenceEngine;

  private readonly running = new Map<
    string,
    AbortController
  >();

  constructor(
    private readonly pool: Pool,
    private readonly registry: AdapterRegistry,
  ) {
    this.persistence = new PersistenceEngine(pool);
  }

  async startDevice(
    device: DeviceRuntimeConfig,
  ): Promise<void> {
    const connectionId = device.connectionId;

    // Hindari menjalankan koneksi yang sama dua kali.
    if (this.running.has(connectionId)) {
      return;
    }

    const controller = new AbortController();

    this.running.set(connectionId, controller);

    const adapter = this.registry.get(device.protocol);

    void this.runDevice(
      device,
      adapter,
      controller,
    );
  }

  private async runDevice(
    device: DeviceRuntimeConfig,
    adapter: ReturnType<AdapterRegistry["get"]>,
    controller: AbortController,
  ): Promise<void> {
    const { signal } = controller;

    try {
      while (!signal.aborted) {
        try {
          await adapter.run(device, {
            signal,

            publish: async (readings) => {
              await this.persistence.saveCycle(
                device.deviceId,
                device.connectionId,
                readings,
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

          // Tunggu sebelum mencoba kembali.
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
      this.running.delete(device.connectionId);
    }
  }

  async stopDevice(
    connectionId: string,
  ): Promise<void> {
    this.running.get(connectionId)?.abort();
  }

  async stopAll(): Promise<void> {
    for (const controller of this.running.values()) {
      controller.abort();
    }

    this.running.clear();
  }

  getActiveConnections(): string[] {
    return [...this.running.keys()];
  }
}
