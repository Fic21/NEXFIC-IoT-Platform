
import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { db } from "@/prisma/db";
import { decryptConnectionSecret } from "@/lib/connection-secrets";

export const runtime = "nodejs";

type JsonObject = Record<string, unknown>;

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

function isObject(value: unknown): value is JsonObject {
  return value !== null &&
    typeof value === "object" &&
    !Array.isArray(value);
}

function getApiKey(request: NextRequest): string | null {
  const authorization = request.headers.get("authorization");

  if (authorization?.startsWith("Bearer ")) {
    return authorization.slice(7).trim() || null;
  }

  return request.headers.get("x-api-key")?.trim() || null;
}

function compareKeys(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);

  return left.length === right.length &&
    timingSafeEqual(left, right);
}

function valueColumns(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return {
      numericValue: value,
      stringValue: null,
      booleanValue: null,
    };
  }

  if (typeof value === "boolean") {
    return {
      numericValue: null,
      stringValue: null,
      booleanValue: value,
    };
  }

  if (typeof value === "string") {
    return {
      numericValue: null,
      stringValue: value,
      booleanValue: null,
    };
  }

  return null;
}

export async function POST(request: NextRequest) {
  try {
    // 1. Ambil API Key.
    const apiKey = getApiKey(request);

    if (!apiKey) {
      return errorResponse("API Key tidak ditemukan.", 401);
    }

    // 2. Validasi payload.
    let payload: unknown;

    try {
      payload = await request.json();
    } catch {
      return errorResponse("Payload JSON tidak valid.", 400);
    }

    if (!isObject(payload) || !isObject(payload.data)) {
      return errorResponse("Payload harus memiliki object data.", 400);
    }

    const data = payload.data;

    if (Object.keys(data).length === 0) {
      return errorResponse("Data telemetry kosong.", 400);
    }

    // 3. Cari koneksi REST Push aktif.
    const connections = await db.orm.public.DeviceConnections
      .where({
        protocol: "http_push",
        enabled: true,
        deletedAt: null,
      })
      .select(
        "id",
        "deviceId",
        "connectionStatus",
        "lastConnectedAt"
      )
      .all();

    let matchedConnection: any = null;

    // 4. Validasi API Key dari secret terenkripsi.
    for (const connection of connections) {
      const secrets = await db.orm.public.ConnectionSecrets
        .where({
          connectionId: connection.id,
          secretType: "rest_push_api_key",
        })
        .select(
          "ciphertext",
          "nonce",
          "authenticationTag",
          "keyVersion"
        )
        .all();

      for (const secret of secrets) {
        try {
          const decrypted = decryptConnectionSecret({
            ciphertext: secret.ciphertext,
            nonce: secret.nonce,
            authenticationTag: secret.authenticationTag,
            keyVersion: secret.keyVersion,
          });

          if (compareKeys(decrypted, apiKey)) {
            matchedConnection = connection;
            break;
          }
        } catch {
          continue;
        }
      }

      if (matchedConnection) break;
    }

    if (!matchedConnection) {
      return errorResponse("API Key tidak valid.", 401);
    }

    const connectionId = matchedConnection.id;
    const deviceId = matchedConnection.deviceId;

    // 5. Validasi timestamp.
    const recordedAt = payload.timestamp
      ? new Date(payload.timestamp as string | number)
      : new Date();

    if (Number.isNaN(recordedAt.getTime())) {
      return errorResponse("Timestamp tidak valid.", 400);
    }

    // 6. Ambil mapping parameter koneksi.
    const sources = await db.orm.public.DeviceParameterSources
      .where({
        connectionId,
        enabled: true,
        sourceType: "http_push",
      })
      .select(
        "id",
        "parameterId",
        "externalKey"
      )
      .all();

    // 7. Simpan payload mentah.
    await db.orm.public.TelemetryRaw.create({
      deviceId,
      connectionId,
      sourceId: null,
      receivedAt: new Date(),
      payload: payload as any,
      payloadFormat: "json",
    });

    let savedCount = 0;
    let skippedCount = 0;

    // 8. Proses setiap mapping parameter.
    for (const source of sources) {
      if (
        !Object.prototype.hasOwnProperty.call(
          data,
          source.externalKey
        )
      ) {
        continue;
      }

      const columns = valueColumns(data[source.externalKey]);

      if (!columns) {
        skippedCount++;
        continue;
      }

      // Pastikan parameter masih aktif dan milik device.
      const parameter = await db.orm.public.DeviceParameters
        .where({
          id: source.parameterId,
          deviceId,
          enabled: true,
        })
        .select("id")
        .all();

      if (parameter.length === 0) {
        skippedCount++;
        continue;
      }

      // Simpan histori telemetry.
      await db.orm.public.DeviceTelemetry.create({
        deviceId,
        parameterId: source.parameterId,
        connectionId,
        sourceId: source.id,
        recordedAt,
        ...columns,
        quality: "good",
      });

      // Perbarui nilai terakhir parameter.
      const existingState = await db.orm.public.DeviceParameterStates
        .where({
          parameterId: source.parameterId,
        })
        .select("id")
        .all();

      if (existingState.length > 0) {
        await db.orm.public.DeviceParameterStates
          .where({
            parameterId: source.parameterId,
          })
          .update({
            ...columns,
            quality: "good",
            recordedAt,
            updatedAt: new Date(),
          });
      } else {
        await db.orm.public.DeviceParameterStates.create({
          deviceId,
          parameterId: source.parameterId,
          ...columns,
          quality: "good",
          recordedAt,
        });
      }

      savedCount++;
    }

    if (savedCount === 0) {
      return errorResponse(
        "Tidak ada parameter telemetry yang berhasil dipetakan.",
        422
      );
    }

    // 9. Perbarui status koneksi.
    const previousStatus = matchedConnection.connectionStatus;
    const now = new Date();

    await db.orm.public.DeviceConnections
      .where({ id: connectionId })
      .update({
        connectionStatus: "online",
        lastSeenAt: now,
        lastConnectedAt:
          previousStatus === "online"
            ? matchedConnection.lastConnectedAt
            : now,
        lastError: null,
        retryCount: 0,
      } as any);

    // 10. Catat event hanya ketika status berubah.
    if (previousStatus !== "online") {
      await db.orm.public.ConnectionEvents.create({
        connectionId,
        eventType: "connected",
        status: "online",
        message: "REST Push connection established.",
        details: {
          protocol: "http_push",
          savedParameters: savedCount,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Telemetry berhasil diterima.",
      deviceId,
      connectionId,
      receivedAt: now.toISOString(),
      savedParameters: savedCount,
      skippedParameters: skippedCount,
    });
  } catch (error) {
    console.error("[REST PUSH INGEST]", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal memproses REST Push.",
      },
      { status: 500 }
    );
  }
}
