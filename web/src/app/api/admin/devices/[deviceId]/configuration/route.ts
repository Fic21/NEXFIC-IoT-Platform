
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

        if (
          !parameter ||
          !endpointName ||
          endpointCategoryById.get(mapping.endpointId) !== "telemetry"
        ) {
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

    if (targetEndpoint.dataCategory !== "telemetry") {
      throw new Error("PARAMETER_ENDPOINT_NOT_TELEMETRY");
    }

    return {
      code: requiredText(item.code, "PARAMETER_CODE", 100),
      name: requiredText(item.name, "PARAMETER_NAME", 120),
      dataType: requiredText(item.dataType, "PARAMETER_DATA_TYPE", 30).toLowerCase(),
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

      for (const oldEndpoint of existingEndpoints ?? []) {
        if (!submittedEndpointIds.has(oldEndpoint.id)) {
          await tx.orm.public.RestApiEndpoints
            .where({ id: oldEndpoint.id })
            .update({ enabled: false, updatedAt: new Date() });
        }
      }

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

      for (const source of allSources ?? []) {
        const parameter = allParameters?.find(p => p.id === source.parameterId);
        if (!parameter || submittedCodes.has(parameter.code.toLowerCase())) continue;

        await tx.orm.public.DeviceParameterSources
          .where({ id: source.id })
          .update({ enabled: false });

        const relatedSources = await tx.orm.public.DeviceParameterSources
          .where({ parameterId: source.parameterId })
          .select("id", "enabled")
          .all();

        const hasOtherEnabledSource = (relatedSources ?? []).some(
          s => s.id !== source.id && s.enabled
        );

        if (!hasOtherEnabledSource) {
          await tx.orm.public.DeviceParameters
            .where({ id: source.parameterId, deviceId })
            .update({ enabled: false, updatedAt: new Date() });
        }
      }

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
