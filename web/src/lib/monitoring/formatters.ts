
export function formatParameterValue(
  value: number | string | boolean | null | undefined,
  maximumFractionDigits = 2,
): string {
  if (value === null || value === undefined) return "—";

  if (typeof value === "boolean") {
    return value ? "ON" : "OFF";
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) return "—";

    return new Intl.NumberFormat("id-ID", {
      maximumFractionDigits,
    }).format(value);
  }

  return value;
}

export function formatDateTime(
  value: string | Date | null | undefined,
): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(date);
}

export function formatChartTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function getParameterValue(
  state: {
    numericValue: number | null;
    stringValue: string | null;
    booleanValue: boolean | null;
  } | null,
): number | string | boolean | null {
  if (!state) return null;

  if (state.numericValue !== null) return state.numericValue;
  if (state.booleanValue !== null) return state.booleanValue;
  if (state.stringValue !== null) return state.stringValue;

  return null;
}

export function isDeviceOnline(status: string | null | undefined): boolean {
  return ["online", "connected"].includes(
    (status ?? "").toLowerCase(),
  );
}
