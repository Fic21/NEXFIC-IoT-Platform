export class RestPullHttpError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "RestPullHttpError";
    this.code = code;
  }
}

export function validateBaseUrl(value: string): URL {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new RestPullHttpError("INVALID_BASE_URL", "Base URL tidak valid.");
  }

  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new RestPullHttpError("INVALID_BASE_URL", "Base URL tidak diizinkan.");
  }

  return url;
}

export function validateSameOriginUrl(
  value: string,
  baseUrl: URL
): URL {
  let url: URL;

  try {
    url = new URL(value, `${baseUrl.origin}/`);
  } catch {
    throw new RestPullHttpError("INVALID_LOGIN_URL", "URL login tidak valid.");
  }

  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.origin !== baseUrl.origin ||
    url.username ||
    url.password ||
    url.hash
  ) {
    throw new RestPullHttpError(
      "INVALID_LOGIN_URL",
      "URL login harus berasal dari origin yang sama."
    );
  }

  return url;
}

const BLOCKED_HEADERS = new Set([
  "host",
  "content-length",
  "connection",
  "transfer-encoding",
  "authorization",
  "proxy-authorization",
  "cookie",
  "set-cookie",
]);

export function validateHeaders(
  headers: Record<string, unknown>
): Record<string, string> {
  const result: Record<string, string> = {};

  for (const [name, value] of Object.entries(headers)) {
    if (
      typeof value !== "string" ||
      BLOCKED_HEADERS.has(name.toLowerCase())
    ) {
      throw new RestPullHttpError(
        "INVALID_HEADERS",
        `Header tidak diizinkan: ${name}`
      );
    }

    result[name] = value;
  }

  return result;
}

export function extractCookies(response: Response): string[] {
  const headers = response.headers as Headers & {
    getSetCookie?: () => string[];
  };

  if (typeof headers.getSetCookie === "function") {
    return headers.getSetCookie().map((cookie) => cookie.split(";")[0]);
  }

  const combined = response.headers.get("set-cookie");
  if (!combined) return [];

  return combined
    .split(/,(?=\s*[^;,]+=)/)
    .map((cookie) => cookie.split(";")[0].trim())
    .filter(Boolean);
}

export async function requestWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  try {
    return await fetch(url, {
      ...init,
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError")
    ) {
      throw new RestPullHttpError("TIMEOUT", "Request melewati batas waktu.");
    }

    throw error;
  }
}

export async function readResponseText(
  response: Response,
  maxBytes = 1024 * 1024
): Promise<string> {
  const contentLength = Number(response.headers.get("content-length"));

  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new RestPullHttpError(
      "RESPONSE_TOO_LARGE",
      "Ukuran respons melebihi batas."
    );
  }

  if (!response.body) return "";

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let totalBytes = 0;
  let result = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      totalBytes += value.byteLength;

      if (totalBytes > maxBytes) {
        await reader.cancel();
        throw new RestPullHttpError(
          "RESPONSE_TOO_LARGE",
          "Ukuran respons melebihi batas."
        );
      }

      result += decoder.decode(value, { stream: true });
    }

    result += decoder.decode();
    return result;
  } finally {
    reader.releaseLock();
  }
}
