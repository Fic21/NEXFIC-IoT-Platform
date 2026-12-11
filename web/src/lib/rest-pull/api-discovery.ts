
export type DiscoveredDataType =
  | "number"
  | "string"
  | "boolean"
  | "object"
  | "array"
  | "null"
  | "unknown";

export type DiscoverySelector = {
  kind: "json_path" | "array_match";
  jsonPath?: string;

  // Untuk array berisi objek seperti:
  // [{ Name: "Voltage", Instantaneous: 403.2 }]
  collectionPath?: string;
  matchKey?: string;
  matchValue?: string;
  valueKey?: string;
};

export type DiscoveredField = {
  id: string;
  sourceKey: string;
  sourcePath: string;
  selector: DiscoverySelector;
  dataType: DiscoveredDataType;
  sampleValue: unknown;
  enabled: boolean;
};

export type DiscoveryResult = {
  success: boolean;
  fields: DiscoveredField[];
  errors: string[];
};

function detectDataType(value: unknown): DiscoveredDataType {
  if (value === null) return "null";

  if (Array.isArray(value)) return "array";

  switch (typeof value) {
    case "number":
      return Number.isFinite(value) ? "number" : "unknown";
    case "string":
      return "string";
    case "boolean":
      return "boolean";
    case "object":
      return "object";
    default:
      return "unknown";
  }
}

function escapePathKey(key: string): string {
  return key.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function createFieldId(
  endpointId: string,
  selector: DiscoverySelector,
): string {
  return [
    endpointId,
    selector.kind,
    selector.collectionPath ?? "",
    selector.matchKey ?? "",
    selector.matchValue ?? "",
    selector.valueKey ?? "",
    selector.jsonPath ?? "",
  ].join("::");
}

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

/**
 * Menemukan field dalam JSON.
 *
 * Array object dengan pasangan Name + Instantaneous
 * diperlakukan sebagai parameter dinamis, bukan berdasarkan
 * indeks array, sehingga urutan response tidak menjadi masalah.
 */
export function discoverApiFields(
  endpointId: string,
  response: unknown,
): DiscoveryResult {
  const fields = new Map<string, DiscoveredField>();
  const errors: string[] = [];

  function addField(
    sourceKey: string,
    sourcePath: string,
    selector: DiscoverySelector,
    sampleValue: unknown,
  ) {
    const id = createFieldId(endpointId, selector);

    if (fields.has(id)) return;

    fields.set(id, {
      id,
      sourceKey,
      sourcePath,
      selector,
      dataType: detectDataType(sampleValue),
      sampleValue,
      enabled: true,
    });
  }

  function walk(value: unknown, path: string): void {
    if (Array.isArray(value)) {
      // Deteksi array seperti CIRCUTOR:
      // [{ Name: "Voltage", Instantaneous: 403.2 }]
      const namedEntries = value.filter(
        (item) =>
          isRecord(item) &&
          typeof item.Name === "string" &&
          "Instantaneous" in item,
      );

      if (namedEntries.length > 0) {
        for (const item of namedEntries) {
          if (!isRecord(item)) continue;

          const name = String(item.Name);
          const sample = item.Instantaneous;

          addField(
            name,
            `${path}[Name=${JSON.stringify(name)}].Instantaneous`,
            {
              kind: "array_match",
              collectionPath: path,
              matchKey: "Name",
              matchValue: name,
              valueKey: "Instantaneous",
            },
            sample,
          );
        }
      }

      // Array pengukuran bernama menggunakan selector Name,
      // bukan indeks tetap yang dapat berubah antar respons.
      if (namedEntries.length > 0) return;

      // Array biasa tetap ditelusuri berdasarkan indeks.
      value.forEach((item, index) => {
        if (isRecord(item) || Array.isArray(item)) {
          walk(item, `${path}[${index}]`);
        }
      });

      return;
    }

    if (!isRecord(value)) return;

    for (const [key, child] of Object.entries(value)) {
      const childPath = path
        ? `${path}['${escapePathKey(key)}']`
        : `['${escapePathKey(key)}']`;

      // Objek dan array ditelusuri lebih dalam.
      if (isRecord(child) || Array.isArray(child)) {
        walk(child, childPath);
        continue;
      }

      addField(
        key,
        childPath,
        {
          kind: "json_path",
          jsonPath: childPath,
        },
        child,
      );
    }
  }

  try {
    walk(response, "$");

    return {
      success: true,
      fields: Array.from(fields.values()),
      errors,
    };
  } catch (error) {
    return {
      success: false,
      fields: [],
      errors: [
        error instanceof Error
          ? error.message
          : "Gagal membaca response API.",
      ],
    };
  }
}
