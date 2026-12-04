
import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/permissions";

export const runtime = "nodejs";

type JsonObject = Record<string, unknown>;

type TestRequest = {
  connection: {
    baseUrl: string;
    timeoutMs?: number;
    verifyTls?: boolean;
    authType: string;
    defaultHeaders?: JsonObject;
    credentials?: JsonObject;
  };
  endpoint: {
    name: string;
    method: string;
    path: string;
    requestHeaders?: JsonObject;
    queryParameters?: JsonObject;
    requestBody?: unknown;
    responseFormat?: string;
    responsePath?: string;
  };
};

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

      return matchingKey
        ? current[matchingKey]
        : undefined;
    }

    return undefined;
  }, value);
}

function validateBaseUrl(value: unknown): URL {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("INVALID_BASE_URL");
  }

  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new Error("INVALID_BASE_URL");
  }

  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error("INVALID_BASE_URL");
  }

  return url;
}

function validateSameOriginUrl(
  value: string,
  baseUrl: URL
): URL {
  let url: URL;

  try {
    url = new URL(value, `${baseUrl.origin}/`);
  } catch {
    throw new Error("INVALID_LOGIN_URL");
  }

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
    throw new Error("RESPONSE_TOO_LARGE");
  }

  const text = await response.text();

  if (Buffer.byteLength(text, "utf8") > maxSize) {
    throw new Error("RESPONSE_TOO_LARGE");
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

function validateHeaders(
  value: unknown,
  headers: Headers
) {
  if (value === undefined || value === null) return;

  if (!isObject(value)) {
    throw new Error("INVALID_HEADERS");
  }

  const forbiddenHeaders = [
    "host",
    "content-length",
    "connection",
    "transfer-encoding",
    "authorization",
    "proxy-authorization",
    "cookie",
    "set-cookie",
  ];

  for (const [key, item] of Object.entries(value)) {
    if (
      forbiddenHeaders.includes(key.toLowerCase()) ||
      typeof item !== "string"
    ) {
      throw new Error("INVALID_HEADERS");
    }

    headers.set(key, item);
  }
}

function getErrorCode(error: unknown): string {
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
    "INVALID_PAYLOAD",
    "INVALID_BASE_URL",
    "INVALID_LOGIN_URL",
    "INVALID_SECRET",
    "INVALID_HEADERS",
    "INVALID_ENDPOINT",
    "INVALID_ENDPOINT_METHOD",
    "INVALID_RESPONSE_FORMAT",
    "INVALID_RESPONSE",
    "LOGIN_FAILED",
    "TOKEN_NOT_FOUND",
    "ENDPOINT_FAILED",
    "TLS_VERIFICATION_UNSUPPORTED",
    "RESPONSE_TOO_LARGE",
  ];

  return knownCodes.includes(error.message)
    ? error.message
    : "CONNECTION_TEST_FAILED";
}

export async function POST(request: NextRequest) {
  const startedAt = Date.now();

  try {
    // PERMISSION
    await requirePermission("devices.create");

    // REQUEST BODY
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      throw new Error("INVALID_PAYLOAD");
    }

    if (
      !isObject(body) ||
      !isObject(body.connection) ||
      !isObject(body.endpoint)
    ) {
      throw new Error("INVALID_PAYLOAD");
    }

    const connection = body.connection;
    const endpoint = body.endpoint;

    // BASE URL
    const baseUrl = validateBaseUrl(
      connection.baseUrl
    );

    // TIMEOUT
    const timeoutMs = Math.min(
      Math.max(
        Number(connection.timeoutMs) || 15000,
        1000
      ),
      120000
    );

    // TLS
    if (
      baseUrl.protocol === "https:" &&
      connection.verifyTls === false
    ) {
      throw new Error("TLS_VERIFICATION_UNSUPPORTED");
    }

    // ENDPOINT VALIDATION
    if (
      typeof endpoint.name !== "string" ||
      typeof endpoint.method !== "string" ||
      typeof endpoint.path !== "string" ||
      !endpoint.name.trim() ||
      !endpoint.path.startsWith("/") ||
      endpoint.path.startsWith("//")
    ) {
      throw new Error("INVALID_ENDPOINT");
    }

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

    const responseFormat =
      endpoint.responseFormat ?? "json";

    if (
      !["json", "text", "xml"].includes(
        String(responseFormat)
      )
    ) {
      throw new Error("INVALID_RESPONSE_FORMAT");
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
      throw new Error("INVALID_ENDPOINT");
    }

    // QUERY PARAMETERS
    if (endpoint.queryParameters !== undefined) {
      if (!isObject(endpoint.queryParameters)) {
        throw new Error("INVALID_ENDPOINT");
      }

      for (const [key, value] of Object.entries(
        endpoint.queryParameters
      )) {
        if (value !== null && value !== undefined) {
          endpointUrl.searchParams.set(
            key,
            typeof value === "string"
              ? value
              : JSON.stringify(value)
          );
        }
      }
    }

    // HEADERS
    const headers = new Headers({
      Accept: "application/json, text/plain, */*",
    });

    validateHeaders(
      connection.defaultHeaders,
      headers
    );

    validateHeaders(
      endpoint.requestHeaders,
      headers
    );

    // AUTHENTICATION
    const authType = String(
      connection.authType || "none"
    ).toLowerCase();

    const credentials = isObject(connection.credentials)
      ? connection.credentials
      : {};

    let sessionCookie = "";
    let loginStatus:
      | "success"
      | "not_required" = "not_required";

    // BASIC AUTH
    if (authType === "basic") {
      const username = credentials.username;
      const password = credentials.password;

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
    else if (authType === "bearer") {
      const token = credentials.token;

      if (
        typeof token !== "string" ||
        !token.trim()
      ) {
        throw new Error("INVALID_SECRET");
      }

      headers.set(
        "Authorization",
        `Bearer ${token.trim()}`
      );
    }

    // API KEY
    else if (authType === "api_key") {
      const key =
        credentials.key ?? credentials.apiKey;

      const headerName =
        credentials.headerName ??
        credentials.apiKeyHeader;

      const prefix = credentials.prefix;

      if (
        typeof key !== "string" ||
        !key ||
        typeof headerName !== "string" ||
        !headerName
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
    else if (authType === "login_session") {
      const loginUrlValue = credentials.loginUrl;
      const loginMethod = String(
        credentials.method || "POST"
      ).toUpperCase();

      const username = credentials.username;
      const password = credentials.password;
      const usernameField = credentials.usernameField;
      const passwordField = credentials.passwordField;

      if (
        typeof loginUrlValue !== "string" ||
        !["GET", "POST"].includes(loginMethod) ||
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
          method: loginMethod,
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

      // TOKEN EXTRACTION
      const tokenPath =
        typeof credentials.tokenJsonPath === "string" &&
        credentials.tokenJsonPath.trim()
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
        token.trim()
      ) {
        const tokenValue = token.trim();

        const isAuthorization =
          tokenHeaderName.toLowerCase() ===
          "authorization";

        headers.set(
          tokenHeaderName,
          isAuthorization &&
          !/^Bearer\s+/i.test(tokenValue)
            ? `Bearer ${tokenValue}`
            : tokenValue
        );
      } else if (!sessionCookie) {
        throw new Error("TOKEN_NOT_FOUND");
      }

      loginStatus = "success";
    }

    else if (authType !== "none") {
      throw new Error("INVALID_SECRET");
    }

    // SESSION COOKIE
    if (sessionCookie) {
      headers.set("Cookie", sessionCookie);
    }

    // REQUEST BODY
    const hasBody = !["GET", "HEAD"].includes(method);

    let requestBody: string | undefined;

    if (
      hasBody &&
      endpoint.requestBody !== undefined &&
      endpoint.requestBody !== null
    ) {
      headers.set("Content-Type", "application/json");

      requestBody = JSON.stringify(
        endpoint.requestBody
      );
    }

    // DEVICE ENDPOINT REQUEST
    const endpointResponse = await requestWithTimeout(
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
        "Endpoint test HTTP status:",
        endpointResponse.status
      );

      return NextResponse.json(
        {
          success: false,
          message:
            "Endpoint perangkat menolak permintaan.",
          error: "ENDPOINT_FAILED",
          data: {
            loginStatus,
            httpStatus: endpointResponse.status,
            responseTimeMs: Date.now() - startedAt,
          },
        },
        { status: 502 }
      );
    }

    // READ RESPONSE
    const responseText = await readResponse(
      endpointResponse
    );

    // PARSE RESPONSE
    let responseBody: unknown = responseText;

    if (responseFormat === "json") {
      try {
        responseBody = responseText.trim()
          ? JSON.parse(responseText)
          : null;
      } catch {
        throw new Error("INVALID_RESPONSE");
      }
    }

    // RESPONSE PATH VALIDATION
    if (
      responseFormat === "json" &&
      typeof endpoint.responsePath === "string" &&
      endpoint.responsePath.trim()
    ) {
      const extracted = getPath(
        responseBody,
        endpoint.responsePath.trim()
      );

      if (extracted === undefined) {
        throw new Error("INVALID_RESPONSE");
      }
    }

    // SUCCESS
    return NextResponse.json({
      success: true,
      message: "Endpoint berhasil diuji.",
      data: {
        endpoint: endpoint.name,
        loginStatus,
        httpStatus: endpointResponse.status,
        responseFormat,
        responseBody,
        responseTimeMs: Date.now() - startedAt,
        responseBytes: Buffer.byteLength(
          responseText,
          "utf8"
        ),
        testedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    const errorCode = getErrorCode(error);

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
            "Anda tidak memiliki izin menguji endpoint.",
        },
        { status: 403 }
      );
    }

    console.error(
      "Test endpoint failed:",
      errorCode
    );

    const messages: Record<string, string> = {
      INVALID_PAYLOAD:
        "Data pengujian tidak lengkap atau tidak valid.",
      INVALID_BASE_URL:
        "Base URL tidak valid.",
      INVALID_LOGIN_URL:
        "URL login tidak valid atau berbeda origin dari Base URL.",
      INVALID_SECRET:
        "Konfigurasi autentikasi tidak valid.",
      INVALID_HEADERS:
        "Konfigurasi request headers tidak valid.",
      INVALID_ENDPOINT:
        "Konfigurasi endpoint tidak valid.",
      INVALID_ENDPOINT_METHOD:
        "HTTP method tidak didukung.",
      INVALID_RESPONSE_FORMAT:
        "Format respons tidak didukung.",
      INVALID_RESPONSE:
        "Respons perangkat bukan JSON valid atau tidak sesuai response path.",
      LOGIN_FAILED:
        "Login ke perangkat gagal. Periksa username dan password.",
      TOKEN_NOT_FOUND:
        "Token tidak ditemukan pada respons login.",
      ENDPOINT_FAILED:
        "Endpoint perangkat menolak permintaan.",
      REQUEST_TIMEOUT:
        "Permintaan ke perangkat melewati batas waktu.",
      TLS_VERIFICATION_UNSUPPORTED:
        "Verifikasi TLS nonaktif belum didukung.",
      RESPONSE_TOO_LARGE:
        "Ukuran respons perangkat melebihi batas 1 MB.",
    };

    const status =
      errorCode.startsWith("INVALID_") ? 400 : 502;

    return NextResponse.json(
      {
        success: false,
        message:
          messages[errorCode] ||
          "Pengujian endpoint gagal.",
        error: errorCode,
        data: {
          responseTimeMs: Date.now() - startedAt,
          testedAt: new Date().toISOString(),
        },
      },
      { status }
    );
  }
}
