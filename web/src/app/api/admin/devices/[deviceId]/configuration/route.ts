
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requirePermission } from "@/lib/permissions";
import {
  decryptConnectionSecret,
  type EncryptedSecret,
} from "@/lib/connection-secrets";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function safeJson(value: unknown): JsonObject {
  return isObject(value) ? value : {};
}

function stringValue(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function numberValue(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function booleanValue(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function sanitizeCredentials(
  credentials: JsonObject,
  authType: string,
): JsonObject {
  switch (authType) {
    case "login_session":
      return {
        loginUrl: stringValue(credentials.loginUrl),
        loginMethod:
          credentials.method === "GET" ? "GET" : "POST",
        usernameField: stringValue(
          credentials.usernameField,
          "username",
        ),
        passwordField: stringValue(
          credentials.passwordField,
          "password",
        ),
        tokenJsonPath: stringValue(
          credentials.tokenJsonPath,
          "token",
        ),
        tokenHeaderName: stringValue(
          credentials.tokenHeaderName,
          "Authorization",
        ),
      };

    case "api_key":
      return {
        apiKeyHeader: stringValue(
          credentials.headerName,
          "X-API-Key",
        ),
      };

    default:
      return {};
  }
}

export async function GET(
  _request: NextRequest,
  context: {
    params: Promise<{ deviceId: string }>;
  },
) {
  try {
    await requirePermission("devices.update");

    const { deviceId } = await context.params;

    if (!deviceId) {
      return NextResponse.json(
        {
          success: false,
          message: "Device ID wajib diberikan.",
        },
        { status: 400 },
      );
    }

    // 1. DEVICE
    const device = await db.orm.public.Devices
      .where({ id: deviceId })
      .select(
        "id",
        "deviceKey",
        "name",
        "deviceType",
        "manufacturer",
        "model",
        "location",
        "description",
        "status",
        "createdAt",
        "updatedAt",
      )
      .first();

    if (!device) {
      return NextResponse.json(
        {
          success: false,
          message: "Perangkat tidak ditemukan.",
        },
        { status: 404 },
      );
    }

    // 2. ACTIVE CONNECTION
    const connection = await db.orm.public.DeviceConnections
      .where({
        deviceId,
        enabled: true,
        deletedAt: null,
      })
      .select(
        "id",
        "name",
        "protocol",
        "enabled",
        "connectionStatus",
      )
      .first();

    if (!connection) {
      return NextResponse.json(
        {
          success: false,
          message: "Koneksi aktif perangkat tidak ditemukan.",
        },
        { status: 404 },
      );
    }

    if (connection.protocol !== "rest") {
      return NextResponse.json(
        {
          success: false,
          message:
            "Wizard Edit saat ini hanya mendukung koneksi REST API.",
        },
        { status: 409 },
      );
    }

    // 3. REST CONFIGURATION
    const configuration =
      await db.orm.public.RestApiConfigurations
        .where({ connectionId: connection.id })
        .select(
          "id",
          "baseUrl",
          "timeoutMs",
          "verifyTls",
          "authType",
          "defaultHeaders",
        )
        .first();

    if (!configuration) {
      return NextResponse.json(
        {
          success: false,
          message: "Konfigurasi REST API tidak ditemukan.",
        },
        { status: 404 },
      );
    }

    // 4. ENDPOINTS
    const endpointRows =
      await db.orm.public.RestApiEndpoints
        .where({
          configurationId: configuration.id,
        })
        .select(
          "id",
          "name",
          "method",
          "path",
          "pollingIntervalMs",
          "enabled",
          "requestHeaders",
          "queryParameters",
          "requestBody",
          "responseFormat",
          "responsePath",
        ).all();

    const endpoints = endpointRows ?? [];

    // 5. DEVICE PARAMETERS
    const parameterRows =
      await db.orm.public.DeviceParameters
        .where({ deviceId })
        .select(
          "id",
          "code",
          "name",
          "dataType",
          "unit",
          "description",
          "enabled",
        ).all();

    const parameters = parameterRows ?? [];

    // 6. PARAMETER SOURCES
    const sourceRows =
      await db.orm.public.DeviceParameterSources
        .where({
          connectionId: connection.id,
        })
        .select(
          "id",
          "parameterId",
          "sourceType",
          "externalKey",
          "priority",
          "isPrimary",
          "enabled",
        ).all();

    const sources = sourceRows ?? [];

    // 7. REST PARAMETER MAPPINGS
    // Relasi mapping berada pada source, bukan endpoint.
    const mappingRows = await Promise.all(
      sources.map(async (source) => {
        const mapping =
          await db.orm.public.RestApiParameterMappings
            .where({ sourceId: source.id })
            .select(
              "id",
              "sourceId",
              "endpointId",
              "jsonPath",
              "valueTransform",
            )
            .first();

        return mapping ? { source, mapping } : null;
      }),
    );

    const validMappings = mappingRows.filter(
      (
        item,
      ): item is NonNullable<typeof item> => item !== null,
    );

    const endpointById = new Map(
      endpoints.map((endpoint) => [
        endpoint.id,
        endpoint.name,
      ]),
    );

    const parameterById = new Map(
      parameters.map((parameter) => [
        parameter.id,
        parameter,
      ]),
    );

    const mappedParameters = validMappings
      .map(({ source, mapping }) => {
        const parameter = parameterById.get(
          source.parameterId,
        );

        const endpointName = endpointById.get(
          mapping.endpointId,
        );

        if (!parameter || !endpointName) {
          return null;
        }

        return {
          id: parameter.id,
          sourceId: source.id,
          mappingId: mapping.id,

          code: parameter.code,
          name: parameter.name,
          dataType: parameter.dataType,
          unit: parameter.unit ?? "",
          description: parameter.description ?? "",
          enabled: parameter.enabled,

          endpointName,
          externalKey: source.externalKey,
          jsonPath: mapping.jsonPath,
          valueTransform:
            mapping.valueTransform ?? "",

          priority: source.priority,
          isPrimary: source.isPrimary,
          sourceEnabled: source.enabled,
        };
      })
      .filter((item) => item !== null);

    // 8. SECRET METADATA
    // Kredensial didekripsi hanya di server.
    // Field sensitif tidak pernah dimasukkan ke response.
    const secret =
      configuration.authType !== "none"
        ? await db.orm.public.ConnectionSecrets
            .where({
              connectionId: connection.id,
              secretType: "authentication",
            })
            .select(
              "ciphertext",
              "nonce",
              "authenticationTag",
              "keyVersion",
            )
            .first()
        : null;

    let authSettings: JsonObject = {};

    if (secret) {
      try {
        const plaintext = decryptConnectionSecret(
          secret as EncryptedSecret,
        );

        const parsed: unknown = JSON.parse(plaintext);

        if (isObject(parsed)) {
          authSettings = sanitizeCredentials(
            parsed,
            configuration.authType,
          );
        }
      } catch {
        // Jangan mengirim detail kesalahan dekripsi
        // maupun data kredensial ke browser.
        authSettings = {};
      }
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          device: {
            id: device.id,
            deviceKey: device.deviceKey,
            name: device.name,
            deviceType: device.deviceType,
            manufacturer: device.manufacturer ?? "",
            model: device.model ?? "",
            location: device.location ?? "",
            description: device.description ?? "",
            status: device.status,
          },

          connection: {
            id: connection.id,
            name: connection.name,
            protocol: connection.protocol,
            enabled: connection.enabled,
            connectionStatus: connection.connectionStatus,

            baseUrl: configuration.baseUrl,
            timeoutMs: configuration.timeoutMs,
            verifyTls: configuration.verifyTls,
            authType: configuration.authType,

            defaultHeaders: safeJson(
              configuration.defaultHeaders,
            ),

            credentialsConfigured:
              configuration.authType === "none"
                ? false
                : Boolean(secret),

            authSettings,
          },

          endpoints: endpoints.map((endpoint) => ({
            id: endpoint.id,
            name: endpoint.name,
            method: endpoint.method,
            path: endpoint.path,
            pollingIntervalMs: numberValue(
              endpoint.pollingIntervalMs,
              5000,
            ),
            enabled: booleanValue(endpoint.enabled, true),
            requestHeaders: safeJson(
              endpoint.requestHeaders,
            ),
            queryParameters: safeJson(
              endpoint.queryParameters,
            ),
            requestBody: endpoint.requestBody ?? null,
            responseFormat: endpoint.responseFormat,
            responsePath: endpoint.responsePath ?? "",
          })),

          parameters: mappedParameters,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      },
    );
  } catch (error) {
    console.error(
      "[GET_DEVICE_CONFIGURATION]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error &&
          error.message === "UNAUTHORIZED"
            ? "Anda tidak memiliki izin untuk melihat konfigurasi perangkat."
            : "Gagal mengambil konfigurasi perangkat.",
      },
      { status: 500 },
    );
  }
}
