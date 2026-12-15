
import { Pool } from "pg";

import { AdapterRegistry } from "./core/adapter-registry.js";
import { CommunicationEngine } from "./core/engine.js";
import { DeviceLoader } from "./core/device-loader.js";
import { RestAdapter } from "./adapters/rest/reader.js";

const pool = new Pool({
  host: process.env.PGHOST ?? "postgres",
  port: Number(process.env.PGPORT ?? 5432),
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  max: 10,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
});

const registry = new AdapterRegistry();

registry.register(new RestAdapter());

const loader = new DeviceLoader(pool);

const engine = new CommunicationEngine(
  pool,
  registry,
);

const REFRESH_INTERVAL_MS = 5000;

let stopping = false;
let refreshRunning = false;

async function refreshDevices(): Promise<void> {
  if (refreshRunning || stopping) return;

  refreshRunning = true;

  try {
    const devices = await loader.load();

    const supportedDevices = devices.filter((device) => {
      if (device.protocol !== "rest") {
        console.warn(
          `[Worker] Unsupported adapter: ${device.protocol}`,
        );
        return false;
      }

      return true;
    });

    await engine.syncDevices(supportedDevices);

    console.info(
      `[Worker] Configuration synchronized: ${supportedDevices.length} connection(s)`,
    );
  } catch (error) {
    console.error(
      "[Worker] Failed to load device configurations:",
      error,
    );
  } finally {
    refreshRunning = false;
  }
}

async function shutdown(signal: string): Promise<void> {
  if (stopping) return;

  stopping = true;

  console.info(`[Worker] Received ${signal}. Shutting down...`);

  await engine.stopAll();
  await pool.end();

  process.exit(0);
}

async function main(): Promise<void> {
  await pool.query("SELECT 1");

  console.info("[Worker] PostgreSQL connected");

  console.info(
    "[Worker] Registered adapters:",
    registry.list(),
  );

  await refreshDevices();

  const refreshTimer = setInterval(() => {
    void refreshDevices();
  }, REFRESH_INTERVAL_MS);

  process.once("SIGINT", () => {
    clearInterval(refreshTimer);
    void shutdown("SIGINT");
  });

  process.once("SIGTERM", () => {
    clearInterval(refreshTimer);
    void shutdown("SIGTERM");
  });
}

main().catch(async (error) => {
  console.error("[Worker] Fatal error:", error);

  try {
    await pool.end();
  } finally {
    process.exit(1);
  }
});
