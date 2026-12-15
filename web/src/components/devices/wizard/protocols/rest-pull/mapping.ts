import type {
  DiscoveredField,
} from "../../../../../lib/rest-pull/api-discovery";


export type RestPullFieldMapping = {
  fieldKey: string;
  fieldName: string;
  dataType: "number" | "string" | "boolean";
  externalKey: string;
  jsonPath: string;
  priority: number;
  enabled: boolean;
};

export function buildDiscoveredFieldMappings(
  fields: DiscoveredField[],
  selectedFieldIds: string[],
  existingMappings: RestPullFieldMapping[] = [],
): RestPullFieldMapping[] {
  const selected = getValidSelectedDiscoveryFields(fields, selectedFieldIds);
  const next = [...existingMappings];
  const existingPaths = new Set(next.map((item) => item.jsonPath));
  const usedKeys = new Set(next.map((item) => item.fieldKey.toLowerCase()));

  for (const field of selected) {
    const jsonPath = getWorkerJsonPath(field);
    if (!jsonPath || existingPaths.has(jsonPath)) continue;

    const baseKey = field.sourceKey.trim().toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "field";
    let fieldKey = baseKey;
    let suffix = 2;
    while (usedKeys.has(fieldKey)) fieldKey = `${baseKey}_${suffix++}`;

    usedKeys.add(fieldKey);
    existingPaths.add(jsonPath);
    next.push({
      fieldKey,
      fieldName: field.sourceKey
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/[_-]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/^./, (character) => character.toUpperCase()),
      dataType: field.dataType as "number" | "string" | "boolean",
      externalKey: field.sourceKey,
      jsonPath,
      priority: next.length + 1,
      enabled: true,
    });
  }

  return next;
}

export type RestPullParameter = {
  code: string;
  name: string;
  dataType: "number" | "integer" | "string" | "boolean" | "json";
  unit: string;
  description: string;
  endpointName: string;
  externalKey: string;
  jsonPath: string;
  valueTransform: string;
  priority: number;
  isPrimary: boolean;
};

function toWorkerDotPath(path: string): string | undefined {
  const normalized = path
    .trim()
    .replace(/^\$\.?/, "")
    .replace(/\[['"]([^'"]+)['"]\]/g, ".$1")
    .replace(/\[(\d+)\]/g, ".$1")
    .replace(/^\./, "");

  return normalized && !/[\[\]]/.test(normalized)
    ? normalized
    : undefined;
}

/**
 * Konversi path Discovery menjadi format yang didukung REST worker.
 * Contoh: $['Steps'][1]['Counter'] menjadi Steps.1.Counter.
 */
export function getWorkerJsonPath(
  field: DiscoveredField,
): string | undefined {
  const selector = field.selector;

  if (selector.kind === "array_match") {
    const collectionPath = selector.collectionPath?.trim();

    if (collectionPath !== "$" && collectionPath !== "") return undefined;

    const { matchKey, matchValue, valueKey } = selector;

    if (
      !matchKey ||
      !/^[A-Za-z0-9_]+$/.test(matchKey) ||
      !matchValue ||
      /["'\\\\\r\n]/.test(matchValue) ||
      !valueKey ||
      !/^[A-Za-z0-9_]+$/.test(valueKey)
    ) {
      return undefined;
    }

    return `$[?(@.${matchKey}=="${matchValue}")].${valueKey}`;
  }

  if (selector.kind !== "json_path" || !selector.jsonPath) {
    return undefined;
  }

  const normalized = selector.jsonPath
    .trim()
    .replace(/^\$\.?/, "")
    .replace(/\[['"]([^'"]+)['"]\]/g, ".$1")
    .replace(/\[(\d+)\]/g, ".$1")
    .replace(/^\./, "");

  if (!normalized || /[\[\]]/.test(normalized)) return undefined;

  return normalized;
}

export function getValidSelectedDiscoveryFields(
  fields: DiscoveredField[],
  selectedFieldIds: string[],
): DiscoveredField[] {
  return fields.filter(
    (field) =>
      selectedFieldIds.includes(field.id) &&
      Boolean(getWorkerJsonPath(field)) &&
      ["number", "string", "boolean"].includes(field.dataType),
  );
}

export function buildDiscoveredParameters(
  fields: DiscoveredField[],
  selectedFieldIds: string[],
  endpointName: string,
  existingParameters: RestPullParameter[],
): RestPullParameter[] {
  const selectedFields = getValidSelectedDiscoveryFields(
    fields,
    selectedFieldIds,
  );

  const next = [...existingParameters];

  const usedCodes = new Set(
    next.map((p) => p.code.trim().toLowerCase()).filter(Boolean),
  );

  const existingPaths = new Set(
    next
      .filter((p) => p.endpointName === endpointName)
      .map((p) => toWorkerDotPath(p.jsonPath) ?? p.jsonPath),
  );

  for (const field of selectedFields) {
    const jsonPath = getWorkerJsonPath(field);
    if (!jsonPath) continue;

    if (existingPaths.has(jsonPath)) continue;

    const baseCode =
      field.sourceKey.trim().toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "") || "parameter";

    let code = baseCode;
    let suffix = 2;

    while (usedCodes.has(code)) {
      code = `${baseCode}_${suffix++}`;
    }

    usedCodes.add(code);
    existingPaths.add(jsonPath);

    const dataType: "number" | "string" | "boolean" =
      field.dataType === "number"
        ? "number"
        : field.dataType === "boolean"
          ? "boolean"
          : "string";

    const newParameter: RestPullParameter = {
      code,
      name: field.sourceKey
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/[_-]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/^./, (character) => character.toUpperCase()),
      dataType,
      unit: "",
      description: `Discovered from ${endpointName}. Sample: ${
        typeof field.sampleValue === "object"
          ? JSON.stringify(field.sampleValue)
          : String(field.sampleValue ?? "")
      }`,
      endpointName,
      externalKey: field.sourceKey,
      jsonPath,
      valueTransform: "",
      priority: next.length + 1,
      isPrimary: true,
    };

    const emptyIndex = next.findIndex(
      (p) => !p.code.trim() && !p.name.trim() && !p.jsonPath.trim(),
    );

    if (emptyIndex >= 0) {
      next[emptyIndex] = newParameter;
    } else {
      next.push(newParameter);
    }
  }

  return next;
}
