
import type { Pool } from "pg";
import type { NormalizedReading } from "../interfaces/telemetry.js";
import type { EndpointPayload } from "../interfaces/protocol-adapter.js";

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

      const activeConnection = await client.query(
        `SELECT 1
         FROM device_connections
         WHERE id = $1
           AND device_id = $2
           AND enabled = TRUE
           AND deleted_at IS NULL
         FOR KEY SHARE`,
        [connectionId, deviceId],
      );

      if (activeConnection.rowCount === 0) {
        await client.query("ROLLBACK");
        return;
      }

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


  async saveEndpointSnapshot(
    deviceId: string,
    connectionId: string,
    snapshot: EndpointPayload,
  ): Promise<void> {
    const client = await this.pool.connect();

    try {
      await client.query("BEGIN");

      const activeConnection = await client.query(
        `SELECT 1
         FROM device_connections
         WHERE id = $1
           AND device_id = $2
           AND enabled = TRUE
           AND deleted_at IS NULL
         FOR KEY SHARE`,
        [connectionId, deviceId],
      );

      if (activeConnection.rowCount === 0) {
        await client.query("ROLLBACK");
        return;
      }

      const previous = await client.query(
        `SELECT payload FROM rest_api_endpoint_data
         WHERE endpoint_id = $1 FOR UPDATE`,
        [snapshot.endpointId],
      );

      const previousPayload = previous.rows[0]?.payload ?? null;

      await client.query(
        `INSERT INTO rest_api_endpoint_data
          (endpoint_id, payload, collected_at, updated_at)
         VALUES ($1, $2::json, $3, NOW())
         ON CONFLICT (endpoint_id)
         DO UPDATE SET payload = EXCLUDED.payload,
           collected_at = EXCLUDED.collected_at,
           updated_at = NOW()`,
        [snapshot.endpointId, JSON.stringify(snapshot.payload), snapshot.collectedAt],
      );

      if (snapshot.historyEnabled) {
        await client.query(
          `INSERT INTO rest_api_endpoint_history
            (endpoint_id, payload, collected_at)
           VALUES ($1, $2::json, $3)`,
          [snapshot.endpointId, JSON.stringify(snapshot.payload), snapshot.collectedAt],
        );
      }

      if (snapshot.dataCategory === "events" && previousPayload !== null) {
        const readPath = (obj: unknown, path: string): unknown =>
          path.replace(/^\$\.?/, "").split(".").filter(Boolean)
            .reduce<unknown>((value, key) =>
              value && typeof value === "object"
                ? (value as Record<string, unknown>)[key]
                : undefined, obj);

        for (const mapping of snapshot.fieldMappings) {
          if (!mapping.enabled) continue;

          const oldValue = readPath(previousPayload, mapping.jsonPath);
          const newValue = readPath(snapshot.payload, mapping.jsonPath);

          if (newValue == null || String(oldValue) === String(newValue)) continue;

          await client.query(
            `INSERT INTO rest_api_endpoint_events
              (endpoint_id, event_type, occurred_at, payload)
             VALUES ($1, $2, $3, $4::json)`,
            [
              snapshot.endpointId,
              mapping.fieldName,
              snapshot.collectedAt,
              JSON.stringify({
                fieldKey: mapping.fieldKey,
                previousValue: oldValue,
                currentValue: newValue,
              }),
            ],
          );
        }
      }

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

    if (snapshot.readings.length > 0) {
      await this.saveCycle(deviceId, connectionId, snapshot.readings);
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
