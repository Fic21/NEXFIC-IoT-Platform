
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requirePermission } from "@/lib/permissions";
import {
  decryptConnectionSecret,
  type EncryptedSecret,
} from "@/lib/connection-secrets";

export const runtime = "nodejs";

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function getPath(value: unknown, path: string): unknown {
  if (!path) return value;

  return path.split(".").reduce<unknown>((current, key) => {
    if (Array.isArray(current) && /^\d+$/.test(key)) {
      return current[Number(key)];
    }

    if (isObject(current)) {
      if (key in current) return current[key];

      const matchingKey = Object.keys(current).find(
        (item) => item.toLowerCase() === key.toLowerCase()
      );

      return matchingKey ? current[matchingKey] : undefined;
    }

    return undefined;
  }, value);
}

function safeErrorCode(error: unknown): string {
  if (!(error instanceof Error)) {
    return "CONNECTION_TEST_FAILED";
  }

  if (
    error.name === "TimeoutError" ||
    error.name === "AbortError"
  ) {
    return "REQUEST_TIMEOUT";
  }

  const knownCodes = [
    "INVALID_LOGIN_URL",
    "LOGIN_FAILED",
    "TOKEN_NOT_FOUND",
    "ENDPOINT_FAILED",
    "INVALID_RESPONSE",
    "SECRET_NOT_FOUND",
    "INVALID_SECRET",
    "NO_ENABLED_ENDPOINT",
    "TLS_VERIFICATION_UNSUPPORTED",
    "INVALID_ENDPOINT_METHOD",
  ];

  return knownCodes.includes(error.message)
    ? error.message
    : "CONNECTION_TEST_FAILED";
}

function validateBaseUrl(value: string): URL {
  const url = new URL(value);

  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error("INVALID_RESPONSE");
  }

  return url;
}

function validateSameOriginUrl(
  value: string,
  baseUrl: URL
): URL {
  const url = new URL(value, `${baseUrl.origin}/`);

  if (
    url.origin !== baseUrl.origin ||
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.hash
  ) {
    throw new Error("INVALID_LOGIN_URL");
  }

  return url;
}

function extractCookies(headers: Headers): string {
  const getSetCookie = (
    headers as Headers & {
      getSetCookie?: () => string[];
    }
  ).getSetCookie;

  let cookies: string[] = [];

  if (typeof getSetCookie === "function") {
    cookies = getSetCookie.call(headers);
  } else {
    const combined = headers.get("set-cookie");

    if (combined) {
      cookies = combined.split(
        /,(?=\s*[^;,=\s]+=[^;,]*)/
      );
    }
  }

  return cookies
    .map((cookie) => cookie.split(";")[0].trim())
    .filter(Boolean)
    .join("; ");
}

async function readResponse(
  response: Response
): Promise<string> {
  const maxSize = 1024 * 1024;

  const contentLength = Number(
    response.headers.get("content-length") || 0
  );

  if (contentLength > maxSize) {
    throw new Error("INVALID_RESPONSE");
  }

  const text = await response.text();

  if (Buffer.byteLength(text, "utf8") > maxSize) {
    throw new Error("INVALID_RESPONSE");
  }

  return text;
}

async function requestWithTimeout(
  url: URL,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  return fetch(url, {
    ...init,
    redirect: "manual",
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
  });
}

async function updateConnectionStatus(
  deviceId: string,
  connectionId: string,
  status: "online" | "offline" | "error",
  errorMessage: string | null
) {
  const now = new Date();

  await db.transaction(async (tx) => {
    await tx.orm.public.DeviceConnections
      .where({ id: connectionId })
      .update({
        connectionStatus: status,
        lastAttemptAt: now,
        lastConnectedAt:
          status === "online" ? now : undefined,
        lastError: errorMessage,
        updatedAt: now,
      });

    await tx.orm.public.Devices
      .where({ id: deviceId })
      .update({
        status: status === "online" ? "online" : "offline",
        updatedAt: now,
      });
  });
}

export async function POST(
  _request: NextRequest,
  context: {
    params: Promise<{ deviceId: string }>;
  }
) {
  let deviceId = "";
  let connectionId = "";

  try {
    await requirePermission("devices.update");

    const { deviceId: requestedDeviceId } =
      await context.params;

    deviceId = requestedDeviceId;

    // DEVICE
    const device = await db.orm.public.Devices
      .where({ id: deviceId })
      .select("id")
      .first();

    if (!device) {
      return NextResponse.json(
        {
          success: false,
          message: "Device tidak ditemukan.",
        },
        { status: 404 }
      );
    }

    // CONNECTION
    const connection = await db.orm.public.DeviceConnections
      .where({
        deviceId,
        enabled: true,
      })
      .select("id", "protocol")
      .first();

    if (!connection) {
      return NextResponse.json(
        {
          success: false,
          message: "Koneksi aktif tidak ditemukan.",
        },
        { status: 404 }
      );
    }

    connectionId = connection.id;

    if (connection.protocol !== "rest") {
      throw new Error("INVALID_RESPONSE");
    }

    // REST CONFIGURATION
    const configuration =
      await db.orm.public.RestApiConfigurations
        .where({ connectionId })
        .select(
          "id",
          "baseUrl",
          "timeoutMs",
          "verifyTls",
          "authType",
          "defaultHeaders"
        )
        .first();

    if (!configuration) {
      throw new Error("INVALID_RESPONSE");
    }

    // ENDPOINT
    const endpoint =
      await db.orm.public.RestApiEndpoints
        .where({
          configurationId: configuration.id,
          enabled: true,
        })
        .select(
          "id",
          "name",
          "method",
          "path",
          "requestHeaders",
          "queryParameters",
          "requestBody",
          "responseFormat",
          "responsePath"
        )
        .first();

    if (!endpoint) {
      throw new Error("NO_ENABLED_ENDPOINT");
    }

    // BASE URL
    const baseUrl = validateBaseUrl(
      configuration.baseUrl
    );

    if (
      baseUrl.protocol === "https:" &&
      configuration.verifyTls === false
    ) {
      throw new Error("TLS_VERIFICATION_UNSUPPORTED");
    }

    // TIMEOUT
    const timeoutMs = Math.min(
      Math.max(
        Number(configuration.timeoutMs) || 15000,
        1000
      ),
      120000
    );

    // HEADERS
    const headers = new Headers({
      Accept: "application/json, text/plain, */*",
    });

    if (isObject(configuration.defaultHeaders)) {
      for (const [key, value] of Object.entries(
        configuration.defaultHeaders
      )) {
        if (typeof value === "string") {
          headers.set(key, value);
        }
      }
    }

    if (isObject(endpoint.requestHeaders)) {
      for (const [key, value] of Object.entries(
        endpoint.requestHeaders
      )) {
        if (typeof value === "string") {
          headers.set(key, value);
        }
      }
    }

    // CREDENTIALS
    let credentials: JsonObject = {};
    let sessionCookie = "";

    const authType = configuration.authType;

    if (authType !== "none") {
      const secret =
        await db.orm.public.ConnectionSecrets
          .where({
            connectionId,
            secretType: "authentication",
          })
          .select(
            "ciphertext",
            "nonce",
            "authenticationTag",
            "keyVersion"
          )
          .first();

      if (!secret) {
        throw new Error("SECRET_NOT_FOUND");
      }

      try {
        const plaintext = decryptConnectionSecret(
          secret as EncryptedSecret
        );

        const parsed: unknown = JSON.parse(plaintext);

        if (!isObject(parsed)) {
          throw new Error("INVALID_SECRET");
        }

        credentials = parsed;
      } catch {
        throw new Error("INVALID_SECRET");
      }
    }

    // BASIC AUTH
    if (authType === "basic") {
      const { username, password } = credentials;

      if (
        typeof username !== "string" ||
        typeof password !== "string"
      ) {
        throw new Error("INVALID_SECRET");
      }

      const encoded = Buffer.from(
        `${username}:${password}`
      ).toString("base64");

      headers.set(
        "Authorization",
        `Basic ${encoded}`
      );
    }

    // BEARER TOKEN
    if (authType === "bearer") {
      const token = credentials.token;

      if (
        typeof token !== "string" ||
        !token
      ) {
        throw new Error("INVALID_SECRET");
      }

      headers.set(
        "Authorization",
        `Bearer ${token}`
      );
    }

    // API KEY
    if (authType === "api_key") {
      const headerName = credentials.headerName;
      const key = credentials.key;
      const prefix = credentials.prefix;

      if (
        typeof headerName !== "string" ||
        typeof key !== "string" ||
        !headerName ||
        !key
      ) {
        throw new Error("INVALID_SECRET");
      }

      headers.set(
        headerName,
        typeof prefix === "string" && prefix
          ? `${prefix} ${key}`
          : key
      );
    }

    // LOGIN SESSION
    if (authType === "login_session") {
      const loginUrlValue = credentials.loginUrl;
      const loginMethod = credentials.method;
      const username = credentials.username;
      const password = credentials.password;
      const usernameField = credentials.usernameField;
      const passwordField = credentials.passwordField;

      if (
        typeof loginUrlValue !== "string" ||
        !["GET", "POST"].includes(
          String(loginMethod)
        ) ||
        typeof username !== "string" ||
        typeof password !== "string" ||
        typeof usernameField !== "string" ||
        typeof passwordField !== "string"
      ) {
        throw new Error("INVALID_SECRET");
      }

      const loginUrl = validateSameOriginUrl(
        loginUrlValue,
        baseUrl
      );

      const loginHeaders = new Headers({
        Accept: "application/json",
      });

      let loginBody: string | undefined;

      if (loginMethod === "GET") {
        loginUrl.searchParams.set(
          usernameField,
          username
        );

        loginUrl.searchParams.set(
          passwordField,
          password
        );
      } else {
        loginHeaders.set(
          "Content-Type",
          "application/json"
        );

        loginBody = JSON.stringify({
          [usernameField]: username,
          [passwordField]: password,
        });
      }

      // LOGIN REQUEST
      const loginResponse = await requestWithTimeout(
        loginUrl,
        {
          method: String(loginMethod),
          headers: loginHeaders,
          body: loginBody,
        },
        timeoutMs
      );

      if (!loginResponse.ok) {
        throw new Error("LOGIN_FAILED");
      }

      const loginText = await readResponse(
        loginResponse
      );

      let loginData: unknown;

      try {
        loginData = JSON.parse(loginText);
      } catch {
        throw new Error("INVALID_RESPONSE");
      }

      sessionCookie = extractCookies(
        loginResponse.headers
      );

      // TOKEN JSON PATH
      const tokenPath =
        typeof credentials.tokenJsonPath === "string"
          ? credentials.tokenJsonPath.trim()
          : "token";

      const token = getPath(
        loginData,
        tokenPath
      );

      const tokenHeaderName =
        typeof credentials.tokenHeaderName === "string" &&
        credentials.tokenHeaderName.trim()
          ? credentials.tokenHeaderName.trim()
          : "Authorization";

      if (
        typeof token === "string" &&
        token.length > 0
      ) {
        // CIRCUTOR EXPECTS:
        // Authorization: Bearer <token>
        const isAuthorization =
          tokenHeaderName.toLowerCase() ===
          "authorization";

        const tokenValue = token.trim();

        const headerValue = isAuthorization
          ? /^Bearer\s+/i.test(tokenValue)
            ? tokenValue
            : `Bearer ${tokenValue}`
          : tokenValue;

        headers.set(
          tokenHeaderName,
          headerValue
        );
      } else if (!sessionCookie) {
        throw new Error("TOKEN_NOT_FOUND");
      }
    }

    // SESSION COOKIE
    if (sessionCookie) {
      headers.set("Cookie", sessionCookie);
    }

    // ENDPOINT PATH VALIDATION
    if (
      !endpoint.path.startsWith("/") ||
      endpoint.path.startsWith("//")
    ) {
      throw new Error("INVALID_RESPONSE");
    }

    const endpointUrl = new URL(
      endpoint.path,
      baseUrl
    );

    if (
      endpointUrl.origin !== baseUrl.origin ||
      endpointUrl.username ||
      endpointUrl.password
    ) {
      throw new Error("INVALID_RESPONSE");
    }

    // QUERY PARAMETERS
    if (isObject(endpoint.queryParameters)) {
      for (const [key, value] of Object.entries(
        endpoint.queryParameters
      )) {
        if (
          value !== null &&
          value !== undefined
        ) {
          endpointUrl.searchParams.set(
            key,
            typeof value === "string"
              ? value
              : JSON.stringify(value)
          );
        }
      }
    }

    // HTTP METHOD
    const method = endpoint.method.toUpperCase();

    const allowedMethods = [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "HEAD",
      "OPTIONS",
    ];

    if (!allowedMethods.includes(method)) {
      throw new Error("INVALID_ENDPOINT_METHOD");
    }

    const hasBody = !["GET", "HEAD"].includes(
      method
    );

    let requestBody: string | undefined;

    if (
      hasBody &&
      endpoint.requestBody !== null &&
      endpoint.requestBody !== undefined
    ) {
      headers.set(
        "Content-Type",
        "application/json"
      );

      requestBody = JSON.stringify(
        endpoint.requestBody
      );
    }

    // DEVICE ENDPOINT REQUEST
    const endpointResponse =
      await requestWithTimeout(
        endpointUrl,
        {
          method,
          headers,
          body: requestBody,
        },
        timeoutMs
      );

    if (!endpointResponse.ok) {
      console.error(
        "Device endpoint returned HTTP status:",
        endpointResponse.status
      );

      throw new Error("ENDPOINT_FAILED");
    }

    const responseText = await readResponse(
      endpointResponse
    );

    if (
      !responseText.trim() &&
      method !== "HEAD"
    ) {
      throw new Error("INVALID_RESPONSE");
    }

    // RESPONSE VALIDATION
    let responseData: unknown = responseText;

    if (endpoint.responseFormat === "json") {
      try {
        responseData = JSON.parse(responseText);
      } catch {
        throw new Error("INVALID_RESPONSE");
      }

      if (endpoint.responsePath) {
        const extracted = getPath(
          responseData,
          endpoint.responsePath
        );

        if (extracted === undefined) {
          throw new Error("INVALID_RESPONSE");
        }
      }
    }

    // SUCCESS
    await updateConnectionStatus(
      deviceId,
      connectionId,
      "online",
      null
    );

    return NextResponse.json({
      success: true,
      message:
        "Koneksi berhasil. Endpoint perangkat memberikan respons valid.",
      data: {
        connectionStatus: "online",
        loginStatus:
          authType === "login_session"
            ? "success"
            : "not_required",
        endpoint: endpoint.name,
        httpStatus: endpointResponse.status,
        responseFormat: endpoint.responseFormat,
        responseBytes: Buffer.byteLength(
          responseText,
          "utf8"
        ),
        testedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    const errorCode = safeErrorCode(error);

    if (deviceId && connectionId) {
      try {
        await updateConnectionStatus(
          deviceId,
          connectionId,
          "error",
          errorCode
        );
      } catch {
        console.error(
          "Failed to update device connection status."
        );
      }
    }

    if (
      error instanceof Error &&
      error.message === "UNAUTHENTICATED"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Silakan login terlebih dahulu.",
        },
        { status: 401 }
      );
    }

    if (
      error instanceof Error &&
      error.message === "FORBIDDEN"
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Anda tidak memiliki izin menguji koneksi.",
        },
        { status: 403 }
      );
    }

    console.error(
      "Device connection test failed:",
      errorCode
    );

    const messages: Record<string, string> = {
      REQUEST_TIMEOUT:
        "Permintaan ke perangkat melewati batas waktu.",
      LOGIN_FAILED:
        "Login ke perangkat gagal. Periksa kredensial dan respons login.",
      TOKEN_NOT_FOUND:
        "Token autentikasi tidak ditemukan pada respons login.",
      ENDPOINT_FAILED:
        "Login berhasil atau dilewati, tetapi endpoint perangkat menolak permintaan.",
      INVALID_SECRET:
        "Konfigurasi kredensial tidak valid atau gagal dibaca.",
      SECRET_NOT_FOUND:
        "Data kredensial koneksi tidak ditemukan.",
      NO_ENABLED_ENDPOINT:
        "Tidak ada endpoint aktif untuk koneksi ini.",
      INVALID_LOGIN_URL:
        "URL login tidak valid atau berbeda origin dari Base URL.",
      INVALID_ENDPOINT_METHOD:
        "HTTP method endpoint tidak didukung.",
      INVALID_RESPONSE:
        "Format konfigurasi atau respons perangkat tidak valid.",
      TLS_VERIFICATION_UNSUPPORTED:
        "Pengaturan verifikasi TLS nonaktif belum didukung.",
    };

    return NextResponse.json(
      {
        success: false,
        message:
          messages[errorCode] ||
          "Pengujian koneksi gagal.",
        error: errorCode,
        data: {
          connectionStatus: "error",
          testedAt: new Date().toISOString(),
        },
      },
      { status: 502 }
    );
  }
}
