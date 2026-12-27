import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { db } from "@/prisma/db";
import {
  decryptConnectionSecret,
  type EncryptedSecret,
} from "@/lib/connection-secrets";

export const runtime = "nodejs";

type JsonObject = Record<string, unknown>;
type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

function toJsonValue(value: unknown): JsonValue {
  if (value === null) return null;

  if (
    typeof value === "string" ||
    typeof value === "boolean"
  ) return value;

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (Array.isArray(value)) {
    return value.map(toJsonValue);
  }

  if (isObject(value)) {
    const result: { [key: string]: JsonValue } = {};
    for (const [key, item] of Object.entries(value)) {
      if (item !== undefined) result[key] = toJsonValue(item);
    }
    return result;
  }

  return null;
}
type ScalarValue = string | number | boolean;

type PushPayload = {
  device?: {
    deviceKey?: unknown;
  };
  connection?: {
    protocol?: unknown;
  };
  timestamp?: {
    device?: unknown;
  };
  metadata?: JsonObject;
  data?: JsonObject;
};

type NormalizedValue = {
  numericValue: number | null;
  stringValue: string | null;
  booleanValue: boolean | null;
};

function response(
  message: string,
  status: number,
  extra: JsonObject = {},
) {
  return NextResponse.json(
    {
      success: status >= 200 && status < 300,
      message,
      ...extra,
    },
    { status },
  );
}

function isObject(value: unknown): value is JsonObject {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function getApiKey(request: NextRequest): string | null {
  const authorization = request.headers.get("authorization");

  if (authorization) {
    const match = authorization.match(/^Bearer\s+(.+)$/i);

    if (match?.[1]) {
      return match[1].trim();
    }
  }

  const apiKey = request.headers.get("x-api-key");

  return apiKey?.trim() || null;
}

function safeCompare(
  received: string,
  expected: string,
): boolean {
  const receivedBuffer = Buffer.from(received, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");

  if (
    receivedBuffer.length === 0 ||
    receivedBuffer.length !== expectedBuffer.length
  ) {
    return false;
  }

  return timingSafeEqual(receivedBuffer, expectedBuffer);
}

function parseDeviceTimestamp(
  value: unknown,
  fallback: Date,
): Date {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  if (typeof value !== "string") {
    throw new Error("INVALID_DEVICE_TIMESTAMP");
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    throw new Error("INVALID_DEVICE_TIMESTAMP");
  }

  return parsed;
}

/**
 * Resolve scalar values from flat or nested JSON payloads.
 * Supports dot paths, JSONPath, bracket keys, and array indexes.
 */
function resolveJsonPath(root: unknown, expression: string): unknown {
  const path = expression.trim();
  if (!path) return undefined;

  // Backward compatibility for existing flat externalKey mappings.
  if (
    isObject(root) &&
    Object.prototype.hasOwnProperty.call(root, path)
  ) {
    return root[path];
  }

  const normalized = path.startsWith("$") ? path.slice(1) : path;
  const tokens: Array<string | number> = [];
  const pattern = /(?:^|\.)((?:[^.[\]]+))|\[\s*(?:"([^"]*)"|'([^']*)'|(\d+))\s*\]/g;

  let match: RegExpExecArray | null;
  let consumed = 0;

  while ((match = pattern.exec(normalized)) !== null) {
    if (match[1] !== undefined) tokens.push(match[1]);
    else if (match[2] !== undefined) tokens.push(match[2]);
    else if (match[3] !== undefined) tokens.push(match[3]);
    else if (match[4] !== undefined) tokens.push(Number(match[4]));

    consumed = pattern.lastIndex;
  }

  if (!tokens.length || normalized.slice(consumed).trim() !== "") {
    return undefined;
  }

  let current: unknown = root;

  for (const token of tokens) {
    if (typeof token === "number") {
      if (!Array.isArray(current) || token >= current.length) {
        return undefined;
      }
      current = current[token];
      continue;
    }

    if (
      !isObject(current) ||
      !Object.prototype.hasOwnProperty.call(current, token)
    ) {
      return undefined;
    }

    current = current[token];
  }

  return current;
}

function normalizeValue(
  value: unknown,
  dataType: string,
): NormalizedValue | null {
  if (
    value === null ||
    value === undefined ||
    Array.isArray(value) ||
    isObject(value)
  ) {
    return null;
  }

  switch (dataType.toLowerCase()) {
    case "number":
    case "float":
    case "double": {
      if (
        typeof value !== "number" ||
        !Number.isFinite(value)
      ) {
        return null;
      }

      return {
        numericValue: value,
        stringValue: null,
        booleanValue: null,
      };
    }

    case "integer": {
      if (
        typeof value !== "number" ||
        !Number.isSafeInteger(value)
      ) {
        return null;
      }

      return {
        numericValue: value,
        stringValue: null,
        booleanValue: null,
      };
    }

    case "boolean": {
      if (typeof value !== "boolean") {
        return null;
      }

      return {
        numericValue: null,
        stringValue: null,
        booleanValue: value,
      };
    }

    case "string": {
      if (typeof value !== "string") {
        return null;
      }

      return {
        numericValue: null,
        stringValue: value,
        booleanValue: null,
      };
    }

    default:
      return null;
  }
}

function getSafePayload(payload: PushPayload): JsonValue {
  return {
    device: toJsonValue(payload.device ?? {}),
    connection: toJsonValue(payload.connection ?? {}),
    timestamp: toJsonValue(payload.timestamp ?? {}),
    metadata: toJsonValue(payload.metadata ?? {}),
    data: toJsonValue(payload.data ?? {}),
  };
}

export async function POST(request: NextRequest) {
  try {
    // 1. AUTHENTICATION HEADER
    const apiKey = getApiKey(request);

    if (!apiKey) {
      return response("API Key tidak ditemukan.", 401);
    }

    // 2. READ AND VALIDATE JSON
    let rawPayload: unknown;

    try {
      rawPayload = await request.json();
    } catch {
      return response("Format JSON tidak valid.", 400);
    }

    if (!isObject(rawPayload)) {
      return response("Payload harus berupa objek JSON.", 400);
    }

    const payload = rawPayload as PushPayload;

    if (!isObject(payload.device)) {
      return response("Objek device wajib diberikan.", 400);
    }

    if (!isObject(payload.connection)) {
      return response("Objek connection wajib diberikan.", 400);
    }

    if (!isObject(payload.data)) {
      return response("Objek data wajib diberikan.", 400);
    }

    const deviceKey = payload.device.deviceKey;

    if (
      typeof deviceKey !== "string" ||
      deviceKey.trim().length === 0
    ) {
      return response("Device Key wajib diberikan.", 400);
    }

    if (payload.connection.protocol !== "http_push") {
      return response(
        "Protocol harus bernilai http_push.",
        400,
      );
    }

    const data = payload.data;
    const dataKeys = Object.keys(data);

    if (dataKeys.length === 0) {
      return response("Objek data tidak boleh kosong.", 400);
    }

    if (dataKeys.length > 500) {
      return response(
        "Jumlah parameter dalam satu payload melebihi batas.",
        413,
      );
    }

    // 3. FIND DEVICE
    const device = await db.orm.public.Devices
      .where({
        deviceKey: deviceKey.trim(),
      })
      .select(
        "id",
        "deviceKey",
        "name",
        "status",
      )
      .first();

    if (!device) {
      return response("Device tidak ditemukan.", 404);
    }

    // 4. FIND ACTIVE REST PUSH CONNECTION
    const connection = await db.orm.public.DeviceConnections
      .where({
        deviceId: device.id,
        protocol: "http_push",
        enabled: true,
        deletedAt: null,
      })
      .select(
        "id",
        "deviceId",
        "protocol",
        "enabled",
        "connectionStatus",
        "retryCount",
      )
      .first();

    if (!connection) {
      return response(
        "Koneksi REST Push aktif tidak ditemukan.",
        404,
      );
    }

    // 5. FIND ENCRYPTED API KEY
    const secret = await db.orm.public.ConnectionSecrets
      .where({
        connectionId: connection.id,
        secretType: "rest_push_api_key",
      })
      .select(
        "ciphertext",
        "nonce",
        "authenticationTag",
        "keyVersion",
      )
      .first();

    if (!secret) {
      return response(
        "API Key untuk koneksi ini belum dikonfigurasi.",
        401,
      );
    }

    // 6. DECRYPT AND VERIFY API KEY
    let storedApiKey: string;

    try {
      storedApiKey = decryptConnectionSecret(
        secret as EncryptedSecret,
      );
    } catch {
      console.error(
        "[REST_PUSH] Failed to decrypt connection secret.",
      );

      return response(
        "Autentikasi koneksi gagal.",
        500,
      );
    }

    if (!safeCompare(apiKey, storedApiKey)) {
      return response("API Key tidak valid.", 401);
    }

    // 7. DEVICE TIMESTAMP AND SERVER RECEIVE TIMESTAMP
    const receivedAt = new Date();

    let recordedAt: Date;

    try {
      recordedAt = parseDeviceTimestamp(
        payload.timestamp?.device,
        receivedAt,
      );
    } catch {
      return response(
        "Format timestamp.device tidak valid.",
        400,
      );
    }

    // 8. FIND ENABLED PARAMETER SOURCES
    const sourceRows = await db.orm.public.DeviceParameterSources
      .where({
        connectionId: connection.id,
        sourceType: "http_push",
        enabled: true,
      })
      .select(
        "id",
        "parameterId",
        "externalKey",
        "priority",
        "isPrimary",
      )
      .all();

    const sources = sourceRows ?? [];

    if (sources.length === 0) {
      return response(
        "Mapping parameter REST Push belum tersedia.",
        409,
      );
    }

    // 9. FIND DEVICE PARAMETERS
    const parameterRows = await db.orm.public.DeviceParameters
      .where({
        deviceId: device.id,
        enabled: true,
      })
      .select(
        "id",
        "code",
        "name",
        "dataType",
      )
      .all();

    const parameters = parameterRows ?? [];

    const parameterById = new Map(
      parameters.map((parameter) => [
        parameter.id,
        parameter,
      ]),
    );

    // 10. BUILD VALID TELEMETRY READINGS
    const readings: Array<{
      sourceId: string;
      parameterId: string;
      externalKey: string;
      numericValue: number | null;
      stringValue: string | null;
      booleanValue: boolean | null;
    }> = [];

    let skippedCount = 0;

    for (const source of sources) {
      const parameter = parameterById.get(
        source.parameterId,
      );

      if (!parameter) {
        skippedCount++;
        continue;
      }

      const externalKey = source.externalKey;

      const mappedValue = resolveJsonPath(data, externalKey);

      if (mappedValue === undefined) {
        continue;
      }

      const normalized = normalizeValue(
        mappedValue,
        parameter.dataType,
      );

      if (!normalized) {
        skippedCount++;
        continue;
      }

      readings.push({
        sourceId: source.id,
        parameterId: parameter.id,
        externalKey,
        ...normalized,
      });
    }

    if (readings.length === 0) {
      return response(
        "Tidak ada nilai telemetry valid yang cocok dengan mapping parameter.",
        422,
        {
          receivedAt: receivedAt.toISOString(),
          skipped: skippedCount,
        },
      );
    }

    // 11. PREPARE RAW PAYLOAD
    const safePayload = getSafePayload(payload);

    // 12. SAVE TELEMETRY AND CONNECTION STATUS
    const result = await db.transaction(async (tx) => {
      await tx.orm.public.TelemetryRaw.create({
        deviceId: device.id,
        connectionId: connection.id,
        sourceId: null,
        receivedAt,
        payload: safePayload,
        payloadFormat: "json",
      });

      let savedCount = 0;

      for (const reading of readings) {
        await tx.orm.public.DeviceTelemetry.create({
          deviceId: device.id,
          parameterId: reading.parameterId,
          connectionId: connection.id,
          sourceId: reading.sourceId,
          recordedAt,
          numericValue: reading.numericValue,
          stringValue: reading.stringValue,
          booleanValue: reading.booleanValue,
          quality: "good",
        });

        // Update latest parameter state.
        const existingState =
          await tx.orm.public.DeviceParameterStates
            .where({
              parameterId: reading.parameterId,
            })
            .select("id")
            .first();

        if (existingState) {
          await tx.orm.public.DeviceParameterStates
            .where({
              id: existingState.id,
            })
            .update({
              deviceId: device.id,
              numericValue: reading.numericValue,
              stringValue: reading.stringValue,
              booleanValue: reading.booleanValue,
              quality: "good",
              recordedAt,
            });
        } else {
          await tx.orm.public.DeviceParameterStates.create({
            deviceId: device.id,
            parameterId: reading.parameterId,
            numericValue: reading.numericValue,
            stringValue: reading.stringValue,
            booleanValue: reading.booleanValue,
            quality: "good",
            recordedAt,
          });
        }

        savedCount++;
      }

      // Update connection status and last-seen information.
      await tx.orm.public.DeviceConnections
        .where({
          id: connection.id,
        })
        .update({
          connectionStatus: "connected",
          lastConnectedAt: receivedAt,
          lastSeenAt: receivedAt,
          lastAttemptAt: receivedAt,
          lastError: null,
          retryCount: 0,
        });

      // Update device status.
      await tx.orm.public.Devices
        .where({
          id: device.id,
        })
        .update({
          status: "online",
        });

      // Record a connection event when transitioning to connected.
      if (connection.connectionStatus !== "connected") {
        await tx.orm.public.ConnectionEvents.create({
          connectionId: connection.id,
          eventType: "connected",
          status: "connected",
          message: "REST Push telemetry received successfully.",
          details: {
            source: "rest_push",
            savedCount,
            skippedCount,
            receivedAt: receivedAt.toISOString(),
          },
        });
      }

      return {
        savedCount,
      };
    });

    // 13. SUCCESS RESPONSE
    return response(
      "Telemetry berhasil diterima.",
      200,
      {
        data: {
          deviceKey: device.deviceKey,
          protocol: "http_push",
          receivedAt: receivedAt.toISOString(),
          deviceTimestamp: recordedAt.toISOString(),
          saved: result.savedCount,
          skipped: skippedCount,
        },
      },
    );
  } catch (error) {
    console.error("[REST_PUSH_INGEST]", error);

    return response(
      "Terjadi kesalahan saat memproses telemetry.",
      500,
    );
  }
}