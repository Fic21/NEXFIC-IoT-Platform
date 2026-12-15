
import type {
  DeviceRuntimeConfig,
  NormalizedReading,
  TelemetryValue,
} from "../../interfaces/telemetry.js";

import type {
  AdapterContext,
  EndpointPayload,
  EndpointFieldMapping,
  ProtocolAdapter,
} from "../../interfaces/protocol-adapter.js";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface RestMapping {
  parameterId: string;
  sourceId: string;
  jsonPath: string;
}

interface RestEndpoint {
  id: string;
  dataCategory: string;
  historyEnabled: boolean;
  fieldMappings: EndpointFieldMapping[];
  enabled?: boolean;
  path: string;
  method?: HttpMethod;
  pollingIntervalMs?: number;
  timeoutMs?: number;
  responsePath?: string;
  headers?: Record<string, string>;
  queryParams?: Record<string, string>;
  requestBody?: unknown;
  mappings: RestMapping[];
}

interface RestConfiguration {
  baseUrl: string;
  authType?: string;
  timeoutMs?: number;
  verifyTls?: boolean;
  endpoints: RestEndpoint[];

  login?: {
    loginUrl: string;
    method?: "GET" | "POST";
    usernameField?: string;
    passwordField?: string;
    tokenJsonPath?: string;
    tokenHeaderName?: string;
  };
}

function getConfig(device: DeviceRuntimeConfig): RestConfiguration {
  const config = device.config as unknown as RestConfiguration;

  if (!config.baseUrl) {
    throw new Error("REST configuration is missing baseUrl");
  }

  if (!Array.isArray(config.endpoints)) {
    throw new Error("REST configuration is missing endpoints");
  }

  return config;
}

function getPath(value: unknown, path: string): unknown {
  if (!path || path === "$") return value;

  const normalized = path.replace(/^\$\.?/, "");

  return normalized.split(".").filter(Boolean).reduce<unknown>(
    (current, key) => {
      if (current === null || current === undefined) return undefined;

      if (Array.isArray(current) && /^\d+$/.test(key)) {
        return current[Number(key)];
      }

      if (typeof current === "object") {
        const object = current as Record<string, unknown>;

        const actualKey = Object.keys(object).find(
          (item) => item.toLowerCase() === key.toLowerCase(),
        );

        return actualKey ? object[actualKey] : undefined;
      }

      return undefined;
    },
    value,
  );
}

function evaluateJsonPath(value: unknown, expression: string): unknown {
  const filterMatch = expression.match(
    /^\$\[\?\(@\.([A-Za-z0-9_]+)\s*==\s*["']([^"']+)["']\)\](?:\.(.+))?$/,
  );

  if (filterMatch) {
    if (!Array.isArray(value)) return undefined;

    const [, field, expected, remainingPath] = filterMatch;

    const matched = value.find((item) => {
      const actual = getPath(item, field);
      return String(actual).toLowerCase() === expected.toLowerCase();
    });

    return matched === undefined
      ? undefined
      : remainingPath
        ? getPath(matched, remainingPath)
        : matched;
  }

  return getPath(value, expression);
}

function normalizeValue(value: unknown): TelemetryValue | undefined {
  if (typeof value === "boolean") return value;

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();

    if (!trimmed) return undefined;

    const numeric = Number(trimmed);

    return Number.isFinite(numeric) ? numeric : trimmed;
  }

  return undefined;
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0
    ? value
    : undefined;
}

function setHeader(
  headers: Record<string, string>,
  name: string,
  value: string,
): void {
  const existing = Object.keys(headers).find(
    (key) => key.toLowerCase() === name.toLowerCase(),
  );

  if (existing) delete headers[existing];

  headers[name] = value;
}

function getCookieHeader(response: Response): string {
  const headers = response.headers as Headers & {
    getSetCookie?: () => string[];
  };

  const cookies = headers.getSetCookie?.() ?? [];
  return cookies.map((cookie) => cookie.split(";")[0]).filter(Boolean).join("; ");
}

function joinUrl(baseUrl: string, path: string): URL {
  const base = new URL(baseUrl);

  if (base.protocol !== "http:" && base.protocol !== "https:") {
    throw new Error("Only HTTP and HTTPS are supported by REST adapter");
  }

  return new URL(
    path,
    base.toString().endsWith("/") ? base : `${base.toString()}/`,
  );
}

function createRequestSignal(
  parentSignal: AbortSignal,
  timeoutMs: number,
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();

  const abortFromParent = () => controller.abort();

  if (parentSignal.aborted) {
    controller.abort();
  } else {
    parentSignal.addEventListener("abort", abortFromParent, { once: true });
  }

  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timeout);
      parentSignal.removeEventListener("abort", abortFromParent);
    },
  };
}

export class RestAdapter implements ProtocolAdapter {
  readonly protocol = "rest";

  async run(
    device: DeviceRuntimeConfig,
    context: AdapterContext,
  ): Promise<void> {
    const config = getConfig(device);

    const endpoints = config.endpoints.filter(
      (endpoint) => endpoint.enabled !== false,
    );

    if (endpoints.length === 0) {
      throw new Error("No enabled REST endpoints found");
    }

    await Promise.all(
      endpoints.map((endpoint) =>
        this.runEndpoint(device, config, endpoint, context),
      ),
    );
  }

  private async runEndpoint(
    device: DeviceRuntimeConfig,
    config: RestConfiguration,
    endpoint: RestEndpoint,
    context: AdapterContext,
  ): Promise<void> {
    const interval = Math.max(
      1000,
      endpoint.pollingIntervalMs ??
        device.pollingIntervalMs ??
        10000,
    );

    while (!context.signal.aborted) {
      try {
        const snapshot = await this.readEndpoint(
          device,
          config,
          endpoint,
          context.signal,
        );

        if (context.signal.aborted) break;

      await context.publish(snapshot);
      } catch (error) {
        if (context.signal.aborted) break;

        await context.reportFailure(error);
      }

      await this.delay(interval, context.signal);
    }
  }

  private async readEndpoint(
    device: DeviceRuntimeConfig,
    config: RestConfiguration,
    endpoint: RestEndpoint,
    parentSignal: AbortSignal,
  ): Promise<EndpointPayload> {
    const timeoutMs = Math.max(
      1000,
      endpoint.timeoutMs ??
        config.timeoutMs ??
        device.timeoutMs ??
        10000,
    );

    const request = createRequestSignal(parentSignal, timeoutMs);

    try {
      const headers: Record<string, string> = {
        Accept: "application/json",
        ...(endpoint.headers ?? {}),
      };

      const credentials = device.credentials ?? {};
      const authType = (config.authType ?? "none").toLowerCase();

      if (authType === "basic") {
        const username = asString(credentials.username);
        const password = asString(credentials.password);

        if (!username || password === undefined) {
          throw new Error("Basic authentication credentials are missing");
        }

        const encoded = Buffer.from(`${username}:${password}`).toString("base64");
        setHeader(headers, "Authorization", `Basic ${encoded}`);
      }

      if (authType === "bearer") {
        const token = asString(credentials.token);

        if (!token) throw new Error("Bearer token is missing");

        setHeader(headers, "Authorization", `Bearer ${token}`);
      }

      if (authType === "api_key") {
        const apiKey = asString(credentials.apiKey);
        const headerName = asString(credentials.headerName) ?? "X-API-Key";

        if (!apiKey) throw new Error("API key is missing");

        setHeader(headers, headerName, apiKey);
      }

      if (authType === "login_session") {
        const login = config.login;

        if (!login?.loginUrl) {
          throw new Error("Login-session configuration is missing loginUrl");
        }

        const username = asString(credentials.username);
        const password = asString(credentials.password);

        if (!username || password === undefined) {
          throw new Error("Login-session credentials are missing");
        }

        const baseUrl = new URL(config.baseUrl);

        // Mendukung URL relatif dan absolut.
        const loginUrl = new URL(login.loginUrl, baseUrl);

        if (
          loginUrl.protocol !== "http:" &&
          loginUrl.protocol !== "https:"
        ) {
          throw new Error("Login URL must use HTTP or HTTPS");
        }

        if (loginUrl.origin !== baseUrl.origin) {
          throw new Error("Login URL must have the same origin as baseUrl");
        }

        const loginMethod = login.method ?? "POST";
        const usernameField = login.usernameField ?? "username";
        const passwordField = login.passwordField ?? "password";

        const loginHeaders: Record<string, string> = {
          Accept: "application/json",
        };

        let loginBody: string | undefined;

        if (loginMethod === "GET") {
          loginUrl.searchParams.set(usernameField, username);
          loginUrl.searchParams.set(passwordField, password);
        } else {
          loginHeaders["Content-Type"] = "application/json";

          loginBody = JSON.stringify({
            [usernameField]: username,
            [passwordField]: password,
          });
        }

        const loginResponse = await fetch(loginUrl, {
          method: loginMethod,
          headers: loginHeaders,
          body: loginBody,
          signal: request.signal,
          redirect: "manual",
        });

        if (!loginResponse.ok) {
          throw new Error(
            `Login failed with HTTP ${loginResponse.status}`,
          );
        }

        const cookies = getCookieHeader(loginResponse);
        const loginText = await loginResponse.text();

        let loginData: unknown;

        try {
          loginData = loginText ? JSON.parse(loginText) : {};
        } catch {
          loginData = {};
        }

        // Default CIRCUTOR menggunakan properti "Token".
        const tokenPath = login.tokenJsonPath ?? "Token";
        const token = getPath(loginData, tokenPath);

        if (typeof token === "string" && token.length > 0) {
          const headerName = login.tokenHeaderName ?? "Authorization";

          const headerValue =
            headerName.toLowerCase() === "authorization"
              ? `Bearer ${token}`
              : token;

          setHeader(headers, headerName, headerValue);
        } else if (!cookies) {
          throw new Error(
            "Login response contains neither token nor cookie",
          );
        }

        if (cookies) {
          setHeader(headers, "Cookie", cookies);
        }
      }

      const url = joinUrl(config.baseUrl, endpoint.path);

      for (const [key, value] of Object.entries(endpoint.queryParams ?? {})) {
        url.searchParams.set(key, value);
      }

      const method = endpoint.method ?? "GET";
      const hasBody = !["GET", "DELETE"].includes(method);

      if (hasBody && endpoint.requestBody !== undefined) {
        setHeader(headers, "Content-Type", "application/json");
      }

      const response = await fetch(url, {
        method,
        headers,
        body:
          hasBody && endpoint.requestBody !== undefined
            ? JSON.stringify(endpoint.requestBody)
            : undefined,
        signal: request.signal,
        redirect: "manual",
      });

      if (!response.ok) {
        throw new Error(
          `REST request failed: ${method} ${url.pathname} HTTP ${response.status}`,
        );
      }

      const contentType = response.headers.get("content-type") ?? "";

      if (!contentType.toLowerCase().includes("json")) {
        throw new Error(
          `Expected JSON response, received ${contentType}`,
        );
      }

      const text = await response.text();

      if (text.length > 1_000_000) {
        throw new Error("REST response exceeds 1 MB limit");
      }

      const responseData: unknown = JSON.parse(text);

      const result = endpoint.responsePath
        ? getPath(responseData, endpoint.responsePath)
        : responseData;

      const recordedAt = new Date();
      const readings: NormalizedReading[] = [];

      for (const mapping of endpoint.mappings ?? []) {
        const rawValue = evaluateJsonPath(result, mapping.jsonPath);
        const value = normalizeValue(rawValue);

        if (value === undefined) continue;

        readings.push({
          deviceId: device.deviceId,
          connectionId: device.connectionId,
          parameterId: mapping.parameterId,
          sourceId: mapping.sourceId,
          value,
          quality: "good",
          recordedAt,
        });
      }

      return {
        endpointId: endpoint.id,
        dataCategory: endpoint.dataCategory,
        payload: result,
        historyEnabled: endpoint.historyEnabled,
        fieldMappings: endpoint.fieldMappings ?? [],
        readings,
        collectedAt: recordedAt,
      };
    } finally {
      request.cleanup();
    }
  }

  private delay(
    milliseconds: number,
    signal: AbortSignal,
  ): Promise<void> {
    return new Promise((resolve) => {
      if (signal.aborted) {
        resolve();
        return;
      }

      const timer = setTimeout(() => {
        signal.removeEventListener("abort", abort);
        resolve();
      }, milliseconds);

      const abort = () => {
        clearTimeout(timer);
        resolve();
      };

      signal.addEventListener("abort", abort, { once: true });
    });
  }
}
