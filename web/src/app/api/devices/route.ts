
import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { db } from "@/prisma/db";
import { requirePermission } from "@/lib/permissions";
import { encryptConnectionSecret } from "@/lib/connection-secrets";

export const runtime = "nodejs";

// JSON types compatible with Prisma JsonValue.
type JsonPrimitive = string | number | boolean | null;

type JsonValue =
  | JsonPrimitive
  | JsonValue[]
  | { [key: string]: JsonValue };

type JsonObject = { [key: string]: JsonValue };

type EndpointInput = {
  name: string;
  method: string;
  path: string;
  pollingIntervalMs?: number;
  enabled?: boolean;
  requestHeaders?: JsonObject;
  queryParameters?: JsonObject;
  requestBody?: JsonValue;
  responseFormat?: string;
  responsePath?: string;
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

type ParameterInput = {
  code: string;
  name: string;
  dataType: string;
  dataCategory?: "telemetry" | "device_info" | "operational" | "events";
  unit?: string;
  description?: string;
  endpointName: string;
  externalKey?: string;
  jsonPath: string;
  valueTransform?: string;
  priority?: number;
  isPrimary?: boolean;
};

type DeviceInput = {
  deviceKey: string;
  name: string;
  deviceType: string;
  manufacturer?: string;
  model?: string;
  location?: string;
  description?: string;
};

type ConnectionInput = {
  name: string;
  baseUrl: string;
  timeoutMs?: number;
  verifyTls?: boolean;
  authType: string;
  defaultHeaders?: JsonObject;
  credentials?: JsonObject;
  endpoints: EndpointInput[];
};

type CreateDeviceInput = {
  device: DeviceInput;
  connection: ConnectionInput;
  parameters?: ParameterInput[];
};

const AUTH_TYPES = [
  "none",
  "basic",
  "bearer",
  "api_key",
  "login_session",
];

const HTTP_METHODS = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
];

const DATA_TYPES = [
  "string",
  "number",
  "integer",
  "boolean",
  "json",
];

function isObject(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function toJsonValue(value: unknown): JsonValue {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(toJsonValue);
  }

  if (isObject(value)) {
    const result: JsonObject = {};

    for (const [key, item] of Object.entries(value)) {
      result[key] = toJsonValue(item);
    }

    return result;
  }

  throw new Error("INVALID_JSON_VALUE");
}

function toJsonObject(value: unknown): JsonObject {
  if (!isObject(value)) {
    throw new Error("INVALID_JSON_OBJECT");
  }

  return toJsonValue(value) as JsonObject;
}

function requiredString(
  value: unknown,
  field: string,
  maxLength: number
): string {
  if (
    typeof value !== "string" ||
    value.trim().length === 0 ||
    value.trim().length > maxLength
  ) {
    throw new Error(`INVALID_${field.toUpperCase()}`);
  }

  return value.trim();
}

function optionalString(
  value: unknown,
  field: string,
  maxLength: number
): string | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  return requiredString(value, field, maxLength);
}

function validateHeaders(
  value: unknown
): JsonObject | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (!isObject(value)) {
    throw new Error("INVALID_HEADERS");
  }

  const forbiddenHeaders = [
    "authorization",
    "proxy-authorization",
    "cookie",
    "set-cookie",
  ];

  for (const [name, headerValue] of Object.entries(value)) {
    if (
      forbiddenHeaders.includes(name.toLowerCase()) ||
      typeof headerValue !== "string"
    ) {
      throw new Error("INVALID_HEADERS");
    }
  }

  return toJsonObject(value);
}

function validateBaseUrl(value: unknown): string {
  const baseUrl = requiredString(value, "base_url", 2048);

  let parsed: URL;

  try {
    parsed = new URL(baseUrl);
  } catch {
    throw new Error("INVALID_BASE_URL");
  }

  if (
    !["http:", "https:"].includes(parsed.protocol) ||
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash
  ) {
    throw new Error("INVALID_BASE_URL");
  }

  return parsed.toString().replace(/\/$/, "");
}

function validateCredentials(
  authType: string,
  credentials: unknown
): JsonObject | undefined {
  if (authType === "none") {
    if (credentials !== undefined && credentials !== null) {
      if (!isObject(credentials) || Object.keys(credentials).length > 0) {
        throw new Error("UNEXPECTED_CREDENTIALS");
      }
    }

    return undefined;
  }

  if (!isObject(credentials)) {
    throw new Error("INVALID_CREDENTIALS");
  }

  if (authType === "basic") {
    return {
      username: requiredString(
        credentials.username,
        "username",
        255
      ),
      password: requiredString(
        credentials.password,
        "password",
        4096
      ),
    };
  }

  if (authType === "bearer") {
    return {
      token: requiredString(
        credentials.token,
        "token",
        4096
      ),
    };
  }

  if (authType === "api_key") {
    const prefix = optionalString(
      credentials.prefix,
      "prefix",
      80
    );

    return {
      headerName: requiredString(
        credentials.headerName,
        "header_name",
        120
      ),
      key: requiredString(
        credentials.key,
        "api_key",
        4096
      ),
      ...(prefix !== undefined ? { prefix } : {}),
    };
  }

  if (authType === "login_session") {
    const method = requiredString(
      credentials.method,
      "login_method",
      10
    ).toUpperCase();

    if (!["GET", "POST"].includes(method)) {
      throw new Error("INVALID_LOGIN_METHOD");
    }

    const tokenJsonPath = optionalString(
      credentials.tokenJsonPath,
      "token_json_path",
      255
    );

    const tokenHeaderName = optionalString(
      credentials.tokenHeaderName,
      "token_header_name",
      120
    );

    return {
      loginUrl: requiredString(
        credentials.loginUrl,
        "login_url",
        2048
      ),
      method,
      username: requiredString(
        credentials.username,
        "username",
        255
      ),
      password: requiredString(
        credentials.password,
        "password",
        4096
      ),
      usernameField: requiredString(
        credentials.usernameField,
        "username_field",
        120
      ),
      passwordField: requiredString(
        credentials.passwordField,
        "password_field",
        120
      ),
      ...(tokenJsonPath !== undefined ? { tokenJsonPath } : {}),
      ...(tokenHeaderName !== undefined ? { tokenHeaderName } : {}),
    };
  }

  throw new Error("INVALID_AUTH_TYPE");
}

function validateEndpoint(
  input: unknown,
  index: number
): EndpointInput {
  if (!isObject(input)) {
    throw new Error(`INVALID_ENDPOINT_${index}`);
  }

  const method = requiredString(
    input.method,
    "endpoint_method",
    10
  ).toUpperCase();

  if (!HTTP_METHODS.includes(method)) {
    throw new Error(`INVALID_ENDPOINT_METHOD_${index}`);
  }

  const path = requiredString(
    input.path,
    "endpoint_path",
    2048
  );

  if (
    !path.startsWith("/") ||
    path.startsWith("//") ||
    path.includes("://")
  ) {
    throw new Error(`INVALID_ENDPOINT_PATH_${index}`);
  }

  const interval = input.pollingIntervalMs ?? 5000;

  if (
    !Number.isInteger(interval) ||
    Number(interval) < 1000 ||
    Number(interval) > 86400000
  ) {
    throw new Error(`INVALID_POLLING_INTERVAL_${index}`);
  }

  const responseFormat = input.responseFormat ?? "json";

  if (!["json", "text", "xml"].includes(String(responseFormat))) {
    throw new Error(`INVALID_RESPONSE_FORMAT_${index}`);
  }

  const allowedCategories = [
    "telemetry",
    "device_info",
    "operational",
    "events",
  ] as const;

  const dataCategory = String(input.dataCategory ?? "telemetry").toLowerCase();

  if (!allowedCategories.includes(dataCategory as typeof allowedCategories[number])) {
    throw new Error(`INVALID_ENDPOINT_CATEGORY_${index}`);
  }

  if (input.isRequired !== undefined && typeof input.isRequired !== "boolean") {
    throw new Error(`INVALID_ENDPOINT_REQUIRED_${index}`);
  }

  if (input.historyEnabled !== undefined && typeof input.historyEnabled !== "boolean") {
    throw new Error(`INVALID_ENDPOINT_HISTORY_${index}`);
  }

  const rawFieldMappings = input.fieldMappings ?? [];
  if (!Array.isArray(rawFieldMappings) || rawFieldMappings.length > 200) {
    throw new Error(`INVALID_ENDPOINT_FIELD_MAPPINGS_${index}`);
  }

  const fieldMappings = rawFieldMappings.map((item, mappingIndex) => {
    if (!isObject(item)) throw new Error(`INVALID_FIELD_MAPPING_${index}_${mappingIndex}`);
    const dataType = String(item.dataType ?? "").toLowerCase();
    if (!["number", "string", "boolean"].includes(dataType)) {
      throw new Error(`INVALID_FIELD_MAPPING_TYPE_${index}_${mappingIndex}`);
    }
    const priority = Number(item.priority ?? mappingIndex + 1);
    if (!Number.isInteger(priority) || priority < 1 || priority > 1000) {
      throw new Error(`INVALID_FIELD_MAPPING_PRIORITY_${index}_${mappingIndex}`);
    }
    return {
      fieldKey: requiredString(item.fieldKey, "field_key", 100),
      fieldName: requiredString(item.fieldName, "field_name", 120),
      dataType: dataType as "number" | "string" | "boolean",
      externalKey: requiredString(item.externalKey, "field_external_key", 255),
      jsonPath: requiredString(item.jsonPath, "field_json_path", 500),
      priority,
      enabled: item.enabled !== false,
    };
  });

  const fieldKeys = fieldMappings.map((item) => item.fieldKey.toLowerCase());
  if (new Set(fieldKeys).size !== fieldKeys.length) {
    throw new Error(`DUPLICATE_ENDPOINT_FIELD_KEY_${index}`);
  }

  let queryParameters: JsonObject | undefined;

  if (input.queryParameters !== undefined) {
    if (!isObject(input.queryParameters)) {
      throw new Error(`INVALID_QUERY_PARAMETERS_${index}`);
    }

    queryParameters = toJsonObject(input.queryParameters);
  }

  let requestBody: JsonValue | undefined;

  if (input.requestBody !== undefined) {
    requestBody = toJsonValue(input.requestBody);
  }

  return {
    name: requiredString(
      input.name,
      "endpoint_name",
      120
    ),
    method,
    path,
    pollingIntervalMs: Number(interval),
    enabled: input.enabled !== false,
    requestHeaders: validateHeaders(input.requestHeaders),
    queryParameters,
    requestBody,
    responseFormat: String(responseFormat),
    responsePath: optionalString(
      input.responsePath,
      "response_path",
      255
    ),
    dataCategory: dataCategory as EndpointInput["dataCategory"],
    isRequired: input.isRequired !== false,
    historyEnabled:
      (
        dataCategory === "device_info" ||
        dataCategory === "operational" ||
        dataCategory === "events"
      ) && input.historyEnabled === true,
    fieldMappings,
  };
}

function validateParameter(
  input: unknown,
  index: number
): ParameterInput {
  if (!isObject(input)) {
    throw new Error(`INVALID_PARAMETER_${index}`);
  }

  const dataType = requiredString(
    input.dataType,
    "parameter_data_type",
    30
  ).toLowerCase();

  if (!DATA_TYPES.includes(dataType)) {
    throw new Error(`INVALID_PARAMETER_DATA_TYPE_${index}`);
  }

  const allowedParameterCategories = [
    "telemetry",
    "device_info",
    "operational",
    "events",
  ] as const;
  const dataCategory = input.dataCategory === undefined
    ? undefined
    : String(input.dataCategory).toLowerCase();

  if (
    dataCategory !== undefined &&
    !allowedParameterCategories.includes(
      dataCategory as typeof allowedParameterCategories[number]
    )
  ) {
    throw new Error(`INVALID_PARAMETER_DATA_CATEGORY_${index}`);
  }

  const priority = input.priority ?? 1;

  if (
    !Number.isInteger(priority) ||
    Number(priority) < 1 ||
    Number(priority) > 1000
  ) {
    throw new Error(`INVALID_PARAMETER_PRIORITY_${index}`);
  }

  return {
    code: requiredString(
      input.code,
      "parameter_code",
      100
    ),
    name: requiredString(
      input.name,
      "parameter_name",
      120
    ),
    dataType,
    dataCategory: dataCategory as ParameterInput["dataCategory"],
    unit: optionalString(
      input.unit,
      "parameter_unit",
      30
    ),
    description: optionalString(
      input.description,
      "parameter_description",
      2000
    ),
    endpointName: requiredString(
      input.endpointName,
      "parameter_endpoint_name",
      120
    ),
    externalKey: optionalString(
      input.externalKey,
      "parameter_external_key",
      255
    ),
    jsonPath: requiredString(
      input.jsonPath,
      "parameter_json_path",
      500
    ),
    valueTransform: optionalString(
      input.valueTransform,
      "parameter_value_transform",
      500
    ),
    priority: Number(priority),
    isPrimary: input.isPrimary === true,
  };
}

function validatePayload(body: unknown): CreateDeviceInput {
  if (
    !isObject(body) ||
    !isObject(body.device) ||
    !isObject(body.connection)
  ) {
    throw new Error("INVALID_PAYLOAD");
  }

  const device = body.device;
  const connection = body.connection;

  const deviceKey = requiredString(
    device.deviceKey,
    "device_key",
    100
  );

  const deviceName = requiredString(
    device.name,
    "device_name",
    120
  );

  const deviceType = requiredString(
    device.deviceType,
    "device_type",
    80
  );

  const authType = requiredString(
    connection.authType,
    "auth_type",
    30
  ).toLowerCase();

  if (!AUTH_TYPES.includes(authType)) {
    throw new Error("INVALID_AUTH_TYPE");
  }

  const timeoutMs = connection.timeoutMs ?? 10000;

  if (
    !Number.isInteger(timeoutMs) ||
    Number(timeoutMs) < 1000 ||
    Number(timeoutMs) > 120000
  ) {
    throw new Error("INVALID_TIMEOUT");
  }

  if (
    !Array.isArray(connection.endpoints) ||
    connection.endpoints.length === 0 ||
    connection.endpoints.length > 50
  ) {
    throw new Error("INVALID_ENDPOINTS");
  }

  const endpoints = connection.endpoints.map(
    (endpoint, index) => validateEndpoint(endpoint, index)
  );

  const endpointNames = endpoints.map((endpoint) =>
    endpoint.name.toLowerCase()
  );

  if (new Set(endpointNames).size !== endpointNames.length) {
    throw new Error("DUPLICATE_ENDPOINT_NAME");
  }

  const rawParameters = body.parameters ?? [];

  if (!Array.isArray(rawParameters) || rawParameters.length > 200) {
    throw new Error("INVALID_PARAMETERS");
  }

  const parameters = rawParameters.map(
    (parameter, index) => validateParameter(parameter, index)
  );

  const parameterCodes = parameters.map((parameter) =>
    parameter.code.toLowerCase()
  );

  if (new Set(parameterCodes).size !== parameterCodes.length) {
    throw new Error("DUPLICATE_PARAMETER_CODE");
  }

  for (const parameter of parameters) {
    const targetEndpoint = endpoints.find(
      endpoint => endpoint.name.toLowerCase() === parameter.endpointName.toLowerCase()
    );

    if (!targetEndpoint) {
      throw new Error("PARAMETER_ENDPOINT_NOT_FOUND");
    }

    if (!parameter.dataCategory) {
      parameter.dataCategory = targetEndpoint.dataCategory;
    }
  }

  const credentials = validateCredentials(
    authType,
    connection.credentials
  );

  return {
    device: {
      deviceKey,
      name: deviceName,
      deviceType,
      manufacturer: optionalString(
        device.manufacturer,
        "manufacturer",
        120
      ),
      model: optionalString(
        device.model,
        "model",
        120
      ),
      location: optionalString(
        device.location,
        "location",
        255
      ),
      description: optionalString(
        device.description,
        "description",
        4000
      ),
    },
    connection: {
      name: requiredString(
        connection.name,
        "connection_name",
        120
      ),
      baseUrl: validateBaseUrl(connection.baseUrl),
      timeoutMs: Number(timeoutMs),
      verifyTls: connection.verifyTls !== false,
      authType,
      defaultHeaders: validateHeaders(
        connection.defaultHeaders
      ),
      credentials,
      endpoints,
    },
    parameters,
  };
}

function validationError(message: string): boolean {
  return (
    message.startsWith("INVALID_") ||
    message.startsWith("DUPLICATE_") ||
    message === "PARAMETER_ENDPOINT_NOT_FOUND" ||
    message === "PARAMETER_ENDPOINT_NOT_TELEMETRY" ||
    message === "UNEXPECTED_CREDENTIALS"
  );
}

// ============================================================
// REST PUSH DEVICE CREATION
// ============================================================

async function createHttpPushDevice(
  rawBody: unknown,
  user: { userId: string }
) {
  if (!isObject(rawBody) || !isObject(rawBody.device)) {
    throw new Error("INVALID_PAYLOAD");
  }

  const deviceInput = rawBody.device;

  const connectionInput = isObject(rawBody.connection)
    ? rawBody.connection
    : {};

  const pushConfig = isObject(rawBody.pushConfig)
    ? rawBody.pushConfig
    : {};

  const deviceKey = requiredString(
    deviceInput.deviceKey,
    "device_key",
    100
  );

  const deviceName = requiredString(
    deviceInput.name,
    "device_name",
    120
  );

  const deviceType = requiredString(
    deviceInput.deviceType,
    "device_type",
    80
  );

  const intervalMs = pushConfig.intervalMs ?? 5000;

  if (
    !Number.isInteger(intervalMs) ||
    Number(intervalMs) < 1000 ||
    Number(intervalMs) > 86400000
  ) {
    throw new Error("INVALID_PUSH_INTERVAL");
  }

  const transport = String(pushConfig.transport ?? "https").toLowerCase();
  if (!["http", "https"].includes(transport)) {
    throw new Error("INVALID_PUSH_TRANSPORT");
  }

  const authHeader = String(pushConfig.authMethod ?? "bearer").toLowerCase();
  if (!["bearer", "api_key"].includes(authHeader)) {
    throw new Error("INVALID_PUSH_AUTH_METHOD");
  }

  const rawParameters = rawBody.parameters ?? [];

  if (!Array.isArray(rawParameters) || rawParameters.length > 200) {
    throw new Error("INVALID_PARAMETERS");
  }

  const parameters = rawParameters.map((item, index) => {
    if (!isObject(item)) {
      throw new Error(`INVALID_PARAMETER_${index}`);
    }

    const dataType = requiredString(
      item.dataType,
      "parameter_data_type",
      30
    ).toLowerCase();

    if (!DATA_TYPES.includes(dataType)) {
      throw new Error(`INVALID_PARAMETER_DATA_TYPE_${index}`);
    }

    const dataCategory = requiredString(
      item.dataCategory ?? "telemetry",
      "parameter_data_category",
      30
    ).toLowerCase();

    if (!["telemetry", "device_info", "operational", "events"].includes(dataCategory)) {
      throw new Error(`INVALID_PARAMETER_DATA_CATEGORY_${index}`);
    }

    const priority = item.priority ?? 1;

    if (
      !Number.isInteger(priority) ||
      Number(priority) < 1 ||
      Number(priority) > 1000
    ) {
      throw new Error(`INVALID_PARAMETER_PRIORITY_${index}`);
    }

    return {
      code: requiredString(
        item.code,
        "parameter_code",
        100
      ),
      name: requiredString(
        item.name,
        "parameter_name",
        120
      ),
      dataType,
      dataCategory,
      unit: optionalString(item.unit, "parameter_unit", 30),
      description: optionalString(
        item.description,
        "parameter_description",
        2000
      ),
      externalKey: requiredString(
        item.externalKey ?? item.jsonPath,
        "parameter_external_key",
        500
      ),
      priority: Number(priority),
      isPrimary: item.isPrimary === true,
    };
  });

  const parameterCodes = parameters.map((item) =>
    item.code.toLowerCase()
  );

  if (new Set(parameterCodes).size !== parameterCodes.length) {
    throw new Error("DUPLICATE_PARAMETER_CODE");
  }

  const apiKey = `nxf_${randomBytes(32).toString("hex")}`;

  const encrypted = encryptConnectionSecret(apiKey);

  return db.transaction(async (tx) => {
    const existingDevice = await tx.orm.public.Devices
      .where({ deviceKey })
      .select("id")
      .first();

    if (existingDevice) {
      throw new Error("DEVICE_KEY_EXISTS");
    }

    const device = await tx.orm.public.Devices.create({
      deviceKey,
      name: deviceName,
      deviceType,
      manufacturer: optionalString(
        deviceInput.manufacturer,
        "manufacturer",
        120
      ),
      model: optionalString(
        deviceInput.model,
        "model",
        120
      ),
      location: optionalString(
        deviceInput.location,
        "location",
        255
      ),
      description: optionalString(
        deviceInput.description,
        "description",
        4000
      ),
      ownerUserId: user.userId,
      status: "offline",
    });

    const connection = await tx.orm.public.DeviceConnections.create({
      deviceId: device.id,
      name: requiredString(
        connectionInput.name ?? "REST Push",
        "connection_name",
        120
      ),
      protocol: "http_push",
      enabled: true,
      connectionStatus: "unknown",
      retryCount: 0,
    });

    await tx.orm.public.RestPushConfigurations.create({
      connectionId: connection.id,
      sendIntervalMs: Number(intervalMs),
      transport,
      authHeader,
    });

    await tx.orm.public.ConnectionSecrets.create({
      connectionId: connection.id,
      secretType: "rest_push_api_key",
      ciphertext: encrypted.ciphertext,
      nonce: encrypted.nonce,
      authenticationTag: encrypted.authenticationTag,
      keyVersion: encrypted.keyVersion,
    });

    for (const parameter of parameters) {
      const createdParameter =
        await tx.orm.public.DeviceParameters.create({
          deviceId: device.id,
          code: parameter.code,
          name: parameter.name,
          dataType: parameter.dataType,
          dataCategory: parameter.dataCategory,
          unit: parameter.unit,
          description: parameter.description,
          enabled: true,
        });

      await tx.orm.public.DeviceParameterSources.create({
        parameterId: createdParameter.id,
        connectionId: connection.id,
        sourceType: "http_push",
        externalKey: parameter.externalKey,
        priority: parameter.priority,
        isPrimary: parameter.isPrimary,
        enabled: true,
      });
    }

    return {
      deviceId: device.id,
      connectionId: connection.id,
      parameterCount: parameters.length,
      connectionStatus: "unknown",
      ingestPath: "/api/rest-push/ingest",
      apiKey,
    };
  });
}

// ============================================================
// POST
// ============================================================

export async function POST(request: NextRequest) {
  try {
    const user = await requirePermission("devices.create");

    let rawBody: unknown;

    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Format JSON tidak valid." },
        { status: 400 }
      );
    }

    // Dedicated REST Push branch.
    // REST Pull validation and persistence remain unchanged.
    if (isObject(rawBody) && rawBody.protocol === "http_push") {
      try {
        const result = await createHttpPushDevice(rawBody, user);

        return NextResponse.json(
          {
            success: true,
            message: "Device REST Push berhasil disimpan.",
            data: result,
          },
          { status: 201 }
        );
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "INVALID_PAYLOAD";

        if (
          validationError(message) ||
          message.startsWith("INVALID_") ||
          message.startsWith("DUPLICATE_")
        ) {
          return NextResponse.json(
            { message: `Data tidak valid: ${message}` },
            { status: 400 }
          );
        }

        throw error;
      }
    }

    // Existing REST Pull branch.
    let input: CreateDeviceInput;

    try {
      input = validatePayload(rawBody);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "INVALID_PAYLOAD";

      if (validationError(message)) {
        return NextResponse.json(
          { message: `Data tidak valid: ${message}` },
          { status: 400 }
        );
      }

      throw error;
    }

    const result = await db.transaction(async (tx) => {
      const existingDevice = await tx.orm.public.Devices
        .where({ deviceKey: input.device.deviceKey })
        .select("id")
        .first();

      if (existingDevice) {
        throw new Error("DEVICE_KEY_EXISTS");
      }

      const device = await tx.orm.public.Devices.create({
        deviceKey: input.device.deviceKey,
        name: input.device.name,
        deviceType: input.device.deviceType,
        manufacturer: input.device.manufacturer,
        model: input.device.model,
        location: input.device.location,
        description: input.device.description,
        ownerUserId: user.userId,
        status: "offline",
      });

      const connection = await tx.orm.public.DeviceConnections.create({
        deviceId: device.id,
        name: input.connection.name,
        protocol: "rest",
        enabled: true,
        connectionStatus: "unknown",
        retryCount: 0,
      });

      const configuration =
        await tx.orm.public.RestApiConfigurations.create({
          connectionId: connection.id,
          baseUrl: input.connection.baseUrl,
          timeoutMs: input.connection.timeoutMs,
          verifyTls: input.connection.verifyTls,
          authType: input.connection.authType,
          defaultHeaders: input.connection.defaultHeaders,
        });

      const endpointIds = new Map<string, string>();

      for (const endpoint of input.connection.endpoints) {
        const createdEndpoint =
          await tx.orm.public.RestApiEndpoints.create({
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
            responsePath: endpoint.responsePath,
            dataCategory: endpoint.dataCategory,
            isRequired: endpoint.isRequired,
            historyEnabled: endpoint.historyEnabled,
            fieldMappings: endpoint.fieldMappings,
          });

        endpointIds.set(
          endpoint.name.toLowerCase(),
          createdEndpoint.id
        );
      }

      if (input.connection.credentials) {
        const encrypted = encryptConnectionSecret(
          JSON.stringify(input.connection.credentials)
        );

        await tx.orm.public.ConnectionSecrets.create({
          connectionId: connection.id,
          secretType: "authentication",
          ciphertext: encrypted.ciphertext,
          nonce: encrypted.nonce,
          authenticationTag: encrypted.authenticationTag,
          keyVersion: encrypted.keyVersion,
        });
      }

      for (const parameter of input.parameters ?? []) {
        const createdParameter =
          await tx.orm.public.DeviceParameters.create({
            deviceId: device.id,
            code: parameter.code,
            name: parameter.name,
            dataType: parameter.dataType,
            dataCategory: parameter.dataCategory ?? "telemetry",
            unit: parameter.unit,
            description: parameter.description,
            enabled: true,
          });

        const source =
          await tx.orm.public.DeviceParameterSources.create({
            parameterId: createdParameter.id,
            connectionId: connection.id,
            sourceType: "rest",
            externalKey: parameter.externalKey ?? parameter.code,
            priority: parameter.priority,
            isPrimary: parameter.isPrimary,
            enabled: true,
          });

        const endpointId = endpointIds.get(
          parameter.endpointName.toLowerCase()
        );

        if (!endpointId) {
          throw new Error("PARAMETER_ENDPOINT_NOT_FOUND");
        }

        await tx.orm.public.RestApiParameterMappings.create({
          sourceId: source.id,
          endpointId,
          jsonPath: parameter.jsonPath,
          valueTransform: parameter.valueTransform,
        });
      }

      return {
        deviceId: device.id,
        connectionId: connection.id,
        endpointCount: input.connection.endpoints.length,
        parameterCount: input.parameters?.length ?? 0,
      };
    });

    return NextResponse.json(
      {
        success: true,
        message: "Device berhasil disimpan.",
        data: {
          ...result,
          connectionStatus: "unknown",
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "UNAUTHENTICATED") {
        return NextResponse.json(
          { message: "Silakan login terlebih dahulu." },
          { status: 401 }
        );
      }

      if (error.message === "FORBIDDEN") {
        return NextResponse.json(
          {
            message:
              "Anda tidak memiliki izin menambahkan device.",
          },
          { status: 403 }
        );
      }

      if (error.message === "DEVICE_KEY_EXISTS") {
        return NextResponse.json(
          { message: "Device ID sudah digunakan." },
          { status: 409 }
        );
      }

      if (error.message === "PARAMETER_ENDPOINT_NOT_FOUND") {
        return NextResponse.json(
          {
            message:
              "Endpoint untuk parameter tidak ditemukan.",
          },
          { status: 400 }
        );
      }
    }

    console.error("Create device error:", error);

    return NextResponse.json(
      {
        message:
          "Gagal menyimpan device. Periksa konfigurasi server.",
      },
      { status: 500 }
    );
  }
}
