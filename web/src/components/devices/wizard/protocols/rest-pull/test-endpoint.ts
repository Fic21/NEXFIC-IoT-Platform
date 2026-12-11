type TestEndpointInput = {
  connection: {
    baseUrl: string;
    timeoutMs: number;
    verifyTls: boolean;
    authType: "none" | "basic" | "bearer" | "api_key" | "login_session";
    credentials?: Record<string, unknown>;
    defaultHeaders: Record<string, string>;
  };
  endpoint: {
    name: string;
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    path: string;
    requestHeaders: Record<string, string>;
    queryParameters: Record<string, string>;
    responseFormat: string;
    responsePath?: string;
  };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function requestRestPullEndpointTest(
  input: TestEndpointInput
): Promise<{ responseBody: unknown }> {
  const response = await fetch("/api/rest-pull/test-endpoint", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  const result: unknown = await response.json();

  if (
    !response.ok ||
    !isRecord(result) ||
    result.success !== true
  ) {
    const message = isRecord(result)
      ? result.message || result.error
      : undefined;

    throw new Error(
      typeof message === "string"
        ? message
        : `Pengujian gagal. HTTP ${response.status}`
    );
  }

  const data = isRecord(result.data) ? result.data : {};

  return {
    responseBody: data.responseBody,
  };
}
