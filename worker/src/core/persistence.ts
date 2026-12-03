
import type { Pool } from "pg";
import type { NormalizedReading } from "../interfaces/telemetry.js";

export class PersistenceEngine {
  constructor(private readonly pool: Pool) {}

  async saveCycle(
    deviceId: string,
    connectionId: string,
    readings: NormalizedReading[],
  ): Promise<void> {
    const client = await this.pool.connect();

    try {
      await client.query("BEGIN");

      for (const reading of readings) {
        if (
          reading.deviceId !== deviceId ||
          reading.connectionId !== connectionId
        ) {
          throw new Error("Reading device or connection mismatch");
        }

        const numericValue =
          typeof reading.value === "number" &&
          Number.isFinite(reading.value)
            ? reading.value
            : null;

        const stringValue =
          typeof reading.value === "string"
            ? reading.value
            : null;

        const booleanValue =
          typeof reading.value === "boolean"
            ? reading.value
            : null;

        // Simpan data historis.
        await client.query(
          `INSERT INTO device_telemetry (
            device_id,
            connection_id,
            parameter_id,
            source_id,
            numeric_value,
            string_value,
            boolean_value,
            quality,
            recorded_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            deviceId,
            connectionId,
            reading.parameterId,
            reading.sourceId,
            numericValue,
            stringValue,
            booleanValue,
            reading.quality,
            reading.recordedAt,
          ],
        );

        // Perbarui nilai terakhir setiap parameter.
        await client.query(
          `INSERT INTO device_parameter_states (
            device_id,
            parameter_id,
            numeric_value,
            string_value,
            boolean_value,
            quality,
            recorded_at,
            updated_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
          ON CONFLICT (parameter_id)
          DO UPDATE SET
            device_id = EXCLUDED.device_id,
            numeric_value = EXCLUDED.numeric_value,
            string_value = EXCLUDED.string_value,
            boolean_value = EXCLUDED.boolean_value,
            quality = EXCLUDED.quality,
            recorded_at = EXCLUDED.recorded_at,
            updated_at = NOW()`,
          [
            deviceId,
            reading.parameterId,
            numericValue,
            stringValue,
            booleanValue,
            reading.quality,
            reading.recordedAt,
          ],
        );
      }

      // Tandai koneksi berhasil setelah seluruh data tersimpan.
      await client.query(
        `UPDATE device_connections
         SET connection_status = 'connected',
             last_connected_at = NOW(),
             last_attempt_at = NOW(),
             last_error = NULL
         WHERE id = $1 AND device_id = $2`,
        [connectionId, deviceId],
      );

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async markFailure(
    deviceId: string,
    connectionId: string,
    error: unknown,
  ): Promise<void> {
    const message =
      error instanceof Error
        ? error.message
        : String(error);

    await this.pool.query(
      `UPDATE device_connections
       SET connection_status = 'disconnected',
           last_attempt_at = NOW(),
           last_error = $3
       WHERE id = $1 AND device_id = $2`,
      [
        connectionId,
        deviceId,
        message.slice(0, 2000),
      ],
    );
  }
}
