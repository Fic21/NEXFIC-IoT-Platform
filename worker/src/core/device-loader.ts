
import type { Pool } from "pg";
import { createDecipheriv } from "node:crypto";

import type {
  DeviceRuntimeConfig,
} from "../interfaces/telemetry.js";

type Row = Record<string, any>;

type EndpointConfig = {
  id: string;
  name: string;
  enabled: boolean;
  path: string;
  method: string;
  pollingIntervalMs: number;
  timeoutMs: number;
  responseFormat: string;
  responsePath: string | null;
  dataCategory: string;
  historyEnabled: boolean;
  fieldMappings: Array<{
    fieldKey: string;
    fieldName: string;
    dataType: string;
    externalKey: string;
    jsonPath: string;
    priority: number;
    enabled: boolean;
  }>;
  headers: Record<string, unknown>;
  queryParams: Record<string, unknown>;
  requestBody: unknown;
  mappings: Array<{
    parameterId: string;
    sourceId: string;
    jsonPath: string;
  }>;
};

function parseJson<T = Record<string, unknown>>(
  value: unknown,
  fallback: T = {} as T,
): T {
  if (value == null) return fallback;

  if (typeof value === "object") {
    return value as T;
  }

  try {
    return JSON.parse(String(value)) as T;
  } catch {
    return fallback;
  }
}

function decryptSecret(row: Row): string {
  const keyHex = process.env.DEVICE_SECRET_ENCRYPTION_KEY;

  if (!keyHex || !/^[a-fA-F0-9]{64}$/.test(keyHex)) {
    throw new Error(
      "DEVICE_SECRET_ENCRYPTION_KEY must contain 64 hexadecimal characters",
    );
  }

  if (Number(row.key_version) !== 1) {
    throw new Error(
      `Unsupported secret key version: ${row.key_version}`,
    );
  }

  const key = Buffer.from(keyHex, "hex");
  const nonce = Buffer.from(row.nonce, "base64");
  const ciphertext = Buffer.from(row.ciphertext, "base64");
  const tag = Buffer.from(row.authentication_tag, "base64");

  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    nonce,
  );

  decipher.setAuthTag(tag);

  return Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]).toString("utf8");
}

function decryptCredentials(
  rows: Row[],
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const row of rows) {
    const plaintext = decryptSecret(row);

    let parsed: unknown;

    try {
      parsed = JSON.parse(plaintext);
    } catch {
      parsed = { value: plaintext };
    }

    if (
      parsed !== null &&
      typeof parsed === "object" &&
      !Array.isArray(parsed)
    ) {
      Object.assign(result, parsed);
    } else {
      result[row.secret_type] = parsed;
    }
  }

  return result;
}

function toNumber(
  value: unknown,
  fallback: number,
): number {
  const number = Number(value);

  return Number.isFinite(number) && number > 0
    ? number
    : fallback;
}

function toObject(
  value: unknown,
): Record<string, unknown> {
  const parsed = parseJson<unknown>(value, {});

  if (
    parsed !== null &&
    typeof parsed === "object" &&
    !Array.isArray(parsed)
  ) {
    return parsed as Record<string, unknown>;
  }

  return {};
}

export class DeviceLoader {
  constructor(
    private readonly pool: Pool,
  ) {}

  async load(): Promise<DeviceRuntimeConfig[]> {
    const connections = await this.pool.query<Row>(`
      SELECT
        dc.id AS connection_id,
        dc.device_id,
        dc.protocol,
        dc.enabled AS connection_enabled,

        rac.id AS configuration_id,
        rac.base_url,
        rac.timeout_ms,
        rac.verify_tls,
        rac.auth_type,
        rac.default_headers

      FROM device_connections dc

      INNER JOIN rest_api_configurations rac
        ON rac.connection_id = dc.id

      WHERE dc.enabled = TRUE
  AND dc.deleted_at IS NULL

      ORDER BY dc.created_at ASC
    `);

    const devices: DeviceRuntimeConfig[] = [];

    for (const connection of connections.rows) {
      const connectionId = String(
        connection.connection_id,
      );

      const endpointResult = await this.pool.query<Row>(
        `
          SELECT
            id,
            name,
            method,
            path,
            polling_interval_ms,
            enabled,
            request_headers,
            query_parameters,
            request_body,
            response_format,
            response_path,
            data_category,
            history_enabled,
            field_mappings

          FROM rest_api_endpoints

          WHERE configuration_id = $1
            AND enabled = TRUE

          ORDER BY created_at ASC
        `,
        [connection.configuration_id],
      );

      const endpoints: EndpointConfig[] = [];

      for (const endpoint of endpointResult.rows) {
        const mappingResult = await this.pool.query<Row>(
          `
            SELECT
              rpm.source_id,
              rpm.endpoint_id,
              rpm.json_path,

              dps.parameter_id,
              dps.external_key,
              dps.source_type

            FROM rest_api_parameter_mappings rpm

            INNER JOIN device_parameter_sources dps
              ON dps.id = rpm.source_id

            INNER JOIN device_parameters dp
              ON dp.id = dps.parameter_id

            WHERE rpm.endpoint_id = $1
              AND dps.connection_id = $2
              AND dps.enabled = TRUE
              AND dp.enabled = TRUE

            ORDER BY dps.priority DESC
          `,
          [endpoint.id, connectionId],
        );

        const defaultHeaders = toObject(
          connection.default_headers,
        );

        const requestHeaders = toObject(
          endpoint.request_headers,
        );

        const queryParameters = toObject(
          endpoint.query_parameters,
        );

        const mappings = mappingResult.rows.map(
          (mapping) => ({
            parameterId: String(mapping.parameter_id),
            sourceId: String(mapping.source_id),
            jsonPath: String(mapping.json_path),
          }),
        );

        endpoints.push({
          id: String(endpoint.id),
          name: String(endpoint.name),
          enabled: Boolean(endpoint.enabled),
          path: String(endpoint.path),
          method: String(endpoint.method),

          pollingIntervalMs: toNumber(
            endpoint.polling_interval_ms,
            10000,
          ),

          timeoutMs: toNumber(
            connection.timeout_ms,
            10000,
          ),

          responseFormat: String(
            endpoint.response_format ?? "json",
          ),

          responsePath:
            endpoint.response_path == null
              ? null
              : String(endpoint.response_path),

          dataCategory: String(endpoint.data_category ?? "telemetry"),
          historyEnabled: Boolean(endpoint.history_enabled),
          fieldMappings: parseJson(endpoint.field_mappings, []),

          headers: {
            ...defaultHeaders,
            ...requestHeaders,
          },

          queryParams: queryParameters,

          requestBody: parseJson<unknown>(
            endpoint.request_body,
            undefined,
          ),

          mappings,
        });
      }

      const secretResult = await this.pool.query<Row>(
        `
          SELECT
            secret_type,
            ciphertext,
            nonce,
            authentication_tag,
            key_version

          FROM connection_secrets

          WHERE connection_id = $1
        `,
        [connectionId],
      );

      const credentials = decryptCredentials(
        secretResult.rows,
      );

      const config: Record<string, unknown> = {
        baseUrl: connection.base_url,
        timeoutMs: toNumber(
          connection.timeout_ms,
          10000,
        ),
        verifyTls: connection.verify_tls,
        authType: connection.auth_type,
        endpoints,

        login: {
          loginUrl: credentials.loginUrl,
          method: credentials.loginMethod,
          usernameField: credentials.usernameField,
          passwordField: credentials.passwordField,
          tokenJsonPath: credentials.tokenJsonPath,
          tokenHeaderName: credentials.tokenHeaderName,
        },
      };

      devices.push({
        deviceId: String(connection.device_id),
        connectionId,

        protocol: String(
          connection.protocol,
        ).toLowerCase(),

        pollingIntervalMs: 10000,

        timeoutMs: toNumber(
          connection.timeout_ms,
          10000,
        ),

        config,
        credentials,
      });
    }

    return devices;
  }
}
