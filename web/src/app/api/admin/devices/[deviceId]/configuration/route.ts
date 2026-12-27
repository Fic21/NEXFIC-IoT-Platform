
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requirePermission } from "@/lib/permissions";
import {
  decryptConnectionSecret,
  encryptConnectionSecret,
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
      const parameters = await db.orm.public.DeviceParameters
        .where({ deviceId })
        .select(
          "id", "code", "name", "dataType", "dataCategory",
          "unit", "description", "enabled"
        )
        .all();

      const sources = await db.orm.public.DeviceParameterSources
        .where({ connectionId: connection.id })
        .select(
          "id", "parameterId", "sourceType", "externalKey",
          "priority", "isPrimary", "enabled"
        )
        .all();

      const parameterById = new Map(
        (parameters ?? []).map((item) => [item.id, item])
      );

      const baseParameters = (sources ?? []).map((source) => {
        const parameter = parameterById.get(source.parameterId);
        if (!parameter) return null;

        return {
          id: parameter.id,
          sourceId: source.id,
          code: parameter.code,
          name: parameter.name,
          dataType: parameter.dataType,
          dataCategory: parameter.dataCategory ?? "telemetry",
          unit: parameter.unit ?? "",
          description: parameter.description ?? "",
          enabled: parameter.enabled,
          externalKey: source.externalKey,
          priority: source.priority,
          isPrimary: source.isPrimary,
          sourceEnabled: source.enabled,
        };
      }).filter((item) => item !== null);

      if (connection.protocol === "http_push") {
        const configuration = await db.orm.public.RestPushConfigurations
          .where({ connectionId: connection.id })
          .select("sendIntervalMs", "transport", "authHeader")
          .first();

        const apiKeySecret = await db.orm.public.ConnectionSecrets
          .where({
            connectionId: connection.id,
            secretType: "rest_push_api_key",
          })
          .select("id")
          .first();

        return NextResponse.json({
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
              pushConfig: {
                intervalMs: configuration?.sendIntervalMs ?? 5000,
                transport: configuration?.transport ?? "https",
                authMethod: configuration?.authHeader ?? "bearer",
              },
              apiKeyConfigured: Boolean(apiKeySecret),
            },
            endpoints: [],
            parameters: baseParameters,
          },
        }, {
          status: 200,
          headers: { "Cache-Control": "no-store, max-age=0" },
        });
      }

      if (connection.protocol === "mqtt") {
        const configuration = await db.orm.public.MqttConfigurations
          .where({ connectionId: connection.id })
          .select(
            "brokerHost", "brokerPort", "clientId",
            "protocolVersion", "keepAliveSeconds",
            "cleanSession", "tlsEnabled"
          )
          .first();

        if (!configuration) {
          return NextResponse.json(
            { success: false, message: "Konfigurasi MQTT tidak ditemukan." },
            { status: 404 }
          );
        }

        const topics = await db.orm.public.MqttTopics
          .where({ configurationId: (
            await db.orm.public.MqttConfigurations
              .where({ connectionId: connection.id })
              .select("id")
              .first()
          )?.id ?? "" })
          .select("id", "topic", "direction", "qos", "payloadFormat", "enabled")
          .all();

        const topicById = new Map(
          (topics ?? []).map((topic) => [topic.id, topic])
        );

        const mappedParameters = await Promise.all(
          (sources ?? []).map(async (source) => {
            const parameter = parameterById.get(source.parameterId);
            if (!parameter) return null;

            const mapping = await db.orm.public.MqttParameterMappings
              .where({ sourceId: source.id })
              .select("id", "topicId", "jsonPath", "valueField")
              .first();

            const topic = mapping ? topicById.get(mapping.topicId) : null;
            const baseParameter = baseParameters.find(
              (item) => item?.sourceId === source.id
            );
            if (!baseParameter) return null;

            return {
              ...baseParameter,
              ...(mapping ? { mappingId: mapping.id } : {}),
              ...(topic ? {
                topicId: topic.id,
                topic: topic.topic,
              } : {}),
              jsonPath: mapping?.jsonPath ?? "",
              valueField: mapping?.valueField ?? "",
            };
          })
        );

        return NextResponse.json({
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
              mqttConfig: {
                brokerUrl: configuration.brokerHost,
                port: configuration.brokerPort,
                clientId: configuration.clientId ?? "",
                protocolVersion: configuration.protocolVersion,
                keepAliveSeconds: configuration.keepAliveSeconds,
                cleanSession: configuration.cleanSession,
                topic: topics?.find((topic) => topic.direction === "subscribe")?.topic ?? "",
                qos: String(topics?.find((topic) => topic.direction === "subscribe")?.qos ?? 0),
                useTls: configuration.tlsEnabled,
              },
              credentialsConfigured: Boolean(
                await db.orm.public.ConnectionSecrets
                  .where({ connectionId: connection.id, secretType: "authentication" })
                  .select("id")
                  .first()
              ),
            },
            endpoints: [],
            topics: topics ?? [],
            parameters: mappedParameters.filter((item) => item !== null),
          },
        }, {
          status: 200,
          headers: { "Cache-Control": "no-store, max-age=0" },
        });
      }

      if (
        connection.protocol === "modbus_tcp" ||
        connection.protocol === "modbus_rtu"
      ) {
        const configuration = await db.orm.public.ModbusConfigurations
          .where({ connectionId: connection.id })
          .select(
            "transport", "host", "port", "serialPort", "baudRate",
            "dataBits", "stopBits", "parity", "unitId",
            "timeoutMs", "byteOrder"
          )
          .first();

        if (!configuration) {
          return NextResponse.json(
            { success: false, message: "Konfigurasi Modbus tidak ditemukan." },
            { status: 404 }
          );
        }

        const configRow = await db.orm.public.ModbusConfigurations
          .where({ connectionId: connection.id })
          .select("id")
          .first();

        const registers = configRow
          ? await db.orm.public.ModbusRegisterMappings
              .where({ configurationId: configRow.id })
              .select(
                "id", "name", "functionCode", "address", "dataType",
                "registerCount", "scale", "valueOffset",
                "pollingIntervalMs", "enabled"
              )
              .all()
          : [];

        const registerById = new Map(
          (registers ?? []).map((register) => [register.id, register])
        );

        const mappedParameters = await Promise.all(
          (sources ?? []).map(async (source) => {
            const parameter = parameterById.get(source.parameterId);
            if (!parameter) return null;

            const mappings = await db.orm.public.ModbusParameterMappings
              .where({ sourceId: source.id })
              .select("id", "registerMappingId")
              .all();

            const baseParameter = baseParameters.find(
              (item) => item?.sourceId === source.id
            );
            if (!baseParameter) return [];

            if (!mappings?.length) return [baseParameter];

            return (mappings ?? []).map((mapping) => {
              const register = registerById.get(mapping.registerMappingId);
              if (!register) return null;

              return {
                ...baseParameter,
                mappingId: mapping.id,
                registerMappingId: register.id,
                registerName: register.name,
                functionCode: register.functionCode,
                address: register.address,
                registerDataType: register.dataType,
                registerCount: register.registerCount,
                scale: register.scale,
                valueOffset: register.valueOffset,
                pollingIntervalMs: register.pollingIntervalMs,
              };
            }).filter((item) => item !== null);
          })
        );

        return NextResponse.json({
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
              modbusConfig: {
                mode: configuration.transport,
                host: configuration.host ?? "",
                port: configuration.port ?? 502,
                serialPort: configuration.serialPort ?? "",
                baudRate: configuration.baudRate ?? 9600,
                parity: configuration.parity ?? "none",
                dataBits: configuration.dataBits ?? 8,
                stopBits: configuration.stopBits ?? 1,
                slaveId: configuration.unitId,
                timeoutMs: configuration.timeoutMs,
                byteOrder: configuration.byteOrder,
              },
            },
            endpoints: [],
            registers: registers ?? [],
            parameters: mappedParameters.flat(),
          },
        }, {
          status: 200,
          headers: { "Cache-Control": "no-store, max-age=0" },
        });
      }

      return NextResponse.json(
        {
          success: false,
          message: `Protokol ${connection.protocol} belum didukung oleh Wizard Edit.`,
        },
        { status: 409 }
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
          "dataCategory",
          "isRequired",
          "historyEnabled",
          "fieldMappings",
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
          "dataCategory",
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

    const endpointCategoryById = new Map(
      endpoints.map((endpoint) => [
        endpoint.id,
        endpoint.dataCategory,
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
          dataCategory: parameter.dataCategory ?? endpointCategoryById.get(mapping.endpointId) ?? "telemetry",
          unit: parameter.unit ?? "",
          description: parameter.description ?? "",
          enabled: parameter.enabled,

          endpointId: mapping.endpointId,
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
            dataCategory: endpoint.dataCategory ?? "telemetry",
            isRequired: booleanValue(endpoint.isRequired, true),
            historyEnabled: booleanValue(endpoint.historyEnabled, false),
            fieldMappings: Array.isArray(endpoint.fieldMappings) ? endpoint.fieldMappings : [],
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


type DbJsonValue =
  | string
  | number
  | boolean
  | null
  | DbJsonValue[]
  | { [key: string]: DbJsonValue };

type DbJsonObject = { [key: string]: DbJsonValue };

function toDbJsonValue(value: unknown): DbJsonValue {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) return value;

  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("INVALID_JSON_NUMBER");
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(toDbJsonValue);
  }

  if (isObject(value)) {
    const result: DbJsonObject = {};
    for (const [key, item] of Object.entries(value)) {
      result[key] = toDbJsonValue(item);
    }
    return result;
  }

  throw new Error("INVALID_JSON_VALUE");
}

function toDbJsonObject(value: unknown): DbJsonObject {
  const result = toDbJsonValue(value ?? {});
  if (result === null || Array.isArray(result) || typeof result !== "object") {
    throw new Error("INVALID_JSON_OBJECT");
  }
  return result;
}

type EditEndpointInput = {
  id?: string;
  name: string;
  method: string;
  path: string;
  pollingIntervalMs: number;
  enabled: boolean;
  requestHeaders: DbJsonObject;
  queryParameters: DbJsonObject;
  requestBody: DbJsonValue;
  responseFormat: string;
  responsePath: string;
  dataCategory: "telemetry" | "device_info" | "operational" | "events";
  isRequired: boolean;
  historyEnabled: boolean;
  fieldMappings: {
    fieldKey: string;
    fieldName: string;
    dataType: "number" | "string" | "boolean";
    externalKey: string;
    jsonPath: string;
    priority: number;
    enabled: boolean;
  }[];
};

type EditParameterInput = {
  code: string;
  name: string;
  dataType: string;
  dataCategory: "telemetry" | "device_info" | "operational" | "events";
  unit?: string;
  description?: string;
  enabled: boolean;
  endpointId?: string;
  endpointName: string;
  externalKey: string;
  jsonPath: string;
  valueTransform?: string;
  priority: number;
  isPrimary: boolean;
  sourceEnabled: boolean;
};

function requiredText(value: unknown, field: string, max: number): string {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) {
    throw new Error(`INVALID_${field}`);
  }
  return value.trim();
}

function optionalText(value: unknown, max: number): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || value.trim().length > max) {
    throw new Error("INVALID_OPTIONAL_TEXT");
  }
  return value.trim() || null;
}

function validUuid(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function validateEditPayload(body: unknown) {
  if (!isObject(body) || !isObject(body.connection)) {
    throw new Error("INVALID_PAYLOAD");
  }

  const c = body.connection;
  const authType = requiredText(c.authType, "AUTH_TYPE", 30).toLowerCase();

  if (!["none", "basic", "bearer", "api_key", "login_session"].includes(authType)) {
    throw new Error("INVALID_AUTH_TYPE");
  }

  const baseUrl = requiredText(c.baseUrl, "BASE_URL", 2048);
  let parsedUrl: URL;

  try {
    parsedUrl = new URL(baseUrl);
  } catch {
    throw new Error("INVALID_BASE_URL");
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol) ||
      parsedUrl.username || parsedUrl.password || parsedUrl.search || parsedUrl.hash) {
    throw new Error("INVALID_BASE_URL");
  }

  const timeoutMs = Number(c.timeoutMs ?? 10000);
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 120000) {
    throw new Error("INVALID_TIMEOUT");
  }

  if (!Array.isArray(c.endpoints) || c.endpoints.length < 1 || c.endpoints.length > 50) {
    throw new Error("INVALID_ENDPOINTS");
  }

  const endpoints: EditEndpointInput[] = c.endpoints.map((item, index) => {
    if (!isObject(item)) throw new Error(`INVALID_ENDPOINT_${index}`);

    const method = requiredText(item.method, "ENDPOINT_METHOD", 10).toUpperCase();
    if (!["GET", "POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      throw new Error(`INVALID_ENDPOINT_METHOD_${index}`);
    }

    const path = requiredText(item.path, "ENDPOINT_PATH", 2048);
    if (!path.startsWith("/") || path.startsWith("//") || path.includes("://")) {
      throw new Error(`INVALID_ENDPOINT_PATH_${index}`);
    }

    const pollingIntervalMs = Number(item.pollingIntervalMs ?? 5000);
    if (!Number.isInteger(pollingIntervalMs) ||
        pollingIntervalMs < 1000 || pollingIntervalMs > 86400000) {
      throw new Error(`INVALID_POLLING_INTERVAL_${index}`);
    }

    const responseFormat = String(item.responseFormat ?? "json");
    if (!["json", "text", "xml"].includes(responseFormat)) {
      throw new Error(`INVALID_RESPONSE_FORMAT_${index}`);
    }

    const allowedCategories = [
      "telemetry",
      "device_info",
      "operational",
      "events",
    ] as const;

    const dataCategory = String(item.dataCategory ?? "telemetry").toLowerCase();
    if (!allowedCategories.includes(dataCategory as typeof allowedCategories[number])) {
      throw new Error(`INVALID_ENDPOINT_CATEGORY_${index}`);
    }

    if (item.isRequired !== undefined && typeof item.isRequired !== "boolean") {
      throw new Error(`INVALID_ENDPOINT_REQUIRED_${index}`);
    }

    if (item.historyEnabled !== undefined && typeof item.historyEnabled !== "boolean") {
      throw new Error(`INVALID_ENDPOINT_HISTORY_${index}`);
    }

    if (item.id !== undefined && !validUuid(item.id)) {
      throw new Error(`INVALID_ENDPOINT_ID_${index}`);
    }

    const rawFieldMappings = item.fieldMappings ?? [];
    if (!Array.isArray(rawFieldMappings) || rawFieldMappings.length > 200) {
      throw new Error(`INVALID_ENDPOINT_FIELD_MAPPINGS_${index}`);
    }
    const fieldMappings = rawFieldMappings.map((mapping, mappingIndex) => {
      if (!isObject(mapping)) throw new Error(`INVALID_FIELD_MAPPING_${index}_${mappingIndex}`);
      const dataType = requiredText(mapping.dataType, "FIELD_MAPPING_TYPE", 20).toLowerCase();
      if (!["number", "string", "boolean"].includes(dataType)) {
        throw new Error(`INVALID_FIELD_MAPPING_TYPE_${index}_${mappingIndex}`);
      }
      const priority = Number(mapping.priority ?? mappingIndex + 1);
      if (!Number.isInteger(priority) || priority < 1 || priority > 1000) {
        throw new Error(`INVALID_FIELD_MAPPING_PRIORITY_${index}_${mappingIndex}`);
      }
      return {
        fieldKey: requiredText(mapping.fieldKey, "FIELD_MAPPING_KEY", 100),
        fieldName: requiredText(mapping.fieldName, "FIELD_MAPPING_NAME", 120),
        dataType: dataType as "number" | "string" | "boolean",
        externalKey: requiredText(mapping.externalKey, "FIELD_MAPPING_EXTERNAL_KEY", 255),
        jsonPath: requiredText(mapping.jsonPath, "FIELD_MAPPING_JSON_PATH", 500),
        priority,
        enabled: mapping.enabled !== false,
      };
    });
    const fieldKeys = fieldMappings.map((mapping) => mapping.fieldKey.toLowerCase());
    if (new Set(fieldKeys).size !== fieldKeys.length) {
      throw new Error(`DUPLICATE_ENDPOINT_FIELD_KEY_${index}`);
    }

    return {
      id: typeof item.id === "string" ? item.id : undefined,
      name: requiredText(item.name, "ENDPOINT_NAME", 120),
      method,
      path,
      pollingIntervalMs,
      enabled: item.enabled !== false,
      requestHeaders: toDbJsonObject(item.requestHeaders),
      queryParameters: toDbJsonObject(item.queryParameters),
      requestBody: toDbJsonValue(item.requestBody ?? null),
      responseFormat,
      responsePath: typeof item.responsePath === "string" ? item.responsePath : "",
      dataCategory: dataCategory as EditEndpointInput["dataCategory"],
      isRequired: item.isRequired !== false,
      historyEnabled:
        (
          dataCategory === "device_info" ||
          dataCategory === "operational" ||
          dataCategory === "events"
        ) && item.historyEnabled === true,
      fieldMappings,
    };
  });

  const endpointNames = endpoints.map(e => e.name.toLowerCase());
  if (new Set(endpointNames).size !== endpointNames.length) {
    throw new Error("DUPLICATE_ENDPOINT_NAME");
  }

  if (!Array.isArray(body.parameters) || body.parameters.length > 200) {
    throw new Error("INVALID_PARAMETERS");
  }

  const parameters: EditParameterInput[] = body.parameters.map((item, index) => {
    if (!isObject(item)) throw new Error(`INVALID_PARAMETER_${index}`);

    const priority = Number(item.priority ?? 1);
    if (!Number.isInteger(priority) || priority < 1 || priority > 1000) {
      throw new Error(`INVALID_PARAMETER_PRIORITY_${index}`);
    }

    const endpointName = requiredText(item.endpointName, "PARAMETER_ENDPOINT", 120);
    const endpointId = typeof item.endpointId === "string" ? item.endpointId : undefined;

    if (endpointId && !validUuid(endpointId)) {
      throw new Error(`INVALID_PARAMETER_ENDPOINT_ID_${index}`);
    }

    const targetEndpoint = endpointId
      ? endpoints.find(e => e.id === endpointId)
      : endpoints.find(e => e.name.toLowerCase() === endpointName.toLowerCase());

    if (!targetEndpoint) {
      throw new Error("PARAMETER_ENDPOINT_NOT_FOUND");
    }

    const allowedParameterCategories = [
      "telemetry",
      "device_info",
      "operational",
      "events",
    ] as const;
    const dataCategory = String(
      item.dataCategory ?? targetEndpoint.dataCategory ?? "telemetry"
    ).toLowerCase();

    if (!allowedParameterCategories.includes(
      dataCategory as typeof allowedParameterCategories[number]
    )) {
      throw new Error(`INVALID_PARAMETER_DATA_CATEGORY_${index}`);
    }

    return {
      code: requiredText(item.code, "PARAMETER_CODE", 100),
      name: requiredText(item.name, "PARAMETER_NAME", 120),
      dataType: requiredText(item.dataType, "PARAMETER_DATA_TYPE", 30).toLowerCase(),
      dataCategory: dataCategory as EditParameterInput["dataCategory"],
      unit: optionalText(item.unit, 30) ?? undefined,
      description: optionalText(item.description, 2000) ?? undefined,
      enabled: item.enabled !== false,
      endpointId,
      endpointName,
      externalKey: optionalText(item.externalKey, 255) ?? requiredText(item.code, "PARAMETER_CODE", 100),
      jsonPath: requiredText(item.jsonPath, "PARAMETER_JSON_PATH", 500),
      valueTransform: optionalText(item.valueTransform, 500) ?? undefined,
      priority,
      isPrimary: item.isPrimary === true,
      sourceEnabled: item.sourceEnabled !== false,
    };
  });

  const parameterCodes = parameters.map(p => p.code.toLowerCase());
  if (new Set(parameterCodes).size !== parameterCodes.length) {
    throw new Error("DUPLICATE_PARAMETER_CODE");
  }

  return {
    connection: {
      name: requiredText(c.name, "CONNECTION_NAME", 120),
      baseUrl: parsedUrl.toString().replace(/\/$/, ""),
      timeoutMs,
      verifyTls: c.verifyTls !== false,
      authType,
      defaultHeaders: toDbJsonObject(c.defaultHeaders),
      credentials: isObject(c.credentials) ? c.credentials : {},
      endpoints,
    },
    parameters,
  };
}

async function updateNonRestDeviceConfiguration(deviceId: string, body: JsonObject) {
  const deviceInput = isObject(body.device) ? body.device : {};
  const connectionInput = isObject(body.connection) ? body.connection : {};
  const protocol = stringValue(connectionInput.protocol, stringValue(body.protocol)).toLowerCase();
  const allowedProtocols = ["http_push", "mqtt", "modbus_tcp", "modbus_rtu"];
  if (!allowedProtocols.includes(protocol)) throw new Error("UNSUPPORTED_EDIT_PROTOCOL");

  const parametersInput = Array.isArray(body.parameters) ? body.parameters : [];
  if (parametersInput.length > 200) throw new Error("INVALID_PARAMETERS");

  const parameters = parametersInput.map((raw, index) => {
    if (!isObject(raw)) throw new Error(`INVALID_PARAMETER_${index}`);
    const code = requiredText(raw.code, "PARAMETER_CODE", 100);
    const name = requiredText(raw.name, "PARAMETER_NAME", 120);
    const dataType = requiredText(raw.dataType, "PARAMETER_DATA_TYPE", 30).toLowerCase();
    const category = stringValue(raw.dataCategory, "telemetry").toLowerCase();
    if (!["telemetry", "device_info", "operational", "events"].includes(category)) {
      throw new Error(`INVALID_PARAMETER_CATEGORY_${index}`);
    }
    const priority = numberValue(raw.priority, 1);
    if (!Number.isInteger(priority) || priority < 1 || priority > 1000) {
      throw new Error(`INVALID_PARAMETER_PRIORITY_${index}`);
    }
    return {
      id: validUuid(raw.id) ? raw.id : undefined,
      code, name, dataType, dataCategory: category,
      unit: optionalText(raw.unit, 30),
      description: optionalText(raw.description, 2000),
      enabled: raw.enabled !== false,
      externalKey: optionalText(raw.externalKey, 255) ?? code,
      priority,
      isPrimary: raw.isPrimary === true,
      sourceEnabled: raw.sourceEnabled !== false,
      topicId: validUuid(raw.topicId) ? raw.topicId : undefined,
      topic: optionalText(raw.topic, 65535),
      jsonPath: optionalText(raw.jsonPath, 500),
      valueField: optionalText(raw.valueField, 255),
      registerMappingId: validUuid(raw.registerMappingId) ? raw.registerMappingId : undefined,
      registerName: optionalText(raw.registerName, 120),
    };
  });
  const codes = parameters.map((p) => p.code.toLowerCase());
  if (new Set(codes).size !== codes.length) throw new Error("DUPLICATE_PARAMETER_CODE");

  return db.transaction(async (tx) => {
    const connection = await tx.orm.public.DeviceConnections
      .where({ deviceId, enabled: true, deletedAt: null, protocol })
      .select("id", "name")
      .first();
    if (!connection) throw new Error("DEVICE_CONNECTION_NOT_FOUND");

    const deviceUpdate: Record<string, unknown> = { updatedAt: new Date() };
    for (const key of ["name", "deviceType", "manufacturer", "model", "location", "description"] as const) {
      if (typeof deviceInput[key] === "string") deviceUpdate[key] = deviceInput[key].trim();
    }
    if (Object.keys(deviceUpdate).length > 1) {
      await tx.orm.public.Devices.where({ id: deviceId }).update(deviceUpdate);
    }
    if (typeof connectionInput.name === "string" && connectionInput.name.trim()) {
      await tx.orm.public.DeviceConnections.where({ id: connection.id }).update({
        name: connectionInput.name.trim(), updatedAt: new Date(),
      });
    }

    let mqttConfigurationId: string | undefined;
    let modbusConfigurationId: string | undefined;
    let mqttTopics: Array<{ id: string; topic: string; direction: string }> = [];
    let modbusRegisters: Array<{ id: string; name: string }> = [];

    if (protocol === "http_push") {
      const push = isObject(connectionInput.pushConfig) ? connectionInput.pushConfig :
        (isObject(body.pushConfig) ? body.pushConfig : {});
      const intervalMs = numberValue(push.intervalMs, 5000);
      const transport = stringValue(push.transport, "https");
      const authMethod = stringValue(push.authMethod, "bearer");
      if (!Number.isInteger(intervalMs) || intervalMs < 1000 || intervalMs > 86400000) throw new Error("INVALID_PUSH_INTERVAL");
      if (!["http", "https"].includes(transport)) throw new Error("INVALID_PUSH_TRANSPORT");
      if (!["bearer", "api_key", "none"].includes(authMethod)) throw new Error("INVALID_PUSH_AUTH_METHOD");
      const old = await tx.orm.public.RestPushConfigurations.where({ connectionId: connection.id }).select("id").first();
      const values = { sendIntervalMs: intervalMs, transport, authHeader: authMethod, updatedAt: new Date() };
      if (old) await tx.orm.public.RestPushConfigurations.where({ id: old.id }).update(values);
      else await tx.orm.public.RestPushConfigurations.create({ connectionId: connection.id, ...values });
      // The existing REST Push API key is deliberately not read, replaced, or deleted.
    }

    if (protocol === "mqtt") {
      const mqtt = isObject(connectionInput.mqttConfig) ? connectionInput.mqttConfig :
        (isObject(body.mqttConfig) ? body.mqttConfig : {});
      const brokerUrl = requiredText(mqtt.brokerUrl, "MQTT_BROKER_URL", 2048);
      let parsedBroker: URL;
      try { parsedBroker = new URL(brokerUrl); } catch { throw new Error("INVALID_MQTT_BROKER_URL"); }
      if (!["mqtt:", "mqtts:", "ws:", "wss:"].includes(parsedBroker.protocol)) throw new Error("INVALID_MQTT_BROKER_URL");
      const brokerPort = numberValue(mqtt.port, parsedBroker.port ? Number(parsedBroker.port) : 1883);
      if (!Number.isInteger(brokerPort) || brokerPort < 1 || brokerPort > 65535) throw new Error("INVALID_MQTT_PORT");
      const old = await tx.orm.public.MqttConfigurations.where({ connectionId: connection.id }).select("id").first();
      const configValues = {
        brokerHost: brokerUrl, brokerPort,
        clientId: optionalText(mqtt.clientId, 255),
        tlsEnabled: mqtt.useTls === true || parsedBroker.protocol === "mqtts:" || parsedBroker.protocol === "wss:",
        updatedAt: new Date(),
      };
      let config;
      if (old) {
        await tx.orm.public.MqttConfigurations.where({ id: old.id }).update(configValues);
        config = old;
      } else {
        config = await tx.orm.public.MqttConfigurations.create({ connectionId: connection.id, ...configValues });
      }
      mqttConfigurationId = config.id;
      mqttTopics = await tx.orm.public.MqttTopics.where({ configurationId: mqttConfigurationId })
        .select("id", "topic", "direction").all() ?? [];

      const submittedTopics = Array.isArray(body.topics) ? body.topics : [];
      const topicInputs = submittedTopics.length ? submittedTopics :
        (typeof mqtt.topic === "string" && mqtt.topic.trim() ? [{ topic: mqtt.topic, direction: "subscribe", qos: mqtt.qos }] : []);
      for (const rawTopic of topicInputs) {
        if (!isObject(rawTopic)) continue;
        const topic = requiredText(rawTopic.topic, "MQTT_TOPIC", 65535);
        const direction = stringValue(rawTopic.direction, "subscribe").toLowerCase();
        const qos = numberValue(rawTopic.qos, 0);
        if (!["subscribe", "publish"].includes(direction) || !Number.isInteger(qos) || qos < 0 || qos > 2) throw new Error("INVALID_MQTT_TOPIC");
        const existing = mqttTopics.find((item) => item.topic === topic && item.direction === direction);
        if (!existing) {
          const created = await tx.orm.public.MqttTopics.create({
            configurationId: mqttConfigurationId, topic, direction, qos,
            payloadFormat: "json", enabled: rawTopic.enabled !== false,
          });
          mqttTopics.push({ id: created.id, topic, direction });
        } else {
          await tx.orm.public.MqttTopics.where({ id: existing.id }).update({ qos, enabled: rawTopic.enabled !== false });
        }
      }

      const username = typeof mqtt.username === "string" ? mqtt.username : "";
      const password = typeof mqtt.password === "string" ? mqtt.password : "";
      if (username || password) {
        const encrypted = encryptConnectionSecret(JSON.stringify({ username, password }));
        const oldSecret = await tx.orm.public.ConnectionSecrets.where({ connectionId: connection.id, secretType: "authentication" }).select("id").first();
        const secretValues = { ciphertext: encrypted.ciphertext, nonce: encrypted.nonce, authenticationTag: encrypted.authenticationTag, keyVersion: encrypted.keyVersion, updatedAt: new Date() };
        if (oldSecret) await tx.orm.public.ConnectionSecrets.where({ id: oldSecret.id }).update(secretValues);
        else await tx.orm.public.ConnectionSecrets.create({ connectionId: connection.id, secretType: "authentication", ...secretValues });
      }
    }

    if (protocol === "modbus_tcp" || protocol === "modbus_rtu") {
      const modbus = isObject(connectionInput.modbusConfig) ? connectionInput.modbusConfig :
        (isObject(body.modbusConfig) ? body.modbusConfig : {});
      const transport = protocol === "modbus_tcp" ? "tcp" : "rtu";
      const old = await tx.orm.public.ModbusConfigurations.where({ connectionId: connection.id }).select("id").first();
      const values = {
        transport,
        host: transport === "tcp" ? optionalText(modbus.host, 255) : null,
        port: transport === "tcp" ? numberValue(modbus.port, 502) : null,
        serialPort: transport === "rtu" ? optionalText(modbus.serialPort, 255) : null,
        baudRate: transport === "rtu" ? numberValue(modbus.baudRate, 9600) : null,
        dataBits: transport === "rtu" ? numberValue(modbus.dataBits, 8) : null,
        stopBits: transport === "rtu" ? numberValue(modbus.stopBits, 1) : null,
        parity: transport === "rtu" ? stringValue(modbus.parity, "none") : null,
        unitId: numberValue(modbus.slaveId, 1),
        timeoutMs: numberValue(modbus.timeoutMs, 3000),
        updatedAt: new Date(),
      };
      if (transport === "tcp" && !values.host) throw new Error("INVALID_MODBUS_HOST");
      if (transport === "rtu" && !values.serialPort) throw new Error("INVALID_MODBUS_SERIAL_PORT");
      if (!Number.isInteger(values.unitId) || values.unitId < 0 || values.unitId > 255 || !Number.isInteger(values.timeoutMs) || values.timeoutMs < 100 || values.timeoutMs > 120000) throw new Error("INVALID_MODBUS_SETTINGS");
      let config;
      if (old) {
        await tx.orm.public.ModbusConfigurations.where({ id: old.id }).update(values);
        config = old;
      } else {
        config = await tx.orm.public.ModbusConfigurations.create({ connectionId: connection.id, ...values });
      }
      modbusConfigurationId = config.id;
      modbusRegisters = await tx.orm.public.ModbusRegisterMappings.where({ configurationId: modbusConfigurationId }).select("id", "name").all() ?? [];

      // Register rows are updated/created only when explicitly supplied. Omitted rows remain untouched.
      if (Array.isArray(body.registers)) {
        for (const rawRegister of body.registers) {
          if (!isObject(rawRegister)) throw new Error("INVALID_MODBUS_REGISTER");
          const name = requiredText(rawRegister.name, "MODBUS_REGISTER_NAME", 120);
          const functionCode = numberValue(rawRegister.functionCode, 3);
          const address = numberValue(rawRegister.address, -1);
          const registerCount = numberValue(rawRegister.registerCount, 1);
          const pollingIntervalMs = numberValue(rawRegister.pollingIntervalMs, 5000);
          if (![1, 2, 3, 4, 5, 6, 15, 16].includes(functionCode) || !Number.isInteger(address) || address < 0 || address > 65535 || !Number.isInteger(registerCount) || registerCount < 1 || registerCount > 125 || !Number.isInteger(pollingIntervalMs) || pollingIntervalMs < 250 || pollingIntervalMs > 86400000) throw new Error("INVALID_MODBUS_REGISTER");
          const registerValues = {
            name, functionCode, address,
            dataType: requiredText(rawRegister.dataType, "MODBUS_REGISTER_DATA_TYPE", 30),
            registerCount,
            scale: numberValue(rawRegister.scale, 1),
            valueOffset: numberValue(rawRegister.valueOffset, 0),
            pollingIntervalMs,
            enabled: rawRegister.enabled !== false,
          };
          const existing = validUuid(rawRegister.id) ? modbusRegisters.find((item) => item.id === rawRegister.id) : modbusRegisters.find((item) => item.name === name);
          if (existing) {
            await tx.orm.public.ModbusRegisterMappings.where({ id: existing.id, configurationId: modbusConfigurationId }).update(registerValues);
          } else {
            const created = await tx.orm.public.ModbusRegisterMappings.create({ configurationId: modbusConfigurationId, ...registerValues });
            modbusRegisters.push({ id: created.id, name });
          }
        }
      }
    }

    const allParameters = await tx.orm.public.DeviceParameters.where({ deviceId }).select("id", "code").all() ?? [];
    const allSources = await tx.orm.public.DeviceParameterSources.where({ connectionId: connection.id }).select("id", "parameterId").all() ?? [];
    let savedCount = 0;

    for (const parameter of parameters) {
      let saved = allParameters.find((item) => item.code.toLowerCase() === parameter.code.toLowerCase());
      const parameterValues = {
        code: parameter.code, name: parameter.name, dataType: parameter.dataType,
        dataCategory: parameter.dataCategory, unit: parameter.unit,
        description: parameter.description, enabled: parameter.enabled, updatedAt: new Date(),
      };
      if (saved) await tx.orm.public.DeviceParameters.where({ id: saved.id, deviceId }).update(parameterValues);
      else saved = await tx.orm.public.DeviceParameters.create({ deviceId, ...parameterValues });

      let source = allSources.find((item) => item.parameterId === saved!.id);
      const sourceValues = {
        sourceType: protocol, externalKey: parameter.externalKey,
        priority: parameter.priority, isPrimary: parameter.isPrimary,
        enabled: parameter.sourceEnabled,
      };
      if (source) await tx.orm.public.DeviceParameterSources.where({ id: source.id }).update(sourceValues);
      else source = await tx.orm.public.DeviceParameterSources.create({ parameterId: saved.id, connectionId: connection.id, ...sourceValues });

      if (protocol === "mqtt") {
        const targetTopic = parameter.topicId
          ? mqttTopics.find((item) => item.id === parameter.topicId)
          : mqttTopics.find((item) => item.topic === parameter.topic && item.direction === "subscribe");
        if (targetTopic) {
          const oldMapping = await tx.orm.public.MqttParameterMappings.where({ sourceId: source.id }).select("id").first();
          const mappingValues = { topicId: targetTopic.id, jsonPath: parameter.jsonPath, valueField: parameter.valueField };
          if (oldMapping) await tx.orm.public.MqttParameterMappings.where({ id: oldMapping.id }).update(mappingValues);
          else await tx.orm.public.MqttParameterMappings.create({ sourceId: source.id, ...mappingValues });
        }
      }
      if (protocol === "modbus_tcp" || protocol === "modbus_rtu") {
        const targetRegister = parameter.registerMappingId
          ? modbusRegisters.find((item) => item.id === parameter.registerMappingId)
          : modbusRegisters.find((item) => item.name === parameter.registerName);
        if (targetRegister) {
          const oldMapping = await tx.orm.public.ModbusParameterMappings.where({ sourceId: source.id }).select("id").first();
          if (!oldMapping) await tx.orm.public.ModbusParameterMappings.create({ sourceId: source.id, registerMappingId: targetRegister.id });
          else await tx.orm.public.ModbusParameterMappings.where({ id: oldMapping.id }).update({ registerMappingId: targetRegister.id });
        }
      }
      savedCount += 1;
    }

    return { protocol, parameterCount: savedCount };
  });
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ deviceId: string }> },
) {
  try {
    await requirePermission("devices.update");

    const { deviceId } = await context.params;
    if (!validUuid(deviceId)) {
      return NextResponse.json(
        { success: false, message: "ID perangkat tidak valid." },
        { status: 400 },
      );
    }

    const body: unknown = await request.json();
    if (isObject(body)) {
      const connection = isObject(body.connection) ? body.connection : {};
      const protocol = stringValue(connection.protocol, stringValue(body.protocol)).toLowerCase();
      if (["http_push", "mqtt", "modbus_tcp", "modbus_rtu"].includes(protocol)) {
        const result = await updateNonRestDeviceConfiguration(deviceId, body);
        return NextResponse.json({
          success: true,
          message: "Konfigurasi perangkat berhasil diperbarui.",
          data: result,
        });
      }
    }
    const input = validateEditPayload(body);

    const result = await db.transaction(async (tx) => {
      const connection = await tx.orm.public.DeviceConnections
        .where({ deviceId, enabled: true, deletedAt: null, protocol: "rest" })
        .select("id", "name")
        .first();

      if (!connection) throw new Error("REST_CONNECTION_NOT_FOUND");

      const configuration = await tx.orm.public.RestApiConfigurations
        .where({ connectionId: connection.id })
        .select("id", "authType")
        .first();

      if (!configuration) throw new Error("REST_CONFIGURATION_NOT_FOUND");

      const existingEndpoints = await tx.orm.public.RestApiEndpoints
        .where({ configurationId: configuration.id })
        .select("id", "name")
        .all();

      const endpointIds = new Map<string, string>();
      const submittedEndpointIds = new Set<string>();

      for (const endpoint of input.connection.endpoints) {
        let saved;

        if (endpoint.id) {
          const existing = existingEndpoints?.find(e => e.id === endpoint.id);
          if (!existing) throw new Error("ENDPOINT_NOT_OWNED_BY_DEVICE");

          await tx.orm.public.RestApiEndpoints
            .where({ id: endpoint.id, configurationId: configuration.id })
            .update({
              name: endpoint.name,
              method: endpoint.method,
              path: endpoint.path,
              pollingIntervalMs: endpoint.pollingIntervalMs,
              enabled: endpoint.enabled,
              requestHeaders: endpoint.requestHeaders,
              queryParameters: endpoint.queryParameters,
              requestBody: endpoint.requestBody,
              responseFormat: endpoint.responseFormat,
              responsePath: endpoint.responsePath || null,
              dataCategory: endpoint.dataCategory,
              isRequired: endpoint.isRequired,
              historyEnabled: endpoint.historyEnabled,
              fieldMappings: endpoint.fieldMappings,
              updatedAt: new Date(),
            });

          saved = { id: endpoint.id };
        } else {
          saved = await tx.orm.public.RestApiEndpoints.create({
            configurationId: configuration.id,
            name: endpoint.name,
            method: endpoint.method,
            path: endpoint.path,
            pollingIntervalMs: endpoint.pollingIntervalMs,
            enabled: endpoint.enabled,
            requestHeaders: endpoint.requestHeaders,
            queryParameters: endpoint.queryParameters,
            requestBody: endpoint.requestBody,
            responseFormat: endpoint.responseFormat,
            responsePath: endpoint.responsePath || null,
            dataCategory: endpoint.dataCategory,
            isRequired: endpoint.isRequired,
            historyEnabled: endpoint.historyEnabled,
            fieldMappings: endpoint.fieldMappings,
          });
        }

        endpointIds.set(endpoint.name.toLowerCase(), saved.id);
        submittedEndpointIds.add(saved.id);
      }

      // Data endpoint yang tidak dikirim dipertahankan.
      // Nonaktifkan endpoint secara eksplisit melalui field enabled.

      await tx.orm.public.RestApiConfigurations
        .where({ id: configuration.id })
        .update({
          baseUrl: input.connection.baseUrl,
          timeoutMs: input.connection.timeoutMs,
          verifyTls: input.connection.verifyTls,
          authType: input.connection.authType,
          defaultHeaders: input.connection.defaultHeaders,
          updatedAt: new Date(),
        });

      const oldSecret = await tx.orm.public.ConnectionSecrets
        .where({ connectionId: connection.id, secretType: "authentication" })
        .select("id")
        .first();

      const credentials = input.connection.credentials;
      const hasNewCredentials = Object.keys(credentials).length > 0;

      if (input.connection.authType === "none") {
        if (oldSecret) {
          await tx.orm.public.ConnectionSecrets
            .where({ id: oldSecret.id })
            .delete();
        }
      } else if (hasNewCredentials) {
        const encrypted = encryptConnectionSecret(JSON.stringify(credentials));
        const secretData = {
          ciphertext: encrypted.ciphertext,
          nonce: encrypted.nonce,
          authenticationTag: encrypted.authenticationTag,
          keyVersion: encrypted.keyVersion,
          updatedAt: new Date(),
        };

        if (oldSecret) {
          await tx.orm.public.ConnectionSecrets
            .where({ id: oldSecret.id })
            .update(secretData);
        } else {
          await tx.orm.public.ConnectionSecrets.create({
            connectionId: connection.id,
            secretType: "authentication",
            ...secretData,
          });
        }
      } else if (!oldSecret || configuration.authType !== input.connection.authType) {
        throw new Error("AUTH_CREDENTIALS_REQUIRED");
      }

      const allParameters = await tx.orm.public.DeviceParameters
        .where({ deviceId })
        .select("id", "code", "enabled")
        .all();

      const allSources = await tx.orm.public.DeviceParameterSources
        .where({ connectionId: connection.id })
        .select("id", "parameterId", "enabled")
        .all();

      const submittedCodes = new Set(input.parameters.map(p => p.code.toLowerCase()));
      const parameterIds = new Map<string, string>();

      for (const parameter of input.parameters) {
        let savedParameter = allParameters?.find(
          p => p.code.toLowerCase() === parameter.code.toLowerCase()
        );

        if (savedParameter) {
          await tx.orm.public.DeviceParameters
            .where({ id: savedParameter.id, deviceId })
            .update({
              code: parameter.code,
              name: parameter.name,
              dataType: parameter.dataType,
              dataCategory: parameter.dataCategory,
              unit: parameter.unit ?? null,
              description: parameter.description ?? null,
              enabled: parameter.enabled,
              updatedAt: new Date(),
            });
        } else {
          savedParameter = await tx.orm.public.DeviceParameters.create({
            deviceId,
            code: parameter.code,
            name: parameter.name,
            dataType: parameter.dataType,
            dataCategory: parameter.dataCategory,
            unit: parameter.unit ?? null,
            description: parameter.description ?? null,
            enabled: parameter.enabled,
          });
        }

        parameterIds.set(parameter.code.toLowerCase(), savedParameter.id);

        const oldSource = allSources?.find(s => s.parameterId === savedParameter.id);

        let sourceId: string;

        if (oldSource) {
          sourceId = oldSource.id;
          await tx.orm.public.DeviceParameterSources
            .where({ id: sourceId })
            .update({
              sourceType: "rest",
              externalKey: parameter.externalKey,
              priority: parameter.priority,
              isPrimary: parameter.isPrimary,
              enabled: parameter.sourceEnabled,
            });
        } else {
          const source = await tx.orm.public.DeviceParameterSources.create({
            parameterId: savedParameter.id,
            connectionId: connection.id,
            sourceType: "rest",
            externalKey: parameter.externalKey,
            priority: parameter.priority,
            isPrimary: parameter.isPrimary,
            enabled: parameter.sourceEnabled,
          });
          sourceId = source.id;
        }

        const endpointId = parameter.endpointId
          ? endpointIds.get(
              input.connection.endpoints.find(e => e.id === parameter.endpointId)?.name.toLowerCase() ?? ""
            )
          : endpointIds.get(parameter.endpointName.toLowerCase());

        if (!endpointId) throw new Error("PARAMETER_ENDPOINT_NOT_FOUND");

        const oldMapping = await tx.orm.public.RestApiParameterMappings
          .where({ sourceId })
          .select("id")
          .first();

        if (oldMapping) {
          await tx.orm.public.RestApiParameterMappings
            .where({ id: oldMapping.id })
            .update({
              endpointId,
              jsonPath: parameter.jsonPath,
              valueTransform: parameter.valueTransform ?? null,
            });
        } else {
          await tx.orm.public.RestApiParameterMappings.create({
            sourceId,
            endpointId,
            jsonPath: parameter.jsonPath,
            valueTransform: parameter.valueTransform ?? null,
          });
        }
      }

      // Data parameter/source yang tidak dikirim dipertahankan.
      // Nonaktifkan source secara eksplisit melalui sourceEnabled.

      return {
        endpointCount: input.connection.endpoints.length,
        parameterCount: input.parameters.length,
      };
    });

    return NextResponse.json({
      success: true,
      message: "Konfigurasi perangkat berhasil diperbarui.",
      data: result,
    });
  } catch (error) {
    console.error("[PUT_DEVICE_CONFIGURATION]", error);

    const message = error instanceof Error ? error.message : "";

    const validationErrors = [
      "INVALID_PAYLOAD", "INVALID_AUTH_TYPE", "INVALID_BASE_URL",
      "INVALID_TIMEOUT", "INVALID_ENDPOINTS", "INVALID_PARAMETERS",
      "DUPLICATE_ENDPOINT_NAME", "DUPLICATE_PARAMETER_CODE",
      "PARAMETER_ENDPOINT_NOT_FOUND", "PARAMETER_ENDPOINT_NOT_TELEMETRY",
      "AUTH_CREDENTIALS_REQUIRED", "ENDPOINT_NOT_OWNED_BY_DEVICE",
    ];

    const status =
      message === "UNAUTHENTICATED" ? 401 :
      message === "FORBIDDEN" ? 403 :
      message === "REST_CONNECTION_NOT_FOUND" ||
      message === "REST_CONFIGURATION_NOT_FOUND" ? 404 :
      validationErrors.includes(message) || message.startsWith("INVALID_") ? 400 :
      500;

    return NextResponse.json(
      {
        success: false,
        message:
          status === 400 ? `Konfigurasi tidak valid: ${message}` :
          status === 401 ? "Silakan login terlebih dahulu." :
          status === 403 ? "Anda tidak memiliki izin mengubah konfigurasi perangkat." :
          status === 404 ? "Koneksi REST perangkat tidak ditemukan." :
          "Gagal memperbarui konfigurasi perangkat.",
      },
      { status },
    );
  }
}
