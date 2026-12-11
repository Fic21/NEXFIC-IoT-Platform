import { readResponsePath } from "../../../../../lib/rest-pull/response-path";
import { discoverApiFields } from "../../../../../lib/rest-pull/api-discovery";
import type { DiscoveryResult } from "../../../../../lib/rest-pull/api-discovery";

export function discoverRestPullResponse(
  endpointName: string,
  responseBody: unknown,
  responsePath?: string
): DiscoveryResult {
  const discoveryRoot = responsePath
    ? readResponsePath(responseBody, responsePath)
    : responseBody;

  if (discoveryRoot === undefined) {
    throw new Error("Response Path tidak ditemukan dalam response JSON.");
  }

  return discoverApiFields(endpointName, discoveryRoot);
}
