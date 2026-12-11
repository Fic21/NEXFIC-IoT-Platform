export function readResponsePath(
  value: unknown,
  path: string
): unknown {
  const normalized = path.trim().replace(/^\$\.?/, "");

  if (!normalized) return value;

  const segments =
    normalized.match(/[^.[\]]+|"[^"]+"|'[^']+'|\d+/g) ?? [];

  let current: unknown = value;

  for (const rawSegment of segments) {
    const segment = rawSegment.replace(/^["']|["']$/g, "");

    if (Array.isArray(current)) {
      const index = Number(segment);
      if (!Number.isInteger(index) || index < 0) return undefined;
      current = current[index];
      continue;
    }

    if (
      typeof current === "object" &&
      current !== null &&
      Object.prototype.hasOwnProperty.call(current, segment)
    ) {
      current = (current as Record<string, unknown>)[segment];
      continue;
    }

    return undefined;
  }

  return current;
}
